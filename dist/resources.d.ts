import type { AuditIssue, Target } from './types.js';
/** True for anything in scripts/, a known script extension, or a file that starts with a shebang. */
export declare function isScript(path: string, content?: string): boolean;
/** True when a document names this path, not just part of a longer word. */
export declare function mentions(text: string, path: string): boolean;
export declare function checkResources(content: string, filePath: string, files: Readonly<Record<string, string>>, hosts: Set<string>, target: Target, unchecked?: readonly string[]): AuditIssue[];
