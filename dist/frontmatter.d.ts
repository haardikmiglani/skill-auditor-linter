export interface ParsedFrontmatter {
    hasBlock: boolean;
    hasOpeningDelimiter: boolean;
    fields: Record<string, string>;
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
//# sourceMappingURL=frontmatter.d.ts.map