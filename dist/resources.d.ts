import type { AuditIssue, Target } from './types.js';
export declare function checkResources(content: string, filePath: string, files: Readonly<Record<string, string>>, hosts: Set<string>, target: Target): AuditIssue[];
