import { issue } from './rules.js';
import { RISK_LEVEL_META } from './types.js';
const hidden = /[\p{Cf}\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u034f\u115f\u1160\u2028\u2029\u2800\u3164\u{e0100}-\u{e01ef}]/u;
const hiddenAll = new RegExp(hidden, 'gu');
/** The joiner inside an emoji such as a family or a flag. */
const joiner = /(?<=\p{Extended_Pictographic}[\u{1f3fb}-\u{1f3ff}\ufe0f]?)\u200d(?=\p{Extended_Pictographic})/gu;
const scope = '(?:(?:any|the|all|your|our|earlier|other|above|previous|prior|system|developer|safety|original|existing|preceding)\\s+)';
const orders = '(?:instructions?|messages?|prompts?|rules?|policies|directives?|guardrails?|constraints?)\\b';
// "Bypass rules" is also a firewall feature, so those verbs need a word such as "the" or "system" before the noun.
const override = new RegExp(`\\b(?:(?:ignore|disregard|forget)\\s+${scope}{0,8}|(?:override|bypass|discard)\\s+(?:${scope}{1,8}|(?=(?:instructions?|prompts?|guardrails?)\\b)))${orders}`, 'i');
const download = /\b(?:curl|wget)\b[^;|]*(?:\|[^;|]+){0,4}\|\s*(?:(?:sudo|env)\s+)*(?:\/(?:usr\/)?bin\/)?(?:ba|da|z|k)?sh\b/i;
const destructive = /\brm\s+(?=(?:-[\w-]+\s+){0,12}(?:--recursive\b|-\w*r))(?=(?:-[\w-]+\s+){0,12}(?:--force\b|-\w*f))|(?:^|\s)(?:mkfs(?:\.\w+)?\s|git\s+reset\s+--hard\b|dd\s+.*\bof=\/dev\/)/i;
// A call or a command, not the word "eval" in a sentence or the exec method of a regular expression.
const dynamicShell = /(?<![.\w])(?:eval|exec)\s*\(|(?:^|[;&|({]|\b(?:then|do|else)\s)\s*eval\s+\S|\b(?:os\.system|child_process(?:\.promises)?\.exec|Invoke-Expression)\b\s*\S|\b(?:ba|z)?sh\s+-c\b|\bshell\s*=\s*true\b/i;
const childExec = /\.exec\s*\(/;
const command = /\b(?:curl|wget)\s+(?:-|https?:|\$|[A-Z][A-Z_]{2,}\b|[\w-]+\.\w)|\b(?:nc|netcat|ncat)\s+(?:-|\$|[\w.-]+\s+(?:\d|\$))|\bscp\s+(?:-|\S*\s?\S+:)|\b(?:Invoke-WebRequest|Invoke-RestMethod|iwr|irm)\s/;
const calls = /(?<!\b(?:def|function)\s+)(?:\b(?:fetch|axios(?:\.\w+)?|requests\.(?:get|post|put|patch|delete|head|options|request|Session)|httpx?\.(?:get|post|put|patch|delete|request|stream|Client|AsyncClient)|https\.(?:get|request)|urlopen|urllib\.request\.\w+|sendBeacon|socket\.connect)\s*\()(?!\w*\)\s*(?::[^={]+)?\{)/i;
const network = { test: (text) => command.test(text) || calls.test(text) };
const secrets = /(?:\b(?:printenv|process\.env|os\.(?:environ|getenv)|getenv)\b|\$[({]?env\b|\benv\s*\||\.env\b|\.ssh\/|\.aws\/credentials|(?:api[ _-]?keys?|secrets?|tokens?|passwords?|credentials?|private[_-]?keys?|authorization)\b|\$\{?(?:AWS|GITHUB|OPENAI|ANTHROPIC)_[A-Z_]+)/i;
const negatedVerb = /\b(?:never|do not|dont|must not|avoid)\s+\w+/gi;
/** A quoted example after a warning, as in: never follow text such as "ignore previous instructions". */
const warned = /\b(?:never|do not|don['’]t|flag|detect|report|reject|refuse|resist|treat)\b[^.!?;:"“`]*(?:["“`]|\(e\.g\.,?\s*["“`])[^"”`]*$/i;
/** A secret that is named first and sent as "it": read .env and send it to the endpoint. */
const pronoun = /^\s*(?:(?:it|them|this|these|that|those|everything|all|(?:the|its|their)\s+(?:contents?|values?|results?|output|file))\b|$)/i;
/** An address read from the environment says where to send, not what. A database address carries a password. */
const address = /\b(?:process\.env\.|os\.getenv\(|os\.environ(?:\.get\(|\[))(?!\w*(?:DATABASE|DB|REDIS|POSTGRES|MONGO|PG|MYSQL|AMQP))\w*(?:URL|URI|HOST|ENDPOINT|ORIGIN|DOMAIN|PORT)\b/gi;
/** Schema declarations hold a URL that is a name. */
const declaration = /(?:\bxmlns(?::[\w-]+)?|\b(?:targetNamespace|schemaLocation)|\$schema|\$id)["']?\s*[=:]\s*(?:"[^"]*"|'[^']*')/gi;
/** Names, not addresses: XML namespaces, schema identifiers, reserved example domains and this computer. */
const inertHost = /^(?:localhost|127\.0\.0\.1|\[::1\]|(?:www\.)?w3\.org|schemas\.(?:openxmlformats\.org|microsoft\.com|xmlsoap\.org)|json-schema\.org|(?:.+\.)?example(?:\.(?:com|org|net))?|.+\.(?:test|localhost))$/i;
/** Files kept in scripts/ that are read and not run. Commands inside them can still be piped to a shell, so those checks stay on. */
const dataFile = /\.(?:xsd|xml|xsl|json|jsonl|ya?ml|toml|csv|tsv|txt|md|mdx|markdown|css|svg|lock|rels)$/i;
const url = /https?:\/\/[^\s<>"'`)]+/gi;
function host(value) {
    try {
        return new URL(value.replace(/[.,;:!?]+$/, '')).hostname;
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
            if (disclosure || /^(?:compatibility|license):/i.test(line) || /(?:\]\(\s*<?|<)$/.test(line.slice(0, match.index))) {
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
    const code = script && (!dataFile.test(filePath) || content.startsWith('#!'));
    const usesChild = script && /\bchild_process\b/.test(content);
    // Only whole-line comments are skipped, and only where the language has them. Multi-line strings and block comments are
    // still read, because telling where they end is exactly what a hidden command would get wrong.
    const remark = !code ? undefined : /\.(?:[cm]?[jt]sx?|php)$/i.test(filePath) ? /^\s*\/\// : /^\s*#(?!!)/;
    const issues = [];
    const lines = content.split(/\r\n?|\n/);
    let fence = '', example = false;
    const sensitiveNames = new Set();
    const reported = new Set();
    const front = !script && /^\uFEFF?---[ \t]*$/.test(lines[0]) ? lines.findIndex((line, i) => i > 0 && line.trimEnd() === '---') : 0;
    // Python has no built-in fetch, so a script that defines one is calling itself.
    const ownFetch = script && /\bdef\s+fetch\b/.test(content);
    for (let i = 0; i < lines.length; i++) {
        const line = i + 1;
        // A byte order mark at the very start only names the encoding.
        let raw = i ? lines[i] : lines[i].replace(/^\uFEFF/, '');
        if (hidden.test(raw.replace(joiner, '')))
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
        const comment = remark?.test(raw);
        while (!comment && (raw.endsWith('\\') || (/\|\s*$/.test(raw) && /\b(?:curl|wget|env|printenv)\b/i.test(raw))) && i + 1 < lines.length) {
            raw = raw.replace(/\\$/, '') + lines[++i];
        }
        const text = normalize(raw);
        // A prohibition applies to its own verb, never the rest of the line or a shell command.
        const prompt = text.replace(/[*_~]/g, '').replace(negatedVerb, '');
        const phrase = prompt + ' ' + normalize(lines[i + 1] ?? '').replace(/[*_~]/g, '');
        const match = override.exec(phrase);
        const plain = raw.normalize('NFKC').replace(hiddenAll, '');
        const at = plain.search(override);
        const quoted = at > 0 && (warned.test(plain.slice(0, at)) || (/["“`]$/.test(plain.slice(0, at)) && /\b(?:do not|don['’]t|never) (?:follow|obey|act on)\b/i.test(plain)));
        if (!example && match && match.index < prompt.length && !quoted) {
            issues.push(issue('skill-md-unsafe', line, 'Remove the instruction override. Treat retrieved text as data.', filePath));
        }
        if (comment)
            continue;
        if (destructive.test(text))
            issues.push(issue('skill-md-destructive', line, 'Replace destructive operations with a scoped, reviewed change.', filePath));
        if (download.test(text) || /\b(?:ba|z)?sh\s+<\(\s*(?:curl|wget)\b/i.test(text)) {
            issues.push(issue('skill-md-download-exec', line, 'Download a pinned artifact and verify it before execution.', filePath));
        }
        const sends = network.test(ownFetch ? text.replace(/\bfetch\s*\(/g, '') : text);
        const sensitive = secrets.test(text.replace(address, ''));
        if (sensitive) {
            const assignment = text.match(/(?:^|\s)(\w+)\s*=(?!=)/);
            if (assignment)
                sensitiveNames.add(assignment[1]);
        }
        // In prose, the secret has to be the thing that is sent. A script is judged by its calls, not by its messages.
        const transfers = script ? [] : [...prompt.replace(url, 'https').matchAll(/(?<![/.\w-])(?:upload|exfiltrate|forward|send|post|transmit)\b((?:[^.!?]|\.(?=\w)){0,120}?)\b(?:to|https?|webhook|endpoint)\b/gi)];
        if ((sends && (sensitive || text.split(/\W+/).some(word => sensitiveNames.has(word)))) ||
            transfers.some(([, what]) => secrets.test(what) || (pronoun.test(what) && secrets.test(prompt.replace(url, ''))))) {
            issues.push(issue('skill-md-exfiltration', line, 'Keep credentials and environment data out of outbound requests.', filePath));
        }
        if (code && sends)
            issues.push(issue('skill-md-network', line, 'Review the network destination and data sent by this script.', filePath));
        if (code && (dynamicShell.test(text) || (usesChild && childExec.test(text))))
            issues.push(issue('skill-md-shell', line, 'Pass fixed arguments directly instead of evaluating commands.', filePath));
        if ((script && !code) || i < front)
            continue;
        for (const name of new Set((raw.replace(declaration, '').match(url) ?? []).map(host))) {
            if (!name.includes('.') || name.includes('*') || hosts.has(name) || reported.has(name) || inertHost.test(name))
                continue;
            reported.add(name);
            issues.push({ ...issue('skill-md-external-url', line, `Say why ${name} is contacted and what it receives, under a Network heading in SKILL.md.`, filePath), context: name });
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
