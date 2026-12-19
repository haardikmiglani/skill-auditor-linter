import { type AuditIssue, type RiskLevel, type Target } from './types.js';
/** Explicit documentation declares a host for the entire skill, including its scripts. */
export declare function documentedHosts(markdown: string): Set<string>;
export declare function broadTools(tools: string): boolean;
export declare function scanRisks(content: string, hosts: Set<string>, target: Target, filePath?: string): AuditIssue[];
export declare function detectRiskLevel(content: string, findings?: AuditIssue[]): RiskLevel;
export declare function getRiskMeta(riskLevel: RiskLevel): {
    label: string;
    description: string;
};
export declare function describeRiskLevel(riskLevel: RiskLevel): string;
