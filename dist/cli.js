import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import { formatAuditResult, printAuditSummary } from './audit.js';
import { auditPath } from './files.js';
import { toSarif } from './sarif.js';
import { TARGETS } from './types.js';
const version = 'skill-audit v' + createRequire(import.meta.url)('../package.json').version;
const usage = `${version}

Usage: skill-audit <audit|lint> [path] [options]
  --target spec|claude|cursor|codex   Portability profile (default: spec)
  --format text|json|sarif            Output format (default: text)
  --fail-on error|warn                Exit 1 at this severity or above
  --fix                               Apply safe fixes before reporting
  --max-tokens N                      Explicit full-file token limit
  --min-score N                       Minimum score (0–100, default: 70)
  --all-markdown                      Include other Markdown as skills
  --json                              Alias for --format json
  --fail-on-error                     Gate on validity, including score and budget

Without a gate, findings are advisory. Exit 2 means invalid input or a read/write error.`;
function numberOption(value, flag, min, max = Number.MAX_SAFE_INTEGER) {
    if (value === undefined)
        return undefined;
    if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max)
        throw new Error('Invalid value for ' + flag);
    return Number(value);
}
export function run(argv, output = console.log) {
    const { values, positionals } = parseArgs({
        args: argv, allowPositionals: true,
        options: {
            target: { type: 'string' }, format: { type: 'string' }, 'fail-on': { type: 'string' },
            'max-tokens': { type: 'string' }, 'min-score': { type: 'string' },
            fix: { type: 'boolean' }, json: { type: 'boolean' },
            'fail-on-error': { type: 'boolean' }, 'all-markdown': { type: 'boolean' },
            help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
        },
    });
    const [command, path = '.'] = positionals;
    if (values.version || command === 'version')
        return output(version);
    if (!argv.length || values.help || command === 'help')
        return output(usage);
    if (!['audit', 'lint'].includes(command) || positionals.length > 2)
        throw new Error('Expected audit or lint and one path. See --help.');
    const format = values.format ?? (values.json ? 'json' : 'text');
    const gate = values['fail-on'];
    const target = values.target ?? 'spec';
    if (!TARGETS.includes(target))
        throw new Error('Expected --target spec|claude|cursor|codex');
    if (!['text', 'json', 'sarif'].includes(format) || (values.json && format !== 'json'))
        throw new Error('Expected one --format text|json|sarif');
    if (gate !== undefined && (!['error', 'warn'].includes(gate) || values['fail-on-error']))
        throw new Error('Expected one --fail-on error|warn');
    const options = {
        target: target,
        maxTokens: numberOption(values['max-tokens'], '--max-tokens', 1),
        minScore: numberOption(values['min-score'], '--min-score', 0, 100),
    };
    const results = auditPath(path, options, !!values['all-markdown'], !!values.fix);
    if (format === 'sarif')
        output(JSON.stringify(toSarif(results), null, 2));
    else if (format === 'json')
        output(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
    else
        output(results.map(r => formatAuditResult(r)).join('\n') + printAuditSummary(results));
    if (results.some(r => {
        if (values['fail-on-error'])
            return !r.valid;
        if (!gate)
            return false;
        if (options.minScore !== undefined && r.score < options.minScore)
            return true;
        return r.issues.some(i => i.severity === 'error' || (gate === 'warn' && i.severity === 'warning') || i.rule === 'skill-md-token-count');
    }))
        process.exitCode = 1;
}
