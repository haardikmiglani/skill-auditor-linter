import type { RiskLevel } from './types.js';
export declare function detectRiskLevel(content: string): RiskLevel;
export declare function getRiskMeta(riskLevel: RiskLevel): {
    label: string;
    description: string;
};
export declare function describeRiskLevel(riskLevel: RiskLevel): string;
//# sourceMappingURL=risk-detector.d.ts.map