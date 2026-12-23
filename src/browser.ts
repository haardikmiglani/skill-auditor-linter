/**
 * Browser-safe entry point for the shared auditor. This module deliberately
 * exports only pure analysis functions and types.
 */
export {
  auditSkill,
  auditSkillFiles,
  formatAuditResult,
  printAuditSummary,
  DEFAULT_MAX_TOKENS,
  DEFAULT_MIN_SCORE,
} from './audit.js'
export { lintContent, fixSkill } from './lint.js'
export { RULES, type RuleId } from './rules.js'
export { isScript, mentions } from './resources.js'
export { toSarif } from './sarif.js'
export type {
  AuditIssue,
  AuditOptions,
  AuditResult,
  AuditSeverity,
  AgentTargetId,
  RiskLevel,
  Target,
  RuleSetting,
} from './types.js'
