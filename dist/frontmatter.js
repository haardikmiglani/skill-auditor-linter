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
    const closingIndex = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
    if (closingIndex < 0) {
        return { hasBlock: false, hasOpeningDelimiter: true, fields: {}, body: '' };
    }
    const fields = {};
    for (const line of lines.slice(1, closingIndex)) {
        // Only parse simple top-level scalar values. Indented/nested YAML is ignored.
        const match = line.match(/^([A-Za-z_][\w-]*):(?:\s*(.*))?$/);
        if (!match)
            continue;
        fields[match[1]] = parseScalar(match[2] ?? '');
    }
    return {
        hasBlock: true,
        hasOpeningDelimiter: true,
        fields,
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