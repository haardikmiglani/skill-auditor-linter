import type { ParsedFrontmatter } from './frontmatter.js'
import { issue } from './rules.js'
import { DEFAULT_MAX_TOKENS, type AuditIssue } from './types.js'

export function countTokens(text: string): number {
  if (!text) return 0
  const cleaned = text.replace(/\s+/g, ' ').trim()
  if (cleaned.length === 0) return 0
  return Math.ceil(cleaned.length / 4)
}

export function countWords(text: string): number {
  if (!text) return 0
  const cleaned = text.trim()
  if (cleaned.length === 0) return 0
  return cleaned.split(/\s+/).length
}

export function estimateReadingTimeSeconds(tokenCount: number): number {
  return Math.max(1, Math.round((tokenCount / 200) * 60))
}

export function measure(content: string, { fields, body }: ParsedFrontmatter) {
  return {
    tokenCount: countTokens(content),
    metadataTokens: countTokens([fields.name, fields.description].join(' ')),
    bodyTokens: countTokens(body),
    bodyLines: body ? body.replace(/\n$/, '').split('\n').length : 0,
  }
}

export function checkBudgets(fm: ParsedFrontmatter, costs: ReturnType<typeof measure>, maxTokens?: number) {
  const issues: AuditIssue[] = []
  const { metadataTokens, bodyTokens, bodyLines, tokenCount } = costs
  if (metadataTokens > 100) issues.push(issue('skill-md-metadata-tokens', fm.lines.description ?? 1,
    `Discovery uses about ${metadataTokens} tokens. Aim for 100 and move details into the body.`))
  if (bodyLines >= 500) issues.push(issue('skill-md-body-lines', fm.bodyLine + 499,
    `Body has ${bodyLines} lines. Keep it under 500 by moving details to references/.`))
  if (bodyTokens >= DEFAULT_MAX_TOKENS) issues.push(issue('skill-md-body-tokens', fm.bodyLine,
    `Body uses about ${bodyTokens} tokens. Keep it under ${DEFAULT_MAX_TOKENS} by moving examples to references/.`))
  if (maxTokens !== undefined && tokenCount > maxTokens) issues.push(issue('skill-md-token-count', 1,
    `Estimated ${tokenCount} tokens exceed the ${maxTokens} file budget. Move examples to references/.`))
  return issues
}
