import type { AuditOptions, AuditResult } from './types.js';
import { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE } from './types.js';
export type { AuditOptions } from './types.js';
export declare function auditSkill(content: string, filePath?: string, options?: AuditOptions): AuditResult;
export declare function auditSkillFiles(
/** Set `unchecked` on a link or binary whose contents you could not read as text. */
files: Array<{
    path: string;
    content: string;
    unchecked?: boolean;
}>, options?: AuditOptions): AuditResult[];
export declare function formatAuditResult(result: AuditResult, format?: 'text' | 'json' | 'sarif'): string;
export declare function printAuditSummary(results: AuditResult[]): string;
export { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE };
