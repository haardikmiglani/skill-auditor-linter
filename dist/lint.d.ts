import { type ParsedFrontmatter } from './frontmatter.js';
import { type AuditIssue, type AuditOptions } from './types.js';
export declare const LINT_RULES: {
    id: string;
    name: "YAML frontmatter" | "Skill Name" | "Name and folder disagree" | "Required description" | "Discovery trigger" | "Environment requirements" | "Metadata string map" | "Tool list format" | "Nonportable frontmatter" | "Claude command interpolation" | "Missing instructions" | "Ambiguous step" | "Purpose section" | "Install section" | "Registry slug" | "Registry risk level" | "Registry agents" | "Registry example" | "Discovery cost" | "Body length" | "Body cost" | "Configured file budget" | "Missing local file" | "Reference leaves the skill" | "Indirect reference" | "Unreferenced resource" | "File contents not checked" | "Hidden Unicode" | "Instruction override" | "Destructive shell command" | "Remote code execution" | "Potential secret disclosure" | "Unrestricted tools" | "Undocumented external URL" | "Script network access" | "Dynamic shell execution";
    severity: "error" | "warning" | "info";
}[];
export declare function getRuleById(id: string): {
    id: string;
    name: "YAML frontmatter" | "Skill Name" | "Name and folder disagree" | "Required description" | "Discovery trigger" | "Environment requirements" | "Metadata string map" | "Tool list format" | "Nonportable frontmatter" | "Claude command interpolation" | "Missing instructions" | "Ambiguous step" | "Purpose section" | "Install section" | "Registry slug" | "Registry risk level" | "Registry agents" | "Registry example" | "Discovery cost" | "Body length" | "Body cost" | "Configured file budget" | "Missing local file" | "Reference leaves the skill" | "Indirect reference" | "Unreferenced resource" | "File contents not checked" | "Hidden Unicode" | "Instruction override" | "Destructive shell command" | "Remote code execution" | "Potential secret disclosure" | "Unrestricted tools" | "Undocumented external URL" | "Script network access" | "Dynamic shell execution";
    severity: "error" | "warning" | "info";
} | undefined;
export declare function inspect(content: string, filePath: string, options: AuditOptions): {
    fm: ParsedFrontmatter;
    costs: {
        tokenCount: number;
        metadataTokens: number;
        bodyTokens: number;
        bodyLines: number;
    };
    inferred: import("./types.js").RiskLevel;
    hasPurpose: boolean;
    hasInstall: boolean;
    issues: AuditIssue[];
};
export declare function lintContent(content: string, options?: AuditOptions | number, filePath?: string): AuditIssue[];
export declare function fixSkill(content: string, filePath?: string): string;
