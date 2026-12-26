/** From harmless to most far-reaching. */
export const RISK_LEVELS = ['read-only', 'file-write', 'shell-exec', 'external-api'];
function stripYamlComment(value) {
    let quote = null;
    for (let i = 0; i < value.length; i++) {
        const char = value[i];
        if (quote === '"' && char === '\\') {
            i++;
            continue;
        }
        if ((char === '"' || char === "'") && (!quote || quote === char)) {
            quote = quote ? null : char;
        }
        else if (char === '#' && !quote && (i === 0 || /\s/.test(value[i - 1]))) {
            return value.slice(0, i).trimEnd();
        }
    }
    return value.trimEnd();
}
function parseScalar(value) {
    const cleaned = stripYamlComment(value).trim();
    if (cleaned.length >= 2 && cleaned[0] === cleaned.at(-1) && ['"', "'"].includes(cleaned[0])) {
        const inner = cleaned.slice(1, -1);
        if (cleaned[0] === '"') {
            return inner.replace(/\\(u[\da-fA-F]{4}|["\\nrt])/g, (_, escaped) => {
                if (escaped.startsWith('u'))
                    return String.fromCharCode(parseInt(escaped.slice(1), 16));
                if (escaped === 'n')
                    return '\n';
                if (escaped === 'r')
                    return '\r';
                if (escaped === 't')
                    return '\t';
                return escaped;
            });
        }
        return inner.replace(/''/g, "'");
    }
    return /^(?:null|~)$/i.test(cleaned) ? '' : cleaned;
}
// Only string scalars and a flat string map are needed. Never expand YAML tags or aliases.
function isString(value) {
    if (!value || /^(?:[!&*[{]|-\s|null$|~$|true$|false$|[-+]?\d+(?:\.\d+)?$)/i.test(value))
        return false;
    if (/^["']/.test(value))
        return value.length > 1 && value.at(-1) === value[0];
    return !/:\s/.test(value);
}
const splitPair = (pair) => pair.trim().match(/^("[^"]+"|'[^']+'|[^:]+):\s+(.+)$/);
function validPair(pair) {
    const parts = splitPair(pair);
    return parts && isString(parts[1].trim()) && isString(parts[2].trim());
}
/** The pairs of a one-line map such as { a: "b", c: "d" }, or nothing when a quote or bracket is not closed. */
function flowPairs(raw) {
    if (!raw.startsWith('{') || !raw.endsWith('}'))
        return;
    const pairs = raw.slice(1, -1).trim();
    const found = [];
    if (!pairs)
        return found;
    let quote = '', start = 0;
    for (let i = 0; i < pairs.length; i++) {
        const ch = pairs[i];
        if (quote === '"' && ch === '\\')
            i++;
        else if (quote === ch)
            quote = '';
        else if (!quote && (ch === '"' || ch === "'"))
            quote = ch;
        else if (!quote && ch === ',') {
            found.push(pairs.slice(start, i));
            start = i + 1;
        }
    }
    if (quote)
        return;
    return [...found, pairs.slice(start)];
}
export function parseFrontmatter(content) {
    const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const lines = normalized.split('\n');
    const hasOpeningDelimiter = lines[0]?.trim() === '---';
    const fields = Object.create(null);
    const fieldLines = Object.create(null);
    const metadata = Object.create(null);
    const empty = { fields, metadata, lines: fieldLines, bodyLine: 1, toolList: false, hasBlock: false, hasOpeningDelimiter };
    if (!hasOpeningDelimiter) {
        return { ...empty, body: normalized };
    }
    const closingIndex = lines.findIndex((line, index) => index > 0 && line.trimEnd() === '---');
    if (closingIndex < 0) {
        return { ...empty, body: '' };
    }
    let toolList = false, open = false;
    let invalidMetadataLine;
    const problems = [];
    for (let i = 1; i < closingIndex; i++) {
        const line = lines[i];
        const match = line.match(/^(["']?)([\w.-]+)\1:(?:[ \t]+(.*))?$/);
        if (!match) {
            // YAML allows a list at the same indent as its key.
            if (/^[^\s#]/.test(line) && !(open && /^-(?:\s|$)/.test(line))) {
                problems.push({ line: i + 1, message: 'Expected a top-level key followed by a colon and space.' });
            }
            continue;
        }
        const key = match[2];
        if (key in fieldLines) {
            problems.push({ line: i + 1, message: 'Duplicate "' + key + '". Keep one value so agents agree.' });
        }
        fieldLines[key] = i + 1;
        const raw = stripYamlComment(match[3] ?? '').trim();
        open = !raw;
        if (key === 'metadata' || (key === 'allowed-tools' && !raw)) {
            const entries = [];
            let indent = -1;
            while (!raw && i + 1 < closingIndex && /^(?:\s|#|$|-\s)/.test(lines[i + 1])) {
                const child = stripYamlComment(lines[++i]);
                if (!child.trim())
                    continue;
                if (indent < 0)
                    indent = child.search(/\S/);
                if (key === 'metadata' && (child.search(/\S/) !== indent || !validPair(child)))
                    invalidMetadataLine ??= i + 1;
                entries.push(child.trim().replace(/^-\s+/, ''));
            }
            if (key === 'metadata') {
                const pairs = entries.length ? entries : flowPairs(raw);
                if (!entries.length && !pairs?.every(validPair))
                    invalidMetadataLine ??= fieldLines[key];
                for (const pair of pairs ?? []) {
                    const parts = splitPair(pair);
                    if (parts)
                        metadata[parseScalar(parts[1].trim()).replaceAll('-', '_')] = parseScalar(parts[2]);
                }
            }
            if (key === 'allowed-tools')
                toolList = true;
            fields[key] = raw || entries.join(' ');
            continue;
        }
        if (/^[>|][-+]?$/.test(raw)) {
            const block = [];
            while (i + 1 < closingIndex && /^(?:\s|$)/.test(lines[i + 1]))
                block.push(lines[++i].trim());
            fields[key] = block.join(raw[0] === '>' ? ' ' : '\n').trim();
        }
        else {
            if (key === 'allowed-tools' && raw.startsWith('['))
                toolList = true;
            if ((['name', 'slug', 'description', 'license', 'compatibility', 'risk_level'].includes(key) ||
                (key === 'allowed-tools' && !toolList)) && raw && !isString(raw)) {
                problems.push({ line: i + 1, message: 'Use one quoted string for "' + key + '" and close both quotes.' });
            }
            fields[key] = parseScalar(raw);
        }
    }
    return {
        hasBlock: true,
        hasOpeningDelimiter: true,
        fields, metadata, problems,
        lines: fieldLines, bodyLine: closingIndex + 2, toolList, invalidMetadataLine,
        body: lines.slice(closingIndex + 1).join('\n'),
    };
}
export function isValidRiskLevel(value) {
    return RISK_LEVELS.includes(value);
}
/** The more far-reaching of the given levels. */
export function highestRisk(levels) {
    return [...RISK_LEVELS].reverse().find(level => levels.includes(level));
}
/** What the skill says about itself, at the top level or under `metadata`. When the two differ, the higher one counts. */
export function declaredRisk({ fields, metadata }) {
    return highestRisk([fields.risk_level, metadata.risk_level].filter(isValidRiskLevel));
}
/** A risk that the skill declares in a word of its own, such as "high". It is shown to people, so it is short and printable. */
export function unknownRisk({ fields, metadata }) {
    return [fields.risk_level, metadata.risk_level].filter(value => !isValidRiskLevel(value))
        .map(value => (value ?? '').replace(/\p{C}/gu, '').trim().slice(0, 40)).find(Boolean);
}
export function findMarkdownSection(content, sectionName) {
    const lines = content.replace(/\r\n?/g, '\n').split('\n');
    const headingPattern = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/;
    const sectionPattern = new RegExp('^' + sectionName + '(?:\\b|$)', 'i');
    let fence = null;
    for (let i = 0; i < lines.length; i++) {
        const fenceMatch = lines[i].match(/^\s*(```+|~~~+)/);
        if (fenceMatch) {
            const marker = fenceMatch[1][0];
            fence = fence === marker ? null : fence ?? marker;
            continue;
        }
        if (fence)
            continue;
        const match = lines[i].match(headingPattern);
        if (!match)
            continue;
        const heading = match[2].trim();
        if (!sectionPattern.test(heading))
            continue;
        const level = match[1].length;
        const contentLines = [];
        let sectionFence = null;
        for (let j = i + 1; j < lines.length; j++) {
            const fenceLine = lines[j].match(/^\s*(```+|~~~+)/);
            if (fenceLine) {
                const marker = fenceLine[1][0];
                sectionFence = sectionFence === marker ? null : sectionFence ?? marker;
                contentLines.push(lines[j]);
                continue;
            }
            if (sectionFence) {
                contentLines.push(lines[j]);
                continue;
            }
            const nextHeading = lines[j].match(headingPattern);
            if (nextHeading && nextHeading[1].length <= level)
                break;
            contentLines.push(lines[j]);
        }
        return { found: true, hasContent: contentLines.join('\n').trim().length > 0 };
    }
    return { found: false, hasContent: false };
}
