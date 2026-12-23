import { closeSync, existsSync, lstatSync, openSync, readFileSync, readSync, readdirSync, realpathSync, renameSync, unlinkSync, writeFileSync, } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path';
import { auditSkill } from './audit.js';
import { fixSkill } from './lint.js';
import { isScript } from './resources.js';
import { validateRules } from './rules.js';
const ignored = new Set(['.git', 'node_modules', 'dist', 'build', '.venv', 'coverage']);
function readConfig(dir) {
    const name = '.skilllintrc.json';
    const file = existsSync(join(dir, name)) ? join(dir, name) : name;
    if (!existsSync(file))
        return {};
    if (!lstatSync(file).isFile())
        throw new Error('Expected a regular file for ' + file);
    let config;
    try {
        config = JSON.parse(readFileSync(file, 'utf8'));
    }
    catch {
        throw new Error('Cannot read JSON in ' + file);
    }
    if (!config || typeof config !== 'object' || Array.isArray(config) || Object.keys(config).some(k => k !== 'rules')) {
        throw new Error('Expected only a rules object in ' + file);
    }
    const rules = config.rules === undefined ? {} : config.rules;
    validateRules(rules);
    return rules;
}
function* walk(dir, bundle = false, scripts = false, onLink) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isFile())
            yield path;
        else if (entry.isSymbolicLink())
            onLink?.(path);
        else if (entry.isDirectory() && !ignored.has(entry.name)) {
            const inScripts = scripts || (bundle && entry.name === 'scripts');
            if (bundle && !inScripts && existsSync(join(path, 'SKILL.md')))
                continue;
            yield* walk(path, bundle, inScripts, onLink);
        }
    }
}
function readText(path) {
    const data = readFileSync(path);
    try {
        return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(data);
    }
    catch {
        throw new Error('Expected UTF-8 text in ' + path);
    }
}
function resources(dir) {
    const files = Object.create(null);
    const unchecked = [];
    for (const path of walk(dir, true, false, link => unchecked.push(link))) {
        const key = relative(dir, path).split(sep).join('/');
        if (key === 'SKILL.md')
            continue;
        // Inventory assets by name. No path taken from Markdown is ever opened.
        files[key] = '';
        if (/\.(?:md|mdx|markdown)$/i.test(key))
            files[key] = readText(path);
        else if (isScript(key) || startsWithShebang(path)) {
            // A binary beside the scripts must not stop the rest of the audit.
            try {
                files[key] = readText(path);
            }
            catch {
                unchecked.push(path);
            }
        }
    }
    const names = unchecked.map(path => relative(dir, path).split(sep).join('/')).sort();
    for (const key of names)
        files[key] = '';
    return { files, unchecked: names };
}
function startsWithShebang(path) {
    if (extname(path))
        return false;
    const file = openSync(path, 'r');
    try {
        const start = Buffer.alloc(2);
        readSync(file, start, 0, 2, 0);
        return start.toString('latin1') === '#!';
    }
    finally {
        closeSync(file);
    }
}
function replaceFile(file, content) {
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.nlink > 1)
        throw new Error('Refusing to fix a linked file ' + file);
    const temp = file + '.' + randomUUID();
    writeFileSync(temp, content, { flag: 'wx', mode: stat.mode });
    try {
        renameSync(temp, file);
    }
    catch (error) {
        unlinkSync(temp);
        throw error;
    }
}
export function auditPath(path, options, allMarkdown, fix) {
    const stat = lstatSync(path);
    if (!stat.isFile() && !stat.isDirectory())
        throw new Error('Expected a regular file or directory at ' + path);
    if (fix && realpathSync(path) !== resolve(path))
        throw new Error('Refusing to fix through a symlink at ' + path);
    const rules = readConfig(stat.isFile() ? dirname(path) : path);
    const paths = stat.isFile() ? [path] : [...walk(path)].filter(file => basename(file) === 'SKILL.md' || (allMarkdown && file.endsWith('.md'))).sort();
    if (!paths.length)
        throw new Error('No SKILL.md found in ' + path + '. Pass a file or use --all-markdown.');
    return paths.map(file => {
        const original = readText(file);
        const content = fix ? fixSkill(original, resolve(file)) : original;
        const bundle = basename(file) === 'SKILL.md' ? resources(dirname(file)) : undefined;
        const report = auditSkill(content, file.split(sep).join('/'), {
            ...options, ...bundle, rules, directoryName: bundle ? basename(dirname(resolve(file))) : undefined,
        });
        if (content !== original)
            replaceFile(file, content);
        return report;
    });
}
