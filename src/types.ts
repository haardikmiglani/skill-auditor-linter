export type AgentTargetId = 'claude-code' | 'cursor' | 'gemini-cli' | 'codex' | 'windsurf'

export type RiskLevel = 'read-only' | 'file-write' | 'shell-exec' | 'external-api'

export type AuditSeverity = 'error' | 'warning' | 'info'
export const TARGETS = ['spec', 'claude', 'cursor', 'codex'] as const
export type Target = typeof TARGETS[number]
export type RuleSetting = AuditSeverity | 'warn' | 'off' | boolean
export type Format = 'text' | 'json' | 'sarif'

export interface AuditIssue {
  rule: string
  severity: AuditSeverity
  message: string
  line?: number
  filePath?: string
  context?: string
}

export interface AuditResult {
  filePath: string
  valid: boolean
  issues: AuditIssue[]
  score: number
  tokenCount: number
  metadataTokens: number
  bodyTokens: number
  bodyLines: number
  wordCount: number
  /** The higher of the declared and the inferred level. */
  riskLevel: RiskLevel
  riskLevelSource?: 'declared' | 'inferred'
  /** `risk_level` at the top level or under `metadata`. Missing when the skill declares none. */
  declaredRisk?: RiskLevel
  /** A declared word that is not one of the four levels, such as "high". It does not change the risk. */
  unknownRisk?: string
  /** What the text and scripts describe. */
  inferredRisk: RiskLevel
  agents: AgentTargetId[]
  hasFrontmatter: boolean
  hasPurpose: boolean
  hasInstall: boolean
}

export interface AuditOptions {
  maxTokens?: number
  minScore?: number
  failOnError?: boolean
  outputFormat?: Format
  target?: Target
  directoryName?: string
  rules?: Record<string, RuleSetting>
  /** Resource paths relative to SKILL.md. Omit for a standalone document. */
  files?: Readonly<Record<string, string>>
  /** Keys of `files` whose contents could not be read, such as links and binary scripts. */
  unchecked?: readonly string[]
}

export interface AgentTargetMeta {
  id: AgentTargetId
  label: string
  skillsDir: string
}

export const AGENT_TARGETS: AgentTargetMeta[] = [
  { id: 'claude-code', label: 'Claude Code', skillsDir: '.claude/skills' },
  { id: 'cursor', label: 'Cursor', skillsDir: '.cursor/skills' },
  { id: 'gemini-cli', label: 'Gemini CLI', skillsDir: '.gemini/skills' },
  { id: 'codex', label: 'OpenAI Codex', skillsDir: '.agents/skills' },
  { id: 'windsurf', label: 'Windsurf', skillsDir: '.windsurf/skills' },
]

export const RISK_LEVEL_META: Record<RiskLevel, { label: string; description: string }> = {
  'read-only': {
    label: 'Read-Only',
    description: 'Analyzes files or text without modifying files or executing commands.',
  },
  'file-write': {
    label: 'File Write',
    description: 'Creates or edits workspace documents, spreadsheets, or code files locally.',
  },
  'shell-exec': {
    label: 'Shell Exec',
    description: 'Invokes local CLI tools, test runners, or document scripts.',
  },
  'external-api': {
    label: 'External API',
    description: 'Connects to external web endpoints or third-party APIs.',
  },
}

export const DEFAULT_MAX_TOKENS = 5000
export const DEFAULT_MIN_SCORE = 70
