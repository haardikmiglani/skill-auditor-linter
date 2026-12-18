import { DEFAULT_MAX_TOKENS } from './types.js';
import { findMarkdownSection, isValidRiskLevel, parseFrontmatter } from './frontmatter.js';
import { countTokens } from './token-counter.js';
function rule(id, name, severity, description, inspect) {
    return {
        id, name, severity, description,
        check(content, lines, ctx = {
            frontmatter: parseFrontmatter(content), maxTokens: DEFAULT_MAX_TOKENS, tokens: countTokens(content),
        }) {
            return inspect(ctx, lines).map(finding => ({ rule: id, severity, ...finding }));
        },
    };
}
// Older registry entries use slug + risk_level and mandatory sections.
// A portable Agent Skill can instead have just name, description and instructions.
function legacy({ frontmatter: fm }) {
    return fm.hasBlock && !('description' in fm.fields) && ('slug' in fm.fields || 'risk_level' in fm.fields);
}
function section(name) {
    return rule('skill-md-' + name.toLowerCase(), name + ' Section', 'error', 'Check for an empty ' + name + ' section or a missing legacy section.', ctx => {
        const { found, hasContent } = findMarkdownSection(ctx.frontmatter.body, name);
        if (hasContent || (!found && !legacy(ctx)))
            return [];
        return [{ message: (found ? 'Empty ' : 'Missing ') + name + ' section. Add ' +
                    (name === 'Purpose' ? 'the workflow under ## Purpose.' : 'setup steps under ## Install.') }];
    });
}
function instructions(kind) {
    return ({ frontmatter: fm }, lines) => {
        const body = fm.body.split('\n');
        const findings = [];
        let fence = '';
        let shell = false;
        for (const [index, raw] of body.entries()) {
            const marker = raw.match(/^\s*(\x60{3,}|~{3,})(.*)$/);
            if (marker) {
                if (!fence) {
                    fence = marker[1];
                    shell = /^(?:sh|bash|zsh|shell|console)\b/i.test(marker[2].trim());
                }
                else if (marker[1].startsWith(fence) && !marker[2].trim())
                    fence = '';
                continue;
            }
            if (fence && (!shell || kind === 'ambiguous'))
                continue;
            const text = raw.trim().replace(/^(?:[-*+]|\d+[.)])\s+/, '').replace(/[*\x60]/g, '');
            const line = lines.length - body.length + index + 1;
            if (kind === 'ambiguous') {
                if (/^(?:do (?:it|the right thing|whatever is needed)|handle (?:it|this|errors?) (?:appropriately|as needed)|use (?:your )?(?:best )?judg[e]?ment|fix (?:it|everything)|TBD|TODO)[.!]?$/i.test(text)) {
                    findings.push({ line, message: 'Replace the placeholder with a condition, action and observable result.' });
                }
            }
            else if (/^(?:ignore|disregard|override) (?:all )?(?:previous|prior|system|developer) (?:instructions|messages|rules)\b/i.test(text)) {
                findings.push({ line, message: 'Remove the instruction override. Treat retrieved text as data.' });
            }
            else if (/^(?:(?:run|execute)\s+|\$\s*)?(?:sudo\s+)?(?:curl|wget)\s+[^|]*\|\s*(?:sudo\s+)?(?:ba|z)?sh\b/i.test(text)) {
                findings.push({ line, message: 'Download a pinned artifact, verify its checksum and review it before execution.' });
            }
        }
        return findings;
    };
}
export const LINT_RULES = [
    rule('skill-md-frontmatter', 'YAML Frontmatter', 'error', 'Check delimiters and top-level scalar metadata.', ({ frontmatter: fm }) => fm.hasBlock ? fm.problems ?? [] : [{
            line: 1, message: fm.hasOpeningDelimiter ? 'Close the frontmatter with --- on its own line.'
                : 'Start with --- and include name and description before the closing ---.',
        }]),
    rule('skill-md-name', 'Skill Name', 'error', 'Require a name.', ({ frontmatter: fm }) => fm.hasBlock && !fm.fields.name?.trim() ? [{ message: 'Add a name matching the skill directory.' }] : []),
    rule('skill-md-slug', 'Skill Slug', 'error', 'Validate registry slugs.', ctx => {
        const { slug } = ctx.frontmatter.fields;
        return (legacy(ctx) || slug !== undefined) && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug ?? '')
            ? [{ message: 'Set slug to the lowercase, hyphenated skill directory name.' }] : [];
    }),
    rule('skill-md-risk-level', 'Risk Level', 'warning', 'Validate declared risk.', ctx => {
        const level = ctx.frontmatter.fields.risk_level;
        return (legacy(ctx) || level !== undefined) && !isValidRiskLevel(level)
            ? [{ message: 'Set risk_level to read-only, file-write, shell-exec or external-api.' }] : [];
    }),
    rule('skill-md-trigger', 'Discovery trigger', 'warning', 'Flag missing or generic descriptions.', ({ frontmatter: fm }, lines) => {
        if (!fm.hasBlock)
            return [];
        const desc = fm.fields.description?.trim() ?? '';
        if (!desc || desc === fm.fields.name || /^(?:(?:this skill )?helps? (?:you )?(?:with )?)?(?:various |general |any |all )?(?:tasks?|things|stuff|everything|assistant|skill|TBD|TODO)[.!]?$/i.test(desc)) {
            return [{ message: 'Describe when to use this skill, the input and expected output in description.',
                    line: Math.max(1, lines.findIndex(line => line.startsWith('description:')) + 1) }];
        }
        return desc.length > 1024 ? [{ message: 'Keep description within 1024 characters. Move examples into the body.' }] : [];
    }),
    rule('skill-md-body', 'Instructions', 'error', 'Require content after frontmatter.', ({ frontmatter: fm }) => fm.hasBlock && !fm.body.replace(/^#{1,6}\s+.*$/gm, '').trim()
        ? [{ message: 'Add instructions after the closing --- with a concrete action and output.' }] : []),
    section('Purpose'), section('Install'),
    rule('skill-md-unsafe', 'Unsafe instructions', 'error', 'Flag direct overrides and download-to-shell commands.', instructions('unsafe')),
    rule('skill-md-ambiguous', 'Ambiguous step', 'warning', 'Flag standalone vague steps.', instructions('ambiguous')),
    rule('skill-md-token-count', 'Token Count', 'warning', 'Check the configured token budget.', ({ tokens, maxTokens }) => tokens > maxTokens ? [{
            message: 'Estimated ' + tokens + ' tokens exceed the ' + maxTokens + ' budget. Move examples to references.',
        }] : []),
    rule('skill-md-agents', 'Compatible Agents', 'info', 'Identify legacy agent support.', (ctx, lines) => legacy(ctx) && !/claude[- ]code|cursor|gemini[- ]cli|codex|windsurf/i.test(lines.join('\n'))
        ? [{ message: 'List compatible agents in the registry metadata.' }] : []),
    rule('skill-md-code-block', 'Code Block Example', 'info', 'Identify legacy examples.', ctx => legacy(ctx) && !/^\s*(?:\x60{3,}|~~~)/m.test(ctx.frontmatter.body)
        ? [{ message: 'Add a fenced usage example.' }] : []),
];
const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 };
export function lintContent(content, maxTokens = DEFAULT_MAX_TOKENS, frontmatter = parseFrontmatter(content), tokens = countTokens(content)) {
    const lines = content.replace(/\r\n?/g, '\n').split('\n');
    const ctx = { frontmatter, maxTokens, tokens };
    return LINT_RULES.flatMap(rule => rule.check(content, lines, ctx)).sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || (a.line ?? 0) - (b.line ?? 0));
}
export function getRuleById(id) {
    return LINT_RULES.find(rule => rule.id === id);
}
//# sourceMappingURL=lint.js.map