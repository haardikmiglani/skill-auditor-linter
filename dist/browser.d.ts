/**
 * Browser-safe entry point for the shared auditor. This module deliberately
 * exports only pure analysis functions and types; filesystem/CLI code stays in
 * src/index.ts.
 */
export { auditSkill, auditSkillFiles, DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE, } from './audit.js';
export type { AuditIssue, AuditOptions, AuditResult, AuditSeverity, AgentTargetId, RiskLevel, } from './types.js';
//# sourceMappingURL=browser.d.ts.map