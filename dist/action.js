import { appendFileSync, writeFileSync } from 'node:fs';
import { run } from './cli.js';
const format = process.env.INPUT_FORMAT || 'text';
const target = process.env.INPUT_TARGET || 'spec';
const gate = process.env['INPUT_FAIL-ON'] || 'error';
const path = process.env.INPUT_PATH || '.';
try {
    run(['lint', '--target=' + target, '--format=' + format, '--fail-on=' + gate, '--', path], report => {
        if (format === 'sarif') {
            writeFileSync('skill-audit.sarif', report + '\n', { flag: 'wx' });
            if (process.env.GITHUB_OUTPUT)
                appendFileSync(process.env.GITHUB_OUTPUT, 'sarif-file=skill-audit.sarif\n');
            console.log('Saved skill-audit.sarif');
        }
        else {
            // Filenames and frontmatter are untrusted input, including workflow command syntax.
            console.log(report.replace(/^(?=\s*::)/gm, '> ').replaceAll('##[', '## ['));
        }
    });
}
catch (error) {
    console.error('Skill audit failed: ' + error.message.replace(/[\r\n]/g, ' ').replaceAll('##[', '## ['));
    process.exitCode = 2;
}
