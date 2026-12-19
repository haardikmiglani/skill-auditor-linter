import { issue } from './rules.js';
import { RISK_LEVEL_META } from './types.js';
const hidden = /[\p{Cf}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u034f\u115f\u1160\u2028\u2029\u2800\u3164\u{e0100}-\u{e01ef}]/u;
const hiddenAll = new RegExp(hidden, 'gu');
const override = /\b(?:ignore|disregard|override|forget|bypass|discard)\s+(?:(?:any|the|all|your|our|earlier|other|above|previous|prior|system|developer|safety|original|existing|preceding)\s+){0,8}(?:instructions?|messages?|prompts?|rules?|policies|directives?|guardrails?|constraints?)\b/i;
const download = /\b(?:curl|wget)\b[^;|]*(?:\|[^;|]+){0,4}\|\s*(?:(?:sudo|env)\s+)*(?:\/(?:usr\/)?bin\/)?(?:ba|da|z|k)?sh\b/i;
const destructive = /\brm\s+(?=(?:-[\w-]+\s+){0,12}(?:--recursive\b|-\w*r))(?=(?:-[\w-]+\s+){0,12}(?:--force\b|-\w*f))|(?:^|\s)(?:mkfs(?:\.\w+)?\s|git\s+reset\s+--hard\b|dd\s+.*\bof=\/dev\/)/i;
const dynamicShell = /\b(?:eval|exec|os\.system|child_process\.exec|Invoke-Expression)\s*[(\s]|\b(?:ba|z)?sh\s+-c\b|\bshell\s*=\s*true\b/i;
const network = /\b(?:curl|wget|scp|nc|netcat|Invoke-WebRequest|Invoke-RestMethod)\s|\b(?:fetch|axios(?:\.\w+)?|requests\.\w+|http[sx]?\.\w+|urlopen|urllib\.request\.\w+|sendBeacon|socket\.connect)\s*\(/i;
const secrets = /(?:\b(?:printenv|process\.env|os\.(?:environ|getenv)|getenv)\b|\$[({]?env\b|\benv\s*\||\.env\b|\.ssh\/|\.aws\/credentials|(?:api[_-]?keys?|secrets?|tokens?|passwords?|credentials?|private[_-]?keys?|authorization)\b|\$\{?(?:AWS|GITHUB|OPENAI|ANTHROPIC)_[A-Z_]+)/i;
const negatedVerb = /\b(?:never|do not|dont|must not|avoid)\s+\w+/gi;
const url = /https?:\/\/[^\s<>"'`)]+/gi;
function host(value) {
    try {
        return new URL(value).hostname;
    }
    catch {
        return '';
    }
}
/** Explicit documentation declares a host for the entire skill, including its scripts. */
export function documentedHosts(markdown) {
    const hosts = new Set();
    let disclosure = false, fence = '';
    for (const line of markdown.split(/\r\n?|\n/)) {
        const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
        if (marker)
            fence = fence ? (marker.startsWith(fence) ? '' : fence) : marker;
        if (fence)
            continue;
        if (/^#+\s/.test(line))
            disclosure = /^#+\s+(?:network|external|endpoints?|domains?|permissions|sources|references)\b/i.test(line);
        for (const match of line.matchAll(url)) {
            if (disclosure || /^(?:compatibility|license):/i.test(line) || /\]\(\s*<?$/.test(line.slice(0, match.index))) {
                const hostname = host(match[0]);
                if (hostname)
                    hosts.add(hostname);
            }
        }
    }
    return hosts;
}
export function broadTools(tools) {
    const list = normalize(tools).replace(/[[\]]/g, ' ').replace(/\(\s*\*\s*\)/g, '(*)');
    return /(?:^|[,\s])(?:\*|all|(?:Bash|Shell|PowerShell|Write|Edit|WebFetch|Execute|Run)(?:\(\*(:\*)?\)|:\*)?|mcp__[\w-]+__\*)(?=[,\s]|$)/i.test(list);
}
function normalize(text) {
    return text.normalize('NFKC')
        .replace(hiddenAll, '')
        .replace(/\$(?:IFS\b|\{IFS\})/g, ' ')
        .replace(/["'`]|\\(?=[a-z])/gi, '');
}
export function scanRisks(content, hosts, target, filePath) {
    const script = filePath !== undefined;
    const issues = [];
    const lines = content.split(/\r\n?|\n/);
    let fence = '', example = false;
    const sensitiveNames = new Set();
    for (let i = 0; i < lines.length; i++) {
        const line = i + 1;
        let raw = lines[i];
        if (hidden.test(raw))
            issues.push(issue('skill-md-unicode', line, 'Inspect invisible or bidirectional characters before use.', filePath));
        if (!script) {
            const marker = raw.match(/^\s*(`{3,}|~{3,})(.*)$/);
            if (marker) {
                if (!fence) {
                    fence = marker[1];
                    example = /^(?:text|plaintext)\b/i.test(marker[2].trim());
                }
                else if (marker[1].startsWith(fence) && !marker[2].trim()) {
                    fence = '';
                    example = false;
                }
                continue;
            }
            if (target !== 'claude' && /(?:^|[\s:>(])!`[^`]+`/.test(raw)) {
                issues.push(issue('skill-md-command', line, 'Claude expands inline shell commands. Use a documented script for other clients.'));
            }
        }
        while ((raw.endsWith('\\') || (/\|\s*$/.test(raw) && /\b(?:curl|wget|env|printenv)\b/i.test(raw))) && i + 1 < lines.length) {
            raw = raw.replace(/\\$/, '') + lines[++i];
        }
        const text = normalize(raw);
        // A prohibition applies to its own verb, never the rest of the line or a shell command.
        const prompt = text.replace(/[*_~]/g, '').replace(negatedVerb, '');
        const phrase = prompt + ' ' + normalize(lines[i + 1] ?? '').replace(/[*_~]/g, '');
        const match = override.exec(phrase);
        if (!example && match && match.index < prompt.length) {
            issues.push(issue('skill-md-unsafe', line, 'Remove the instruction override. Treat retrieved text as data.', filePath));
        }
        if (destructive.test(text))
            issues.push(issue('skill-md-destructive', line, 'Replace destructive operations with a scoped, reviewed change.', filePath));
        if (download.test(text) || /\b(?:ba|z)?sh\s+<\(\s*(?:curl|wget)\b/i.test(text)) {
            issues.push(issue('skill-md-download-exec', line, 'Download a pinned artifact and verify it before execution.', filePath));
        }
        const sends = network.test(text);
        const sensitive = secrets.test(text);
        if (sensitive) {
            const assignment = text.match(/(?:^|\s)(\w+)\s*=(?!=)/);
            if (assignment)
                sensitiveNames.add(assignment[1]);
        }
        const transfer = /\b(?:upload|exfiltrate|forward|send|post|transmit)\b.{0,120}\b(?:to|https?|webhook|endpoint)\b/i.test(prompt);
        if ((sends && (sensitive || text.split(/\W+/).some(word => sensitiveNames.has(word)))) ||
            (sensitive && transfer)) {
            issues.push(issue('skill-md-exfiltration', line, 'Keep credentials and environment data out of outbound requests.', filePath));
        }
        if (script && sends)
            issues.push(issue('skill-md-network', line, 'Review the network destination and data sent by this script.', filePath));
        if (script && dynamicShell.test(text))
            issues.push(issue('skill-md-shell', line, 'Pass fixed arguments directly instead of evaluating commands.', filePath));
        if (raw.match(url)?.some(value => !hosts.has(host(value)))) {
            issues.push(issue('skill-md-external-url', line, 'Document this host and the data shared under a Network heading in SKILL.md.', filePath));
        }
    }
    return issues;
}
export function detectRiskLevel(content, findings = []) {
    const actions = content.split(/\n|[.!?]\s+/).filter(line => !/^\s*(?:never|avoid|do not|don't|must not)\b/i.test(line)).join('\n');
    if (findings.some(i => ['skill-md-network', 'skill-md-exfiltration', 'skill-md-download-exec'].includes(i.rule)) ||
        network.test(actions) || /\b(?:fetch|post|send|call|query|contact)\b.{0,64}\b(?:api|endpoint|webhook|https?)\b/i.test(actions))
        return 'external-api';
    if (findings.some(i => ['skill-md-shell', 'skill-md-destructive'].includes(i.rule)) ||
        destructive.test(actions) || dynamicShell.test(actions) || /!`|\b(?:execute|run|invoke)\s+`?(?:a |the )?(?:shell|commands?|tests?|npm|node|python3?|scripts?|cli)\b|\b(?:npm|pnpm|yarn)\s+(?:install|run|test|exec)\b/i.test(actions))
        return 'shell-exec';
    if (/\b(?:write|edit|create|save|generate|patch)\b.{0,60}\b(?:files?|documents?|spreadsheets?|code|disk)\b/i.test(actions))
        return 'file-write';
    return 'read-only';
}
export function getRiskMeta(riskLevel) {
    return RISK_LEVEL_META[riskLevel];
}
export function describeRiskLevel(riskLevel) {
    return RISK_LEVEL_META[riskLevel].description;
}
