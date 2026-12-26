import type { RiskLevel } from './types.js';
export interface ParsedFrontmatter {
    hasBlock: boolean;
    hasOpeningDelimiter: boolean;
    fields: Record<string, string>;
    lines: Record<string, number>;
    bodyLine: number;
    toolList: boolean;
    invalidMetadataLine?: number;
    /** The values under `metadata`. Keys with a hyphen are read as if they had an underscore. */
    metadata: Record<string, string>;
    body: string;
    problems?: {
        line: number;
        message: string;
    }[];
}
/** From harmless to most far-reaching. */
export declare const RISK_LEVELS: readonly RiskLevel[];
export declare function parseFrontmatter(content: string): ParsedFrontmatter;
export declare function isValidRiskLevel(value: string | undefined): value is RiskLevel;
/** The more far-reaching of the given levels. */
export declare function highestRisk(levels: readonly (RiskLevel | undefined)[]): RiskLevel | undefined;
/** What the skill says about itself, at the top level or under `metadata`. When the two differ, the higher one counts. */
export declare function declaredRisk({ fields, metadata }: Pick<ParsedFrontmatter, 'fields' | 'metadata'>): RiskLevel | undefined;
/** A risk that the skill declares in a word of its own, such as "high". It is shown to people, so it is short and printable. */
export declare function unknownRisk({ fields, metadata }: Pick<ParsedFrontmatter, 'fields' | 'metadata'>): string | undefined;
export declare function findMarkdownSection(content: string, sectionName: string): {
    found: boolean;
    hasContent: boolean;
};
