import type { AuditIssue, LintRule } from './types.js';
export declare const LINT_RULES: LintRule[];
export declare function lintContent(content: string): AuditIssue[];
export declare function getRuleById(id: string): LintRule | undefined;
//# sourceMappingURL=lint.d.ts.map