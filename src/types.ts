export type AgentTargetId = 'claude-code' | 'cursor' | 'gemini-cli' | 'codex' | 'windsurf'

export type RiskLevel = 'read-only' | 'file-write' | 'shell-exec' | 'external-api'

export type AuditSeverity = 'error' | 'warning' | 'info'

export interface AuditIssue {
  rule: string
  severity: AuditSeverity
  message: string
  line?: number
  context?: string
}

export interface AuditResult {
  filePath: string
  valid: boolean
  issues: AuditIssue[]
  score: number
  tokenCount: number
  wordCount: number
  riskLevel: RiskLevel
  riskLevelSource?: 'declared' | 'inferred'
  agents: AgentTargetId[]
  hasFrontmatter: boolean
  hasPurpose: boolean
  hasInstall: boolean
}

export interface AuditOptions {
  maxTokens?: number
  minScore?: number
  failOnError?: boolean
  outputFormat?: 'text' | 'json'
}

export interface LintRule {
  id: string
  name: string
  description: string
  severity: AuditSeverity
  check: (content: string, lines: string[], context?: {
    frontmatter: import('./frontmatter.js').ParsedFrontmatter
    maxTokens: number
    tokens: number
  }) => AuditIssue[]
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

export const DEFAULT_MAX_TOKENS = 4000
export const DEFAULT_MIN_SCORE = 70
