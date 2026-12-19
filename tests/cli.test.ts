import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import test, { type TestContext } from 'node:test'

const cli = (...args: string[]) => spawnSync(process.execPath, ['dist/index.js', ...args], { encoding: 'utf8' })
const fixture = (t: TestContext) => {
  const root = mkdtempSync(join(tmpdir(), 'skill-audit-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const dir = join(root, 'demo')
  mkdirSync(dir)
  const file = join(dir, 'SKILL.md')
  writeFileSync(file, '---\nname: demo\ndescription: Helps with tasks\n---\nReview the report.\n')
  return { root, dir, file }
}

test('audit and lint exit 0 for advisory, 1 for the selected gate and 2 on invalid invocation', t => {
  const { dir } = fixture(t)
  assert.equal(cli('audit', 'examples/risky-skill').status, 0)
  assert.equal(cli('lint', 'examples/risky-skill', '--fail-on', 'error').status, 1)
  assert.equal(cli('audit', dir, '--fail-on', 'warn').status, 1)
  assert.equal(cli('lint', dir, '--fail-on', 'error').status, 0)
  assert.equal(cli('lint', dir, '--fail-on', 'error', '--min-score', '95').status, 1)
  assert.equal(cli('lint', dir, '--max-tokens', '5', '--fail-on-error').status, 1)
  assert.equal(cli('audit', 'examples/claude-only-skill', '--target=claude', '--fail-on=warn').status, 0)
  for (const args of [['--format', 'html'], ['--fail-on', 'warnings'], ['--target', 'other'], ['--format'],
    ['--min-score', '101'], ['--max-tokens', '0'], ['--json', '--format=sarif'], ['missing-path'], ['docs']]) {
    const result = cli('audit', ...args)
    assert.equal(result.status, 2, String(args))
    assert.match(result.stderr, /Error:/)
    assert.equal(result.stdout, '')
  }
})

test('configuration can disable, enable, promote and demote rules, with CLI results after overrides', t => {
  const { dir, file } = fixture(t)
  const config = join(dir, '.skilllintrc.json')
  for (const [setting, status, severity] of [
    ['off', 0, undefined], [false, 0, undefined], [true, 0, 'warning'], ['warn', 0, 'warning'],
    ['error', 1, 'error'], ['info', 0, 'info'],
  ] as const) {
    writeFileSync(config, JSON.stringify({ rules: { 'skill-md-trigger': setting } }))
    const output = cli('lint', file, '--format=json', '--fail-on=error')
    assert.equal(output.status, status, output.stderr)
    const report = JSON.parse(output.stdout)
    assert.equal(report.issues[0]?.severity, severity)
    if (severity === undefined) assert.equal(report.score, 100)
  }
  for (const invalid of ['{', '[]', '{"rules":null}', '{"rules":{"typo":"off"}}', '{"rules":{"skill-md-unsafe":"fatal"}}']) {
    writeFileSync(config, invalid)
    const output = cli('lint', dir, '--json')
    assert.equal(output.status, 2, invalid)
    assert.equal(output.stdout, '')
  }
})

test('fixes are opt-in, preserve Markdown hard breaks and file content, and are idempotent', t => {
  const { dir, file } = fixture(t)
  const before = '\ufeff---\r\nname: "Demo" # keep\r\ndescription: Report row counts.\r\n---\r\nRead.  \r\nReturn counts.'
  writeFileSync(file, before)
  assert.equal(cli('audit', dir, '--fail-on=error').status, 1)
  assert.equal(readFileSync(file, 'utf8'), before)
  const fixed = cli('audit', dir, '--fix', '--format=json', '--fail-on=warn')
  assert.equal(fixed.status, 0, fixed.stdout)
  assert.deepEqual(JSON.parse(fixed.stdout).issues, [])
  const expected = '---\nname: "demo" # keep\ndescription: Report row counts.\n---\nRead.  \nReturn counts.\n'
  assert.equal(readFileSync(file, 'utf8'), expected)
  assert.equal(cli('lint', file, '--fix').status, 0)
  assert.equal(readFileSync(file, 'utf8'), expected)
  writeFileSync(file, expected.replace('"demo"', '"other"'))
  assert.equal(cli('lint', file, '--fix', '--fail-on=error').status, 1)
  assert.match(readFileSync(file, 'utf8'), /"other"/)
})

test('fix rejects invalid UTF-8 and linked files without rewriting either', t => {
  const { root, file } = fixture(t)
  writeFileSync(file, Buffer.from([0xff]))
  assert.equal(cli('audit', file, '--fix').status, 2)
  assert.deepEqual(readFileSync(file), Buffer.from([0xff]))
  writeFileSync(file, 'no newline')
  linkSync(file, join(root, 'linked'))
  assert.equal(cli('audit', file, '--fix').status, 2)
  assert.equal(readFileSync(file, 'utf8'), 'no newline')
})

test('SARIF is one 2.1.0 run, even for multiple skills, with mapped severities, rules and encoded locations', t => {
  const { dir } = fixture(t)
  mkdirSync(join(dir, 'scripts'))
  writeFileSync(join(dir, 'scripts/a b#.sh'), '#!/bin/sh\nrm -rf DIR')
  writeFileSync(join(dir, '.skilllintrc.json'), '{"rules":{"skill-md-trigger":"info"}}')
  const result = cli('lint', dir, '--format=sarif', '--fail-on=error')
  assert.equal(result.status, 1)
  const sarif = JSON.parse(result.stdout)
  assert.equal(sarif.version, '2.1.0')
  assert.equal(sarif.runs.length, 1)
  const run = sarif.runs[0]
  const driver = run.tool.driver
  assert.equal(driver.name, 'skill-auditor-linter')
  assert.equal(driver.rules.length, 3)
  assert.deepEqual(run.results.map((r: any) => r.level), ['error', 'warning', 'note'])
  for (const item of run.results) {
    assert.equal(driver.rules[item.ruleIndex].id, item.ruleId)
    assert.ok(item.message.text.length > 0)
    assert.ok(item.locations[0].physicalLocation.region.startLine >= 1)
  }
  const script = run.results[0].locations[0].physicalLocation
  assert.match(script.artifactLocation.uri, /scripts\/a%20b%23\.sh$/)
  assert.equal(script.region.startLine, 2)
  const multi = JSON.parse(cli('lint', 'examples', '--format', 'sarif').stdout)
  assert.equal(multi.runs.length, 1)
  const uris = multi.runs[0].results.map((r: any) => r.locations[0].physicalLocation.artifactLocation.uri)
  assert.ok(uris.includes('examples/before/SKILL.md'))
  assert.ok(uris.includes('examples/risky-skill/scripts/collect.sh'))
  assert.deepEqual(JSON.parse(cli('lint', 'examples/clean-skill', '--format=sarif').stdout).runs[0].results, [])
})

test('the Action runs from the consumer workspace and writes SARIF before failing the gate', t => {
  const { root } = fixture(t)
  const action = (gate: string, format: string) => spawnSync(process.execPath, [resolve('dist/action.js')], {
    cwd: root, encoding: 'utf8',
    env: { ...process.env, GITHUB_OUTPUT: join(root, 'output'), INPUT_PATH: 'demo', INPUT_FORMAT: format, 'INPUT_FAIL-ON': gate },
  })
  const report = action('error', 'json')
  assert.equal(report.status, 0)
  assert.equal(JSON.parse(report.stdout).filePath, 'demo/SKILL.md')
  assert.equal(action('warn', 'sarif').status, 1)
  const path = join(root, 'skill-audit.sarif')
  const text = readFileSync(path, 'utf8')
  assert.equal(readFileSync(join(root, 'output'), 'utf8'), 'sarif-file=skill-audit.sarif\n')
  assert.equal(JSON.parse(text).runs[0].results[0].level, 'warning')
  assert.equal(action('warn', 'sarif').status, 2)
  assert.equal(readFileSync(path, 'utf8'), text)
})
