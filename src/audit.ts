import type {
  AgentTargetId,
  AuditOptions,
  AuditResult,
  RiskLevel,
} from './types.js'
import { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE } from './types.js'
import { countTokens, countWords, estimateReadingTimeSeconds } from './token-counter.js'
import { detectRiskLevel, describeRiskLevel, getRiskMeta } from './risk-detector.js'
import { lintContent } from './lint.js'

export type { AuditOptions } from './types.js'

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---/
const HEADING_RE = /^#{1,6}\s+(.+)$/m
const AGENT_PATTERNS: Record<AgentTargetId, RegExp> = {
  'claude-code': /claude[- ]code/i,
  cursor: /cursor/i,
  'gemini-cli': /gemini[- ]cli/i,
  codex: /codex/i,
  windsurf: /windsurf/i,
}

function extractFrontmatter(content: string): { data: Record<string, string>; body: string } {
  const match = content.match(FRONTMATTER_RE)
  if (!match) return { data: {}, body: content }
  const raw = match[1]
  const data: Record<string, string> = {}
  for (const line of raw.split('\n')) {
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (kv) data[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, '')
  }
  const body = content.slice(match[0].length)
  return { data, body }
}

function hasSection(content: string, heading: string): boolean {
  const re = new RegExp(`^#{1,6}\\s+${heading}`, 'im')
  return re.test(content)
}

function detectAgents(content: string): AgentTargetId[] {
  const found: AgentTargetId[] = []
  for (const [id, pattern] of Object.entries(AGENT_PATTERNS)) {
    if (pattern.test(content)) found.push(id as AgentTargetId)
  }
  return found
}

function computeScore(issues: { errors: number; warnings: number; infos: number }): number {
  let score = 100
  score -= issues.errors * 25
  score -= issues.warnings * 10
  score -= issues.infos * 2
  return Math.max(0, Math.min(100, score))
}

export function auditSkill(
  content: string,
  filePath: string,
  options: AuditOptions = {}
): AuditResult {
  const maxTokens = options.maxTokens ?? DEFAULT_MAX_TOKENS
  const minScore = options.minScore ?? DEFAULT_MIN_SCORE

  const { data: frontmatter } = extractFrontmatter(content)
  const hasFrontmatter = Object.keys(frontmatter).length > 0
  const hasPurpose = hasSection(content, 'Purpose')
  const hasInstall = hasSection(content, 'Install')

  const tokenCount = countTokens(content)
  const wordCount = countWords(content)
  const riskLevel = detectRiskLevel(content)
  const agents = detectAgents(content)

  const lintIssues = lintContent(content)
  const errors = lintIssues.filter((i) => i.severity === 'error').length
  const warnings = lintIssues.filter((i) => i.severity === 'warning').length
  const infos = lintIssues.filter((i) => i.severity === 'info').length

  const score = computeScore({ errors, warnings, infos })
  const valid = errors === 0 && score >= minScore && tokenCount <= maxTokens

  return {
    filePath,
    valid,
    issues: lintIssues,
    score,
    tokenCount,
    wordCount,
    riskLevel,
    agents,
    hasFrontmatter,
    hasPurpose,
    hasInstall,
  }
}

export function auditSkillFiles(
  files: Array<{ path: string; content: string }>,
  options: AuditOptions = {}
): AuditResult[] {
  return files.map((f) => auditSkill(f.content, f.path, options))
}

export function formatAuditResult(result: AuditResult, format: 'text' | 'json' = 'text'): string {
  if (format === 'json') {
    return JSON.stringify(result, null, 2)
  }

  const lines: string[] = []
  lines.push(`\nAudit: ${result.filePath}`)
  lines.push(`  Status: ${result.valid ? 'PASS' : 'FAIL'}  Score: ${result.score}/100`)
  lines.push(`  Tokens: ${result.tokenCount}  Words: ${result.wordCount}`)
  lines.push(`  Risk: ${result.riskLevel} (${describeRiskLevel(result.riskLevel)})`)
  lines.push(
    `  Agents: ${result.agents.length > 0 ? result.agents.join(', ') : 'none detected'}`
  )
  lines.push(`  Frontmatter: ${result.hasFrontmatter ? 'yes' : 'no'}`)
  lines.push(`  Purpose section: ${result.hasPurpose ? 'yes' : 'no'}`)
  lines.push(`  Install section: ${result.hasInstall ? 'yes' : 'no'}`)

  if (result.issues.length > 0) {
    lines.push(`  Issues (${result.issues.length}):`)
    for (const issue of result.issues) {
      const line = issue.line ? ` line ${issue.line}` : ''
      lines.push(`    [${issue.severity}] ${issue.rule}${line}: ${issue.message}`)
    }
  } else {
    lines.push(`  Issues: none`)
  }

  lines.push('')
  return lines.join('\n')
}

export function printAuditSummary(results: AuditResult[]): string {
  const total = results.length
  const passed = results.filter((r) => r.valid).length
  const failed = total - passed
  const avgScore = total > 0 ? Math.round(results.reduce((s, r) => s + r.score, 0) / total) : 0
  const totalTokens = results.reduce((s, r) => s + r.tokenCount, 0)
  const totalIssues = results.reduce((s, r) => s + r.issues.length, 0)

  const lines: string[] = []
  lines.push('\n=== SKILL.md Audit Summary ===')
  lines.push(`Files audited: ${total}`)
  lines.push(`Passed: ${passed}`)
  lines.push(`Failed: ${failed}`)
  lines.push(`Average score: ${avgScore}/100`)
  lines.push(`Total tokens: ${totalTokens}`)
  lines.push(`Total issues: ${totalIssues}`)
  lines.push('=============================\n')
  return lines.join('\n')
}

export { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE }
