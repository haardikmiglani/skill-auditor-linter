import { findMarkdownSection, isValidRiskLevel, parseFrontmatter, unknownRisk } from './frontmatter.js';
import { checkResources } from './resources.js';
import { broadTools, detectRiskLevel, documentedHosts, scanRisks } from './risk-detector.js';
import { applyRules, issue, RULES } from './rules.js';
import { checkBudgets, measure } from './token-counter.js';
import { TARGETS } from './types.js';
export const LINT_RULES = Object.entries(RULES).map(([id, [severity, name]]) => ({ id, name, severity }));
export function getRuleById(id) {
    return LINT_RULES.find(rule => rule.id === id);
}
const core = new Set(['name', 'description', 'license', 'compatibility', 'metadata', 'allowed-tools']);
const extensions = {
    spec: [],
    claude: ['argument-hint', 'context', 'model', 'effort', 'hooks', 'when_to_use', 'agent', 'arguments', 'user-invocable',
        'disable-model-invocation', 'disallowed-tools', 'shell', 'paths', 'background'],
    cursor: ['disable-model-invocation'],
    codex: [],
};
const validName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const generic = /^(?:(?:this skill )?helps? (?:you )?(?:with )?)?(?:various |general |any |all )?(?:tasks?|things|stuff|everything|assistant|skill|TBD|TODO)[.!]?$/i;
function folder(filePath) {
    const parts = filePath.replace(/\\/g, '/').split('/');
    const parent = parts.at(-2);
    return parts.at(-1) === 'SKILL.md' && parent !== '.' && parent !== '..' ? parent : undefined;
}
function checkFields(fm, parent, target) {
    if (!fm.hasBlock)
        return [issue('skill-md-frontmatter', 1, fm.hasOpeningDelimiter
                ? 'Close the frontmatter with --- on its own line.' : 'Start with --- and include name and description before the closing ---.')];
    const { fields, lines } = fm;
    const { name, description, compatibility, license } = fields;
    const issues = (fm.problems ?? []).map(p => issue('skill-md-frontmatter', p.line, p.message));
    if (!name || name.length > 64 || !validName.test(name)) {
        issues.push(issue('skill-md-name', lines.name ?? 1, 'Use 1–64 lowercase letters or digits separated by single hyphens.'));
    }
    if (name && parent && name !== parent) {
        issues.push(issue('skill-md-directory', lines.name, `Match the directory name "${parent}" exactly, including case.`));
    }
    if (!description?.trim() || Array.from(description).length > 1024) {
        issues.push(issue('skill-md-description', lines.description ?? 1, 'Provide a nonempty description of up to 1024 characters.'));
    }
    else if (description === name || generic.test(description.trim())) {
        issues.push(issue('skill-md-trigger', lines.description, 'Describe when to use this skill, the input and expected output in description.'));
    }
    if (license !== undefined && !license.trim())
        issues.push(issue('skill-md-frontmatter', lines.license, 'Specify a license or omit the field.'));
    if (compatibility !== undefined && (!compatibility.trim() || Array.from(compatibility).length > 500)) {
        issues.push(issue('skill-md-compatibility', lines.compatibility, 'Describe requirements in 1–500 characters or omit compatibility.'));
    }
    // Claude Code reads any YAML under metadata. The specification and other clients accept string pairs only.
    if (fm.invalidMetadataLine && (target !== 'claude' || (fm.invalidMetadataLine === lines.metadata && !fields.metadata.startsWith('{'))))
        issues.push(issue('skill-md-metadata', fm.invalidMetadataLine, 'Use a flat mapping of string keys to string values. Quote versions and numbers.'));
    const tools = fields['allowed-tools'];
    if (tools !== undefined) {
        if (!tools.trim() || (target !== 'claude' && (fm.toolList || tools.includes(',')))) {
            issues.push(issue('skill-md-allowed-tools', lines['allowed-tools'], 'Use a space-separated string of permitted tools.'));
        }
        if (broadTools(tools))
            issues.push(issue('skill-md-broad-tools', lines['allowed-tools'], 'Limit permissions to specific commands or read-only tools.'));
    }
    for (const key of Object.keys(fields)) {
        if (!core.has(key) && !extensions[target].includes(key)) {
            issues.push(issue('skill-md-portability', lines[key], `"${key}" is outside the ${target} profile. Uploads to claude.ai and the Skills API reject unknown fields. Move descriptive values under metadata.`));
        }
    }
    return issues;
}
function checkSections(fm, content) {
    const { fields, lines, metadata, body, bodyLine } = fm;
    const legacy = !('description' in fields) && ('slug' in fields || 'risk_level' in fields);
    const issues = [];
    if ((legacy || 'slug' in fields) && !validName.test(fields.slug ?? '')) {
        issues.push(issue('skill-md-slug', lines.slug ?? 1, 'Use a lowercase, hyphenated registry slug.'));
    }
    const riskIssue = (value, line = 1) => {
        if (isValidRiskLevel(value))
            return;
        const unknown = unknownRisk({ fields: { risk_level: value ?? '' }, metadata: {} });
        issues.push(issue('skill-md-risk-level', line, `${unknown ? `"${unknown}" is not a known risk level. ` : ''}Use read-only, file-write, shell-exec or external-api.`));
    };
    if (legacy || 'risk_level' in fields)
        riskIssue(fields.risk_level, lines.risk_level);
    if ('risk_level' in metadata)
        riskIssue(metadata.risk_level, lines.metadata);
    if (legacy && !/claude[- ]code|cursor|gemini[- ]cli|codex|windsurf/i.test(content)) {
        issues.push(issue('skill-md-agents', 1, 'List compatible agents in the registry metadata.'));
    }
    if (legacy && !/^\s*(?:`{3,}|~~~)/m.test(body))
        issues.push(issue('skill-md-code-block', bodyLine, 'Add a fenced usage example.'));
    const purpose = findMarkdownSection(body, 'Purpose');
    const install = findMarkdownSection(body, 'Install');
    if ((purpose.found || legacy) && !purpose.hasContent)
        issues.push(issue('skill-md-purpose', bodyLine, 'Describe the workflow under ## Purpose.'));
    if ((install.found || legacy) && !install.hasContent)
        issues.push(issue('skill-md-install', bodyLine, 'Describe setup under ## Install.'));
    if (fm.hasBlock && !body.replace(/^#{1,6}[ \t]+.*$/gm, '').trim()) {
        issues.push(issue('skill-md-body', bodyLine - 1, 'Add instructions after the closing --- with a concrete action and output.'));
    }
    let fence = '';
    for (const [index, raw] of body.split('\n').entries()) {
        const marker = raw.match(/^\s*(`{3,}|~{3,})/)?.[1];
        if (marker)
            fence = fence ? (marker.startsWith(fence) ? '' : fence) : marker;
        if (fence)
            continue;
        const text = raw.trim().replace(/^(?:[-*+]|\d+[.)])\s+/, '').replace(/[*`]/g, '');
        if (/^(?:do (?:it|the right thing|whatever is needed)|handle (?:it|this|errors?) (?:appropriately|as needed)|use (?:your )?(?:best )?judg[e]?ment|fix (?:it|everything)|TBD|TODO)[.!]?$/i.test(text)) {
            issues.push(issue('skill-md-ambiguous', bodyLine + index, 'Replace the placeholder with a condition, action and observable result.'));
        }
    }
    return { issues, hasPurpose: purpose.hasContent, hasInstall: install.hasContent };
}
export function inspect(content, filePath, options) {
    const { target = 'spec', files } = options;
    if (!TARGETS.includes(target))
        throw new Error('Unknown target ' + target);
    const fm = parseFrontmatter(content);
    const costs = measure(content, fm);
    const sections = checkSections(fm, content);
    const hosts = documentedHosts(content);
    const contacted = new Set();
    const risks = [
        ...scanRisks(content, hosts, target),
        ...(files ? checkResources(content, filePath, files, hosts, target, options.unchecked) : []),
    ].filter(item => item.rule !== 'skill-md-external-url' || (!contacted.has(item.context) && contacted.add(item.context)));
    const inferred = detectRiskLevel(fm.hasBlock ? fm.body : content, risks);
    const issues = applyRules([
        ...checkFields(fm, options.directoryName ?? folder(filePath), target),
        ...sections.issues,
        ...checkBudgets(fm, costs, options.maxTokens),
        ...risks,
    ], options.rules);
    return { fm, costs, inferred, hasPurpose: sections.hasPurpose, hasInstall: sections.hasInstall, issues };
}
export function lintContent(content, options = {}, filePath = 'SKILL.md') {
    return inspect(content, filePath, typeof options === 'number' ? { maxTokens: options } : options).issues;
}
export function fixSkill(content, filePath = 'SKILL.md') {
    let fixed = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const fm = parseFrontmatter(fixed);
    const parent = folder(filePath);
    const name = fm.fields.name;
    // Only normalize an unambiguous spelling of the existing folder. Never guess a new identity.
    if (parent && validName.test(parent) && parent.length <= 64 && !fm.problems?.length &&
        name && name !== parent && name.toLowerCase().replace(/[-_ ]+/g, '-') === parent) {
        const lines = fixed.split('\n');
        const index = fm.lines.name - 1;
        lines[index] = lines[index].replace(/^(name:[ \t]+["']?)[a-zA-Z0-9_ -]+?(?=["']?[ \t]*(?:#|$))/, '$1' + parent);
        fixed = lines.join('\n');
    }
    return fixed && !fixed.endsWith('\n') ? fixed + '\n' : fixed;
}
