import { issue } from './rules.js';
import { scanRisks } from './risk-detector.js';
const bundled = /^(?:scripts|references|assets)\//;
const markdown = /\.(?:md|mdx|markdown)$/i;
const script = /\.(?:sh|bash|zsh|fish|ps1|bat|cmd|py|[cm]?[jt]s|rb|pl|php|lua)$/i;
/** True for anything in scripts/, a known script extension, or a file that starts with a shebang. */
export function isScript(path, content = '') {
    return path.startsWith('scripts/') || script.test(path) || content.startsWith('#!');
}
const link = /(?:\]\(\s*|^\s*\[[^\]]+\]:\s*)(?:<([^>]+)>|((?:[^\s()\\]|\\.|\([^()]*\))+)(?=\s*(?:[)"'(]|$)))|(?:href|src)=["']([^"']+)["']|`([^`\n]+)`/gi;
/** Files a skill asks the agent to open or run. Other names in a command are usually the user's input or an output. */
const document = (path) => bundled.test(path.replace(/^\.\//, '')) || markdown.test(path) || script.test(path);
// Accept Markdown destinations, reference definitions, HTML, inline paths and plain resource paths.
function paths(line, example, fenced) {
    const found = new Set();
    const loose = (text, command) => {
        if (command && /\b(?:import|require|from)\b/.test(text))
            return;
        for (const match of text.matchAll(/(?:^|[\s"'`(=])((?:\.{1,2}\/)*(?:scripts|references|assets)\/[^\s"'`<>()\[\]|]+|\.{1,2}\/[^\s"'`<>()\[\]|]+\.\w+)/g)) {
            const path = match[1].replace(/[.,:;!?*]+$/, '');
            const inside = bundled.test(path.replace(/^\.\//, ''));
            // In a command, ./name is often the user's file. It is part of the skill when it is run.
            const run = !command || inside || /(?:^|[;&|(]|\b(?:sh|bash|zsh|node|bun|deno|tsx|python3?|ruby|perl|source|(?<!-)run))\s*["']?$/.test(text.slice(0, match.index + match[0].length - match[1].length));
            if (run && document(path) && (command || /\.\w+$/.test(path)) && (!example || bundled.test(path.replace(/^\.\//, ''))))
                found.add(path);
        }
    };
    // A fenced block holds commands and sample code, where ](…) is not a link.
    if (fenced)
        loose(line, true);
    else
        loose(line.replace(link, (full, angle, target, html, code, offset) => {
            if (code) {
                // A command: the script name ends at its extension and the rest are arguments.
                if (/\s--?\w|^\S+\.\w+\s|^(?:\w[\w-]*\s+)+\S+\.\w+(?:\s|$)/.test(code)) {
                    loose(code, true);
                    return ' ';
                }
                const explicit = /^(?:\.{1,2}\/|assets\/|scripts\/|references\/)/.test(code);
                const instruction = /\b(?:see|read|open|run|consult|load|include|use|from)\s+$/i.test(line.slice(0, offset));
                if (!(explicit || (instruction && /^[\w./-]+\.[a-z]\w*$/i.test(code) && document(code))))
                    return full;
                if (example && !bundled.test(code.replace(/^\.\//, '')))
                    return ' ';
            }
            found.add(angle ?? target ?? html ?? code);
            return ' ';
        }), false);
    return found;
}
function resolveLocal(from, raw) {
    const path = raw.split(/[?#]/, 1)[0].replace(/\\([ ()])/g, '$1');
    if (!path || /^(?:[a-z][\w+.-]*:|\/)/i.test(path))
        return undefined;
    let decoded = path;
    try {
        decoded = decodeURIComponent(path);
    }
    catch { /* Check the literal filename. */ }
    const parts = from.split('/').slice(0, -1);
    for (const part of decoded.replace(/\\/g, '/').split('/')) {
        if (!part || part === '.')
            continue;
        if (part === '..') {
            if (!parts.length)
                return '';
            parts.pop();
        }
        else
            parts.push(part);
    }
    return parts.join('/') || '.';
}
/** True when a document names this path, not just part of a longer word. */
export function mentions(text, path) {
    for (let at = text.indexOf(path); at >= 0; at = text.indexOf(path, at + 1)) {
        if (!/[\w-]/.test(text[at - 1] ?? '') && !/[\w-]/.test(text[at + path.length] ?? ''))
            return true;
    }
    return false;
}
/** Adds files in a folder that the documents name, and files that a script in use imports or opens. */
function reachable(names, files, seen, folders) {
    const literal = (text) => text.replace(/[^\w-]/g, '\\$&');
    const parents = (path) => [...path.matchAll(/\//g)].map(slash => path.slice(0, slash.index));
    const used = new Set(names.filter(path => seen.has(path) || parents(path).some(folder => folders.has(folder))));
    const beside = (path) => path.slice(0, path.lastIndexOf('/') + 1);
    for (const from of used) {
        const init = beside(from) + '__init__.py';
        if (names.includes(init))
            used.add(init);
        if (markdown.test(from))
            continue;
        const text = files[from];
        for (const path of names) {
            if (used.has(path))
                continue;
            const name = path.split('/').at(-1);
            const module = literal(/^(?:__init__\.py|index\.\w+)$/.test(name) ? path.split('/').at(-2) : name.replace(/\.\w+$/, ''));
            if (mentions(text, name) || parents(path).slice(1).some(folder => new RegExp(`["'/]${literal(folder.split('/').at(-1))}["'/]`).test(text)) ||
                (script.test(path) && new RegExp(`\\b(?:import|from|require|source)\\b[^\\n]*(?<![\\w-])${module}(?![\\w-])`).test(text)))
                used.add(path);
        }
    }
    return used;
}
export function checkResources(content, filePath, files, hosts, target, unchecked = []) {
    const issues = [];
    const prefix = filePath.replace(/[^/\\]+$/, '');
    const names = Object.keys(files).sort();
    const directories = new Set(['.']);
    for (const path of names) {
        for (const slash of path.matchAll(/\//g))
            directories.add(path.slice(0, slash.index));
    }
    // Breadth first means a direct link wins even when a reference also links the same file.
    const seen = new Set(['SKILL.md']);
    const queue = ['SKILL.md'];
    const named = new Set();
    for (const from of queue) {
        const text = from === 'SKILL.md' ? content : files[from];
        const front = from === 'SKILL.md' ? /^\uFEFF?---[ \t]*\r?\n[\s\S]*?\n---[ \t]*(?=\r?\n|$)/.exec(text)?.[0].split(/\r\n?|\n/).length ?? 0 : 0;
        let example = false, fence = '';
        for (const [i, line] of text.split(/\r\n?|\n/).entries()) {
            const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
            if (marker)
                fence = fence ? (marker.startsWith(fence) ? '' : fence) : marker;
            if (!fence && /^#+\s/.test(line))
                example = /^#+\s+example prompts?\b/i.test(line);
            // Frontmatter values are data, apart from a license file.
            const license = i < front ? line.match(/^license:\s+.*?\b(LICENSE(?:\.\w+)?|[\w/-]+\.(?:md|txt))\b/) : undefined;
            for (const raw of i < front ? (license ? [license[1]] : []) : paths(line, example, !!fence)) {
                // [Source](URL) is a template for the agent to fill in.
                if (raw === 'SKILL.md' || /^[A-Z_]+$/.test(raw))
                    continue;
                let path = resolveLocal(from, raw);
                if (path === undefined)
                    continue;
                if (path && bundled.test(raw) && !Object.hasOwn(files, path))
                    path = resolveLocal('SKILL.md', raw);
                if (!path) {
                    issues.push(issue('skill-md-reference-escape', i + 1, 'Keep relative links inside the skill folder.', prefix + from));
                    continue;
                }
                const code = line.indexOf('`' + raw + '`');
                if (code >= 0 && !Object.hasOwn(files, path) && !raw.includes('/')) {
                    // A bare name can sit in another folder of the skill. Otherwise it is usually a file in the user's project.
                    const same = names.filter(name => name.endsWith('/' + raw));
                    if (same.length)
                        path = same.find(name => !seen.has(name)) ?? same[0];
                    else if (!/\b(?:see|consult)\s+$/i.test(line.slice(0, code)))
                        continue;
                }
                if (directories.has(path))
                    named.add(path);
                if (seen.has(path) || directories.has(path))
                    continue;
                if (!Object.hasOwn(files, path)) {
                    issues.push(issue('skill-md-reference', i + 1, `Missing ${path}. Check spelling and case or bundle the file.`, prefix + from));
                    continue;
                }
                seen.add(path);
                if (from !== 'SKILL.md')
                    issues.push(issue('skill-md-reference-depth', i + 1, `Link ${path} directly from SKILL.md.`, prefix + from));
                if (markdown.test(path))
                    queue.push(path);
            }
        }
        // Some skills name a document in a sentence without a link: "to fill a form, read FORMS.md".
        for (const path of names) {
            if (!markdown.test(path) || seen.has(path) || !(mentions(text, path) || (bundled.test(path) && mentions(text, path.split('/').at(-1)))))
                continue;
            seen.add(path);
            queue.push(path);
        }
    }
    const used = reachable(names.filter(path => bundled.test(path)), files, seen, named);
    for (const path of names) {
        if (bundled.test(path) && !used.has(path))
            issues.push(issue('skill-md-orphan', 1, 'Link this resource from SKILL.md or remove it.', prefix + path));
        // Outside scripts/, only files that the instructions mention are part of the skill.
        if (isScript(path, files[path]) && (path.startsWith('scripts/') || seen.has(path) || queue.some(from => mentions(from === 'SKILL.md' ? content : files[from], path))))
            issues.push(...scanRisks(files[path], hosts, target, prefix + path));
    }
    for (const path of unchecked)
        issues.push(issue('skill-md-unchecked', 1, 'This file is a link or is not UTF-8 text, so its contents were not checked. Bundle a plain copy.', prefix + path));
    return issues;
}
