import type { AuditIssue, LintRule } from './types.js';
export declare const LINT_RULES: LintRule[];
export declare function lintContent(content: string, maxTokens?: number, frontmatter?: import("./frontmatter.js").ParsedFrontmatter, tokens?: number): AuditIssue[];
export declare function getRuleById(id: string): LintRule | undefined;
//# sourceMappingURL=lint.d.ts.map