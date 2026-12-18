export type AgentTargetId = 'claude-code' | 'cursor' | 'gemini-cli' | 'codex' | 'windsurf';
export type RiskLevel = 'read-only' | 'file-write' | 'shell-exec' | 'external-api';
export type AuditSeverity = 'error' | 'warning' | 'info';
export interface AuditIssue {
    rule: string;
    severity: AuditSeverity;
    message: string;
    line?: number;
    context?: string;
}
export interface AuditResult {
    filePath: string;
    valid: boolean;
    issues: AuditIssue[];
    score: number;
    tokenCount: number;
    wordCount: number;
    riskLevel: RiskLevel;
    riskLevelSource?: 'declared' | 'inferred';
    agents: AgentTargetId[];
    hasFrontmatter: boolean;
    hasPurpose: boolean;
    hasInstall: boolean;
}
export interface AuditOptions {
    maxTokens?: number;
    minScore?: number;
    failOnError?: boolean;
    outputFormat?: 'text' | 'json';
}
export interface LintRule {
    id: string;
    name: string;
    description: string;
    severity: AuditSeverity;
    check: (content: string, lines: string[], context?: {
        frontmatter: import('./frontmatter.js').ParsedFrontmatter;
        maxTokens: number;
        tokens: number;
    }) => AuditIssue[];
}
export interface AgentTargetMeta {
    id: AgentTargetId;
    label: string;
    skillsDir: string;
}
export declare const AGENT_TARGETS: AgentTargetMeta[];
export declare const RISK_LEVEL_META: Record<RiskLevel, {
    label: string;
    description: string;
}>;
export declare const DEFAULT_MAX_TOKENS = 4000;
export declare const DEFAULT_MIN_SCORE = 70;
//# sourceMappingURL=types.d.ts.map