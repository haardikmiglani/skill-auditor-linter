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
