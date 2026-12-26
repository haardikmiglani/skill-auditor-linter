import type {
  AgentTargetId,
  AuditIssue,
  AuditOptions,
  AuditResult,
} from './types.js'
import { DEFAULT_MAX_TOKENS, DEFAULT_MIN_SCORE } from './types.js'
import { countWords } from './token-counter.js'
import { describeRiskLevel } from './risk-detector.js'
import { inspect } from './lint.js'
import { declaredRisk as readDeclaredRisk, highestRisk, unknownRisk as readUnknownRisk } from './frontmatter.js'
import { toSarif } from './sarif.js'

export type { AuditOptions } from './types.js'

const AGENT_PATTERNS: Record<AgentTargetId, RegExp> = {
  'claude-code': /claude[- ]code/i,
  cursor: /cursor/i,
  'gemini-cli': /gemini[- ]cli/i,
  codex: /codex/i,
  windsurf: /windsurf/i,
}

function detectAgents(content: string): AgentTargetId[] {
  const found: AgentTargetId[] = []
  for (const [id, pattern] of Object.entries(AGENT_PATTERNS)) {
    if (pattern.test(content)) found.push(id as AgentTargetId)
  }
  return found
}

const cost = { error: 25, warning: 10, info: 2 }

/** The first finding of a rule costs its full weight and each repeat costs half of the one before, so one rule cannot use up the score. An unsupported field always costs its full weight, because each one blocks an upload. */
function computeScore(issues: AuditIssue[]): number {
  const next = new Map<string, number>()
  let score = 100
  for (const { rule, severity } of issues) {
    const points = next.get(rule) ?? cost[severity]
    if (rule !== 'skill-md-portability') next.set(rule, points / 2)
    score -= points
  }
  return Math.max(0, Math.round(score))
}

export function auditSkill(
  content: string,
  filePath = 'SKILL.md',
  options: AuditOptions = {}
): AuditResult {
  const minScore = options.minScore ?? DEFAULT_MIN_SCORE
  const { fm: frontmatter, costs, inferred, issues: lintIssues, hasPurpose, hasInstall } = inspect(content, filePath, options)
  const hasFrontmatter = frontmatter.hasBlock
  const wordCount = countWords(content)
  const declaredRisk = readDeclaredRisk(frontmatter)
  const unknownRisk = readUnknownRisk(frontmatter)
  const riskLevel = highestRisk([declaredRisk, inferred])!
  const agents = detectAgents(content)

  const errors = lintIssues.filter((i) => i.severity === 'error').length

  const score = computeScore(lintIssues)
  const valid = errors === 0 && score >= minScore && !lintIssues.some(i => i.rule === 'skill-md-token-count')

  return {
    filePath,
    valid,
    issues: lintIssues,
    score,
    ...costs,
    wordCount,
    riskLevel,
    riskLevelSource: declaredRisk === riskLevel ? 'declared' : 'inferred',
    ...(declaredRisk && { declaredRisk }),
    ...(unknownRisk && { unknownRisk }),
    inferredRisk: inferred,
    agents,
    hasFrontmatter,
    hasPurpose,
    hasInstall,
  }
}

export function auditSkillFiles(
  /** Set `unchecked` on a link or binary whose contents you could not read as text. */
  files: Array<{ path: string; content: string; unchecked?: boolean }>,
  options: AuditOptions = {}
): AuditResult[] {
  const entries = files.map(f => ({ ...f, path: f.path.replace(/\\/g, '/').replace(/^\.\//, '') }))
  const skills = entries.filter(f => /(?:^|\/)SKILL\.md$/.test(f.path))
  if (!skills.length) return files.map(f => auditSkill(f.content, f.path, options))
  const parent = (path: string) => path.slice(0, path.lastIndexOf('/') + 1)
  const roots = new Map<string, Record<string, string>>()
  const missed = new Map<string, string[]>()
  for (const { path } of skills) {
    roots.set(parent(path), Object.create(null))
    missed.set(parent(path), [])
  }
  for (const { path, content, unchecked } of entries) {
    let dir = parent(path)
    if (path === dir + 'SKILL.md') continue
    while (dir && !roots.has(dir)) dir = parent(dir.slice(0, -1))
    const bundle = roots.get(dir)
    if (bundle) bundle[path.slice(dir.length)] = unchecked ? '' : content
    if (bundle && unchecked) missed.get(dir)!.push(path.slice(dir.length))
  }
  return skills.map(({ path, content }) => auditSkill(content, path, {
    ...options, files: roots.get(parent(path)), unchecked: missed.get(parent(path)),
  }))
}

export function formatAuditResult(result: AuditResult, format: 'text' | 'json' | 'sarif' = 'text'): string {
  if (format === 'sarif') return JSON.stringify(toSarif([result]), null, 2)
  if (format === 'json') {
    return JSON.stringify(result, null, 2)
  }

  const lines: string[] = []
  lines.push(`\nAudit: ${result.filePath}`)
  lines.push(`  Status: ${result.valid ? 'PASS' : 'FAIL'}  Score: ${result.score}/100`)
  lines.push(`  Tokens: ${result.tokenCount} in the whole file  Words: ${result.wordCount}`)
  lines.push(`  Discovery: ${result.metadataTokens} tokens  Body: ${result.bodyTokens} tokens, ${result.bodyLines} line${result.bodyLines === 1 ? '' : 's'}`)
  lines.push(`  Risk: ${result.riskLevel} (${describeRiskLevel(result.riskLevel)})`)
  lines.push(`    Declared: ${result.declaredRisk ?? (result.unknownRisk ? `"${result.unknownRisk}", not a known level` : 'nothing')}  Found in the text: ${result.inferredRisk}`)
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
      const path = issue.filePath && issue.filePath !== result.filePath ? ' ' + issue.filePath : ''
      lines.push(`    [${issue.severity}] ${issue.rule}${path}${line}: ${issue.message}`)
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
