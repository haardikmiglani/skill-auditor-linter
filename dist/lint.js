import { findMarkdownSection, isValidRiskLevel, parseFrontmatter } from './frontmatter.js';
export const LINT_RULES = [
    {
        id: 'skill-md-frontmatter',
        name: 'YAML Frontmatter',
        description: 'SKILL.md should include YAML frontmatter with name, slug, and risk_level.',
        severity: 'error',
        check: (content, _lines) => {
            const issues = [];
            const frontmatter = parseFrontmatter(content);
            if (!frontmatter.hasBlock) {
                issues.push({
                    rule: 'skill-md-frontmatter',
                    severity: 'error',
                    message: frontmatter.hasOpeningDelimiter
                        ? 'Frontmatter starts with --- but has no closing --- delimiter.'
                        : 'Missing YAML frontmatter block. Start the file with ---, then add name, slug, and risk_level.',
                    line: 1,
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-name',
        name: 'Skill Name',
        description: 'Frontmatter should include a name field.',
        severity: 'error',
        check: (content) => {
            const issues = [];
            const frontmatter = parseFrontmatter(content);
            if (frontmatter.hasBlock && !frontmatter.fields.name?.trim()) {
                issues.push({
                    rule: 'skill-md-name',
                    severity: 'error',
                    message: 'Missing `name` field in frontmatter.',
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-slug',
        name: 'Skill Slug',
        description: 'Frontmatter should include a slug field.',
        severity: 'error',
        check: (content) => {
            const issues = [];
            const frontmatter = parseFrontmatter(content);
            if (frontmatter.hasBlock && !frontmatter.fields.slug?.trim()) {
                issues.push({
                    rule: 'skill-md-slug',
                    severity: 'error',
                    message: 'Missing `slug` field in frontmatter.',
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-risk-level',
        name: 'Risk Level',
        description: 'Frontmatter should include a valid risk_level field.',
        severity: 'warning',
        check: (content) => {
            const issues = [];
            const frontmatter = parseFrontmatter(content);
            if (!frontmatter.hasBlock)
                return issues;
            const riskLevel = frontmatter.fields.risk_level;
            if (!riskLevel) {
                issues.push({
                    rule: 'skill-md-risk-level',
                    severity: 'warning',
                    message: 'Missing `risk_level` field in frontmatter. Use one of: read-only, file-write, shell-exec, external-api.',
                });
            }
            else if (!isValidRiskLevel(riskLevel)) {
                issues.push({
                    rule: 'skill-md-risk-level',
                    severity: 'warning',
                    message: `Invalid risk_level "${riskLevel}". Use one of: read-only, file-write, shell-exec, external-api.`,
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-purpose',
        name: 'Purpose Section',
        description: 'SKILL.md should include a Purpose section explaining what the skill does.',
        severity: 'error',
        check: (content) => {
            const issues = [];
            const frontmatter = parseFrontmatter(content);
            const section = findMarkdownSection(frontmatter.hasBlock ? frontmatter.body : content, 'Purpose');
            if (!section.found || !section.hasContent) {
                issues.push({
                    rule: 'skill-md-purpose',
                    severity: 'error',
                    message: section.found
                        ? 'Purpose section is empty. Add a short description of what the skill does.'
                        : 'Missing Purpose section. Add a `## Purpose` heading describing what the skill does.',
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-install',
        name: 'Install Section',
        description: 'SKILL.md should include an Install section with installation commands.',
        severity: 'error',
        check: (content) => {
            const issues = [];
            const frontmatter = parseFrontmatter(content);
            const section = findMarkdownSection(frontmatter.hasBlock ? frontmatter.body : content, 'Install');
            if (!section.found || !section.hasContent) {
                issues.push({
                    rule: 'skill-md-install',
                    severity: 'error',
                    message: section.found
                        ? 'Install section is empty. Add the installation steps or commands.'
                        : 'Missing Install section. Add a `## Install` heading with installation commands.',
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-token-count',
        name: 'Token Count',
        description: 'SKILL.md should stay under 4000 tokens for context budget compliance.',
        severity: 'warning',
        check: (content) => {
            const issues = [];
            const tokens = Math.ceil(content.length / 4);
            if (tokens > 4000) {
                issues.push({
                    rule: 'skill-md-token-count',
                    severity: 'warning',
                    message: `SKILL.md exceeds 4000 token budget (~${tokens} tokens). Consider splitting or trimming content.`,
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-agents',
        name: 'Compatible Agents',
        description: 'SKILL.md should list compatible AI coding agents.',
        severity: 'info',
        check: (content) => {
            const issues = [];
            const agents = [
                'claude-code',
                'cursor',
                'gemini-cli',
                'codex',
                'windsurf',
            ];
            const found = agents.some((a) => new RegExp(a, 'i').test(content));
            if (!found) {
                issues.push({
                    rule: 'skill-md-agents',
                    severity: 'info',
                    message: 'No compatible agents listed. Mention supported agents (claude-code, cursor, gemini-cli, codex, windsurf).',
                });
            }
            return issues;
        },
    },
    {
        id: 'skill-md-code-block',
        name: 'Code Block Example',
        description: 'SKILL.md should include at least one code block with usage examples.',
        severity: 'info',
        check: (content) => {
            const issues = [];
            if (!/```/.test(content)) {
                issues.push({
                    rule: 'skill-md-code-block',
                    severity: 'info',
                    message: 'No code blocks found. Add a fenced code block with usage examples.',
                });
            }
            return issues;
        },
    },
];
const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 };
export function lintContent(content) {
    const _lines = content.split('\n');
    const issues = [];
    for (const rule of LINT_RULES) {
        for (const issue of rule.check(content, _lines)) {
            issues.push(issue);
        }
    }
    return issues.sort((a, b) => {
        return (SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] ||
            (a.line ?? 0) - (b.line ?? 0));
    });
}
export function getRuleById(id) {
    return LINT_RULES.find((r) => r.id === id);
}
//# sourceMappingURL=lint.js.map