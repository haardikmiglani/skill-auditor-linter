#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { auditSkillFiles, formatAuditResult, printAuditSummary, } from './audit.js';
const VERSION = '1.0.0';
function readSkillFile(filePath) {
    const content = readFileSync(filePath, 'utf-8');
    return { path: filePath, content };
}
function collectSkillFiles(dir, allMarkdown) {
    const files = [];
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory() && !['.git', 'node_modules', 'dist', 'build', '.venv', 'coverage'].includes(entry.name)) {
            files.push(...collectSkillFiles(fullPath, allMarkdown));
        }
        else if (entry.isFile() && (entry.name === 'SKILL.md' || (allMarkdown && entry.name.endsWith('.md')))) {
            files.push(readSkillFile(fullPath));
        }
    }
    return files.sort((a, b) => a.path.localeCompare(b.path));
}
function printUsage() {
    console.log(`
skill-audit v${VERSION}

Usage:
  skill-audit audit [path] [options]   Audit SKILL.md file(s)
  skill-audit lint [path]              Lint SKILL.md file(s)
  skill-audit version                  Show version
  skill-audit help                     Show this help

Options:
  --max-tokens <n>   Maximum allowed tokens (default: 4000)
  --min-score <n>    Minimum passing score (default: 70)
  --all-markdown     Include other .md files in directory scans
  --json             One JSON object for one file, an array for multiple files
  --fail-on-error    Exit with code 1 on any audit failure

Examples:
  skill-audit audit ./skills/my-skill/SKILL.md
  skill-audit audit ./skills --max-tokens 3000 --min-score 80
  skill-audit lint ./skills --json
`);
}
function main() {
    const argv = process.argv.slice(2);
    if (!argv.length || ['help', '-h', '--help'].some(arg => argv.includes(arg)))
        return printUsage();
    if (['version', '-v', '--version'].includes(argv[0]))
        return console.log('skill-audit v' + VERSION);
    const options = {};
    let command = '';
    let path;
    let allMarkdown = false;
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--max-tokens' || arg === '--min-score') {
            const raw = argv[++i] ?? '';
            const value = Number(raw);
            const budget = arg === '--max-tokens';
            if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || (budget ? value < 1 : value > 100)) {
                throw new Error(arg + ' expects ' + (budget ? 'a positive integer' : 'an integer from 0 to 100'));
            }
            options[budget ? 'maxTokens' : 'minScore'] = value;
        }
        else if (arg === '--json')
            options.outputFormat = 'json';
        else if (arg === '--all-markdown')
            allMarkdown = true;
        else if (arg === '--fail-on-error')
            options.failOnError = true;
        else if (!command && ['lint', 'audit'].includes(arg))
            command = arg;
        else if (arg.startsWith('-') || path !== undefined)
            throw new Error('Unexpected argument ' + arg);
        else
            path = arg;
    }
    if (!command)
        throw new Error('Specify audit or lint. See skill-audit --help.');
    path ??= '.';
    const files = statSync(path).isFile() ? [readSkillFile(path)] : collectSkillFiles(path, allMarkdown);
    if (!files.length)
        throw new Error('No SKILL.md found in ' + path + '. Pass a file or use --all-markdown.');
    const results = auditSkillFiles(files, options);
    if (options.outputFormat === 'json') {
        console.log(JSON.stringify(results.length === 1 ? results[0] : results, null, 2));
    }
    else {
        for (const result of results)
            console.log(formatAuditResult(result));
        console.log(printAuditSummary(results));
    }
    if (options.failOnError && results.some(result => !result.valid))
        process.exitCode = 1;
}
try {
    main();
}
catch (err) {
    console.error('Error: ' + err.message);
    process.exitCode = 2;
}
//# sourceMappingURL=index.js.map