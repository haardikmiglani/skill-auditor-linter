import type { AuditResult } from './types.js';
export declare function toSarif(reports: AuditResult[]): {
    $schema: string;
    version: string;
    runs: {
        tool: {
            driver: {
                name: string;
                informationUri: string;
                rules: {
                    id: "skill-md-frontmatter" | "skill-md-name" | "skill-md-directory" | "skill-md-description" | "skill-md-trigger" | "skill-md-compatibility" | "skill-md-metadata" | "skill-md-allowed-tools" | "skill-md-portability" | "skill-md-command" | "skill-md-body" | "skill-md-ambiguous" | "skill-md-purpose" | "skill-md-install" | "skill-md-slug" | "skill-md-risk-level" | "skill-md-agents" | "skill-md-code-block" | "skill-md-metadata-tokens" | "skill-md-body-lines" | "skill-md-body-tokens" | "skill-md-token-count" | "skill-md-reference" | "skill-md-reference-escape" | "skill-md-reference-depth" | "skill-md-orphan" | "skill-md-unchecked" | "skill-md-unicode" | "skill-md-unsafe" | "skill-md-destructive" | "skill-md-download-exec" | "skill-md-exfiltration" | "skill-md-broad-tools" | "skill-md-external-url" | "skill-md-network" | "skill-md-shell";
                    shortDescription: {
                        text: "YAML frontmatter" | "Skill Name" | "Name and folder disagree" | "Required description" | "Discovery trigger" | "Environment requirements" | "Metadata string map" | "Tool list format" | "Nonportable frontmatter" | "Claude command interpolation" | "Missing instructions" | "Ambiguous step" | "Purpose section" | "Install section" | "Registry slug" | "Registry risk level" | "Registry agents" | "Registry example" | "Discovery cost" | "Body length" | "Body cost" | "Configured file budget" | "Missing local file" | "Reference leaves the skill" | "Indirect reference" | "Unreferenced resource" | "File contents not checked" | "Hidden Unicode" | "Instruction override" | "Destructive shell command" | "Remote code execution" | "Potential secret disclosure" | "Unrestricted tools" | "Undocumented external URL" | "Script network access" | "Dynamic shell execution";
                    };
                    defaultConfiguration: {
                        level: "error" | "warning" | "note";
                    };
                    helpUri: string;
                }[];
            };
        };
        results: {
            ruleId: string;
            ruleIndex: number;
            level: "error" | "warning" | "note";
            message: {
                text: string;
            };
            locations: {
                physicalLocation: {
                    artifactLocation: {
                        uri: string;
                    };
                    region: {
                        startLine: number;
                    };
                };
            }[];
        }[];
    }[];
};
