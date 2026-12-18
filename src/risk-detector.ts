import type { RiskLevel } from './types.js'
import { RISK_LEVEL_META } from './types.js'

const RISK_KEYWORDS: Record<RiskLevel, RegExp[]> = {
  'read-only': [
    /analyz?e/i,
    /review/i,
    /summariz/i,
    /extract/i,
    /read/i,
    /inspect/i,
  ],
  'file-write': [
    /write/i,
    /edit/i,
    /create.*file/i,
    /save/i,
    /generate.*doc/i,
    /patch/i,
  ],
  'shell-exec': [
    /exec/i,
    /shell/i,
    /command/i,
    /cli/i,
    /test runner/i,
    /npm/i,
    /node/i,
    /run/i,
  ],
  'external-api': [
    /api/i,
    /endpoint/i,
    /webhook/i,
    /http/i,
    /fetch/i,
    /axios/i,
    /curl/i,
  ],
}

export function detectRiskLevel(content: string): RiskLevel {
  const lower = content.toLowerCase()
  let detected: RiskLevel = 'read-only'
  let maxMatches = 0

  for (const [level, patterns] of Object.entries(RISK_KEYWORDS)) {
    const matches = patterns.filter((p) => p.test(lower)).length
    if (matches > maxMatches) {
      maxMatches = matches
      detected = level as RiskLevel
    }
  }

  return detected
}

export function getRiskMeta(riskLevel: RiskLevel) {
  return RISK_LEVEL_META[riskLevel]
}

export function describeRiskLevel(riskLevel: RiskLevel): string {
  return RISK_LEVEL_META[riskLevel]?.description ?? ''
}
