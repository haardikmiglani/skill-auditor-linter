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
};
export function detectRiskLevel(content) {
    const lower = content.toLowerCase();
    let detected = 'read-only';
    let maxMatches = 0;
    for (const [level, patterns] of Object.entries(RISK_KEYWORDS)) {
        const matches = patterns.filter((p) => p.test(lower)).length;
        if (matches > maxMatches) {
            maxMatches = matches;
            detected = level;
        }
    }
    return detected;
}
export function getRiskMeta(riskLevel) {
    return RISK_LEVEL_META[riskLevel];
}
export function describeRiskLevel(riskLevel) {
    return RISK_LEVEL_META[riskLevel]?.description ?? '';
}
//# sourceMappingURL=risk-detector.js.map