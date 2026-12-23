import type { AuditIssue, AuditOptions, AuditSeverity, RuleSetting } from './types.js'

export const RULES = {
  'skill-md-frontmatter': ['error', 'YAML frontmatter'],
  'skill-md-name': ['error', 'Skill Name'],
  'skill-md-directory': ['error', 'Name and folder disagree'],
  'skill-md-description': ['error', 'Required description'],
  'skill-md-trigger': ['warning', 'Discovery trigger'],
  'skill-md-compatibility': ['error', 'Environment requirements'],
  'skill-md-metadata': ['error', 'Metadata string map'],
  'skill-md-allowed-tools': ['error', 'Tool list format'],
  'skill-md-portability': ['warning', 'Nonportable frontmatter'],
  'skill-md-command': ['warning', 'Claude command interpolation'],
  'skill-md-body': ['error', 'Missing instructions'],
  'skill-md-ambiguous': ['warning', 'Ambiguous step'],
  'skill-md-purpose': ['error', 'Purpose section'],
  'skill-md-install': ['error', 'Install section'],
  'skill-md-slug': ['error', 'Registry slug'],
  'skill-md-risk-level': ['warning', 'Registry risk level'],
  'skill-md-agents': ['info', 'Registry agents'],
  'skill-md-code-block': ['info', 'Registry example'],
  'skill-md-metadata-tokens': ['warning', 'Discovery cost'],
  'skill-md-body-lines': ['warning', 'Body length'],
  'skill-md-body-tokens': ['warning', 'Body cost'],
  'skill-md-token-count': ['warning', 'Configured file budget'],
  'skill-md-reference': ['error', 'Missing local file'],
  'skill-md-reference-escape': ['error', 'Reference leaves the skill'],
  'skill-md-reference-depth': ['warning', 'Indirect reference'],
  'skill-md-orphan': ['warning', 'Unreferenced resource'],
  'skill-md-unchecked': ['warning', 'File contents not checked'],
  'skill-md-unicode': ['error', 'Hidden Unicode'],
  'skill-md-unsafe': ['error', 'Instruction override'],
  'skill-md-destructive': ['error', 'Destructive shell command'],
  'skill-md-download-exec': ['error', 'Remote code execution'],
  'skill-md-exfiltration': ['error', 'Potential secret disclosure'],
  'skill-md-broad-tools': ['warning', 'Unrestricted tools'],
  'skill-md-external-url': ['warning', 'Undocumented external URL'],
  'skill-md-network': ['warning', 'Script network access'],
  'skill-md-shell': ['warning', 'Dynamic shell execution'],
} as const satisfies Record<string, [AuditSeverity, string]>

export type RuleId = keyof typeof RULES

export function issue(rule: RuleId, line: number, message: string, filePath?: string): AuditIssue {
  return { rule, severity: RULES[rule][0], line, message, ...(filePath && { filePath }) }
}

export function validateRules(rules: unknown): asserts rules is Record<string, RuleSetting> {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) throw new Error('Expected a rules object.')
  for (const [id, value] of Object.entries(rules)) {
    if (!Object.hasOwn(RULES, id)) throw new Error('Unknown rule ' + id)
    if (![true, false, 'off', 'error', 'warning', 'warn', 'info'].includes(value)) {
      throw new Error('Invalid severity for ' + id)
    }
  }
}

const order = { error: 0, warning: 1, info: 2 }

export function applyRules(issues: AuditIssue[], rules: AuditOptions['rules'] = {}): AuditIssue[] {
  validateRules(rules)
  return issues.filter(item => {
    const setting = rules[item.rule]
    if (setting === false || setting === 'off') return false
    if (typeof setting === 'string') item.severity = setting === 'warn' ? 'warning' : setting
    return true
  }).sort((a, b) => order[a.severity] - order[b.severity] ||
    (a.filePath ?? '').localeCompare(b.filePath ?? '') || (a.line ?? 1) - (b.line ?? 1))
}
