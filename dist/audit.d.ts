import type { AuditOptions, AuditResult } from './types.js';
import { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE } from './types.js';
export type { AuditOptions } from './types.js';
export declare function auditSkill(content: string, filePath: string, options?: AuditOptions): AuditResult;
export declare function auditSkillFiles(files: Array<{
    path: string;
    content: string;
}>, options?: AuditOptions): AuditResult[];
export declare function formatAuditResult(result: AuditResult, format?: 'text' | 'json'): string;
export declare function printAuditSummary(results: AuditResult[]): string;
export { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE };
//# sourceMappingURL=audit.d.ts.map