import { RISK_LEVEL_META } from './types.js';
const RISK_KEYWORDS = {
    'read-only': [
        /analyz?e/i,
        /review/i,
        /summariz/i,
        /extract/i,
        /read/i,
        /inspect/i,
    ],
    'file-write': [
        /\b(?:write|edit|create|save|generate|patch)\b.{0,60}\b(?:files?|documents?|spreadsheets?|code|disk)\b/i,
    ],
    'shell-exec': [
        /\b(?:execute|run|invoke)\s+(?:a |the )?(?:shell|commands?|tests?|npm|node|python3?|scripts?|cli)\b/i,
        /\b(?:npm|pnpm|yarn)\s+(?:install|run|test|exec)\b/i,
    ],
    'external-api': [
        /\b(?:fetch|post|send|call|query|contact)\b.{0,64}\b(?:api|endpoint|webhook|https?)\b/i,
        /\b(?:curl|wget|axios)\s+|fetch\(/i,
    ],
};
export function detectRiskLevel(content) {
    const actions = content.split('\n').filter(line => !/\b(?:never|avoid|do not|don't|must not)\b/i.test(line)).join('\n');
    for (const level of ['external-api', 'shell-exec', 'file-write']) {
        if (RISK_KEYWORDS[level].some(pattern => pattern.test(actions)))
            return level;
    }
    return 'read-only';
}
export function getRiskMeta(riskLevel) {
    return RISK_LEVEL_META[riskLevel];
}
export function describeRiskLevel(riskLevel) {
    return RISK_LEVEL_META[riskLevel]?.description ?? '';
}
//# sourceMappingURL=risk-detector.js.map