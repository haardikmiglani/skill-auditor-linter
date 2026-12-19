import type { ParsedFrontmatter } from './frontmatter.js';
import { type AuditIssue } from './types.js';
export declare function countTokens(text: string): number;
export declare function countWords(text: string): number;
export declare function estimateReadingTimeSeconds(tokenCount: number): number;
export declare function measure(content: string, { fields, body }: ParsedFrontmatter): {
    tokenCount: number;
    metadataTokens: number;
    bodyTokens: number;
    bodyLines: number;
};
export declare function checkBudgets(fm: ParsedFrontmatter, costs: ReturnType<typeof measure>, maxTokens?: number): AuditIssue[];
