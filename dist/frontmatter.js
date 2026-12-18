const RISK_LEVELS = new Set(['read-only', 'file-write', 'shell-exec', 'external-api']);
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
            return inner.replace(/\\(["\\nrt])/g, (_, escaped) => {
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
export function parseFrontmatter(content) {
    const normalized = content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const lines = normalized.split('\n');
    const hasOpeningDelimiter = lines[0]?.trim() === '---';
    if (!hasOpeningDelimiter) {
        return { hasBlock: false, hasOpeningDelimiter: false, fields: {}, body: normalized };
    }
    const closingIndex = lines.findIndex((line, index) => index > 0 && line.trimEnd() === '---');
    if (closingIndex < 0) {
        return { hasBlock: false, hasOpeningDelimiter: true, fields: {}, body: '' };
    }
    const fields = {};
    const problems = [];
    const seen = new Set();
    // Read only top-level scalar metadata. Leave nested maps and lists alone.
    for (let i = 1; i < closingIndex; i++) {
        const line = lines[i];
        const match = line.match(/^([A-Za-z_][\w-]*):(?:[ \t]+(.*))?$/);
        if (!match) {
            if (/^[\w-]+(?:$|[:\s])/.test(line) && !line.startsWith('- ')) {
                problems.push({ line: i + 1, message: 'Expected a top-level key followed by a colon and space.' });
            }
            continue;
        }
        const key = match[1];
        if (seen.has(key)) {
            problems.push({ line: i + 1, message: 'Duplicate "' + key + '". Keep one value so agents agree.' });
        }
        seen.add(key);
        const raw = stripYamlComment(match[2] ?? '').trim();
        if (/^[>|][-+]?$/.test(raw)) {
            const block = [];
            while (i + 1 < closingIndex && /^(?:\s|$)/.test(lines[i + 1]))
                block.push(lines[++i].trim());
            fields[key] = block.join(raw[0] === '>' ? ' ' : '\n').trim();
        }
        else {
            if (['name', 'slug', 'description', 'risk_level'].includes(key) &&
                (/^["']/.test(raw) ? raw.length === 1 || raw.at(-1) !== raw[0] : /^[[{]|:\s/.test(raw))) {
                problems.push({ line: i + 1, message: 'Use one quoted string for "' + key + '" and close both quotes.' });
            }
            fields[key] = parseScalar(raw);
        }
    }
    return {
        hasBlock: true,
        hasOpeningDelimiter: true,
        fields, problems,
        body: lines.slice(closingIndex + 1).join('\n'),
    };
}
export function isValidRiskLevel(value) {
    return Boolean(value && RISK_LEVELS.has(value));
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
//# sourceMappingURL=frontmatter.js.map