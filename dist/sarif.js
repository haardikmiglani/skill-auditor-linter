import { RULES } from './rules.js';
const repository = 'https://github.com/haardikmiglani/skill-auditor-linter';
const level = { error: 'error', warning: 'warning', info: 'note' };
function uri(file) {
    const path = file.replace(/\\/g, '/').replace(/^\.\//, '');
    const encoded = path.split('/').map(encodeURIComponent).join('/');
    if (path.startsWith('/'))
        return 'file://' + encoded;
    if (/^[A-Za-z]:\//.test(path))
        return 'file:///' + encoded.replace('%3A', ':');
    return encoded;
}
export function toSarif(reports) {
    const ids = [...new Set(reports.flatMap(report => report.issues.map(item => item.rule)))].sort();
    const rules = ids.map(id => ({
        id, shortDescription: { text: RULES[id][1] },
        defaultConfiguration: { level: level[RULES[id][0]] },
        helpUri: repository + '/blob/main/docs/RULES.md#' + id,
    }));
    const results = reports.flatMap(report => report.issues.map(item => ({
        ruleId: item.rule,
        ruleIndex: ids.indexOf(item.rule),
        level: level[item.severity],
        message: { text: item.message },
        locations: [{ physicalLocation: {
                    artifactLocation: { uri: uri(item.filePath ?? report.filePath) },
                    region: { startLine: item.line ?? 1 },
                } }],
    })));
    return {
        $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
        version: '2.1.0',
        runs: [{ tool: { driver: { name: 'skill-auditor-linter', informationUri: repository, rules } }, results }],
    };
}
