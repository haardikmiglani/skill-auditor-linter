import { issue } from './rules.js';
import { scanRisks } from './risk-detector.js';
const bundled = /^(?:scripts|references|assets)\//;
const markdown = /\.(?:md|mdx|markdown)$/i;
const script = /\.(?:sh|bash|zsh|fish|ps1|bat|cmd|py|[cm]?[jt]s|rb|pl|php|lua)$/i;
/** True for anything in scripts/, a known script extension, or a file that starts with a shebang. */
export function isScript(path, content = '') {
    return path.startsWith('scripts/') || script.test(path) || content.startsWith('#!');
}
// Accept Markdown destinations, reference definitions, HTML, inline paths and plain resource paths.
function paths(line, example) {
    const found = new Set();
    const prose = line.replace(/(?:\]\(\s*|^\s*\[[^\]]+\]:\s*)(?:<([^>]+)>|((?:[^\s()\\]|\\.|\([^()]*\))+))|(?:href|src)=["']([^"']+)["']|`([^`\n]+)`/gi, (full, angle, link, html, code, offset) => {
        if (code) {
            if (/\s--?\w/.test(code))
                return full;
            const explicit = /^(?:\.{1,2}\/|assets\/|scripts\/|references\/)/.test(code);
            const instruction = /\b(?:see|read|open|run|consult|load|include|use|from)\s+$/i.test(line.slice(0, offset));
            if (!(explicit || (instruction && /^[\w./-]+\.[a-z]\w*$/i.test(code))))
                return full;
            if (example && !bundled.test(code.replace(/^\.\//, '')))
                return ' ';
        }
        found.add(angle ?? link ?? html ?? code);
        return ' ';
    });
    for (const match of prose.matchAll(/(?:^|[\s"'`(=])((?:\.{1,2}\/)*(?:scripts|references|assets)\/[^\s"'`<>()\[\]|]+|\.{1,2}\/[^\s"'`<>()\[\]|]+\.\w+)/g)) {
        if (!example || bundled.test(match[1].replace(/^\.\//, '')))
            found.add(match[1].replace(/[.,:;!?]+$/, ''));
    }
    const license = line.match(/^license:\s+.*?\b(LICENSE(?:\.\w+)?|[\w/-]+\.(?:md|txt))\b/);
    if (license)
        found.add(license[1]);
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
    for (const from of queue) {
        const text = from === 'SKILL.md' ? content : files[from];
        let example = false;
        for (const [i, line] of text.split(/\r\n?|\n/).entries()) {
            if (/^#+\s/.test(line))
                example = /^#+\s+example prompts?\b/i.test(line);
            for (const raw of paths(line, example)) {
                let path = resolveLocal(from, raw);
                if (path === undefined)
                    continue;
                if (path && bundled.test(raw) && !Object.hasOwn(files, path))
                    path = resolveLocal('SKILL.md', raw);
                if (!path) {
                    issues.push(issue('skill-md-reference-escape', i + 1, 'Keep relative links inside the skill folder.', prefix + from));
                    continue;
                }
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
    }
    for (const path of names) {
        if (bundled.test(path) && !seen.has(path))
            issues.push(issue('skill-md-orphan', 1, 'Link this resource from SKILL.md or remove it.', prefix + path));
        // Outside scripts/, only files that the instructions mention are part of the skill.
        if (isScript(path, files[path]) && (path.startsWith('scripts/') || seen.has(path) || queue.some(from => mentions(from === 'SKILL.md' ? content : files[from], path))))
            issues.push(...scanRisks(files[path], hosts, target, prefix + path));
    }
    for (const path of unchecked)
        issues.push(issue('skill-md-unchecked', 1, 'This file is a link or is not UTF-8 text, so its contents were not checked. Bundle a plain copy.', prefix + path));
    return issues;
}
