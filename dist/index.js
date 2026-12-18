#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { auditSkillFiles, formatAuditResult, printAuditSummary, } from './audit.js';
const VERSION = '1.0.0';
function readSkillFile(filePath) {
    const content = readFileSync(filePath, 'utf-8');
    return { path: filePath, content };
}
function collectSkillFiles(dir) {
    const files = [];
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        const fullPath = join(dir, entry.name);
        if (entry.isDirectory()) {
            files.push(...collectSkillFiles(fullPath));
        }
        else if (entry.name === 'SKILL.md' || entry.name.endsWith('.md')) {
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
  --json             Output results as JSON
  --fail-on-error    Exit with code 1 on any audit failure

Examples:
  skill-audit audit ./skills/my-skill/SKILL.md
  skill-audit audit ./skills --max-tokens 3000 --min-score 80
  skill-audit lint ./skills --json
`);
}
function parseArgs(argv) {
    const options = {};
    let command = '';
    let path = '.';
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === '--max-tokens') {
            options.maxTokens = Number(argv[++i]);
        }
        else if (arg === '--min-score') {
            options.minScore = Number(argv[++i]);
        }
        else if (arg === '--json') {
            options.outputFormat = 'json';
        }
        else if (arg === '--fail-on-error') {
            options.failOnError = true;
        }
        else if (arg === 'audit' || arg === 'lint') {
            command = arg;
        }
        else if (!arg.startsWith('--')) {
            path = arg;
        }
    }
    return { command, path, options };
}
async function main() {
    const argv = process.argv.slice(2);
    if (argv.length === 0 || argv.includes('help') || argv.includes('-h')) {
        printUsage();
        process.exit(0);
    }
    if (argv.includes('version') || argv.includes('-v')) {
        console.log(`skill-audit v${VERSION}`);
        process.exit(0);
    }
    const { command, path, options } = parseArgs(argv);
    if (!command) {
        console.error('Error: No command specified. Use "audit" or "lint".');
        printUsage();
        process.exit(1);
    }
    let results;
    try {
        const stat = statSync(path);
        if (stat.isFile()) {
            results = [readSkillFile(path)];
        }
        else {
            results = collectSkillFiles(path);
        }
    }
    catch (err) {
        console.error(`Error: Cannot read path "${path}": ${err.message}`);
        process.exit(1);
    }
    if (results.length === 0) {
        console.error(`Error: No SKILL.md or .md files found in "${path}".`);
        process.exit(1);
    }
    const auditResults = auditSkillFiles(results, options);
    let hadFailure = false;
    for (const result of auditResults) {
        console.log(formatAuditResult(result, options.outputFormat ?? 'text'));
        if (!result.valid)
            hadFailure = true;
    }
    if (options.outputFormat !== 'json') {
        console.log(printAuditSummary(auditResults));
    }
    if (hadFailure && options.failOnError) {
        process.exit(1);
    }
}
main().catch((err) => {
    console.error(`Fatal: ${err.message}`);
    process.exit(1);
});
//# sourceMappingURL=index.js.map