export interface ParsedFrontmatter {
    hasBlock: boolean;
    hasOpeningDelimiter: boolean;
    fields: Record<string, string>;
    lines: Record<string, number>;
    bodyLine: number;
    toolList: boolean;
    invalidMetadataLine?: number;
    body: string;
    problems?: {
        line: number;
        message: string;
    }[];
}
export declare function parseFrontmatter(content: string): ParsedFrontmatter;
export declare function isValidRiskLevel(value: string | undefined): value is 'read-only' | 'file-write' | 'shell-exec' | 'external-api';
export declare function findMarkdownSection(content: string, sectionName: string): {
    found: boolean;
    hasContent: boolean;
};
