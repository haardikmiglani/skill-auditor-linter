import assert from 'node:assert/strict'
import test from 'node:test'
import { auditSkill, lintContent } from '../src/browser.js'

const skill = (extra = '', body = 'Return the first mismatch.', name = 'check') =>
  `---\nname: ${name}\ndescription: Check columns when a table fails to import.\n${extra}---\n${body}`

test('portable fields accept block and flow metadata and measure Unicode characters', () => {
  for (const metadata of ['\n  owner: data\n  version: "1.0"', ' {owner: data, scope: "a,b"}', ' {}']) {
    const source = skill('license: MIT\ncompatibility: Node 20\nallowed-tools: Bash(git:*) Read\nmetadata:' + metadata + '\n')
    for (const target of ['spec', 'codex', 'cursor', 'claude'] as const) assert.deepEqual(lintContent(source, { target }), [])
  }
  const unicode = skill().replace(/description: .*/, 'description: ' + '🍏'.repeat(1024))
  assert.equal(lintContent(unicode).some(i => i.rule === 'skill-md-description'), false)
  assert.ok(lintContent(unicode.replace('🍏', '🍏🍏')).some(i => i.rule === 'skill-md-description'))
})

test('required scalars, metadata types and environment constraints are checked at their source lines', () => {
  for (const [extra, id, line] of [
    ['metadata: hello', 'metadata', 4], ['metadata: {foo: true}', 'metadata', 4],
    ['metadata:\n  version: 1', 'metadata', 5], ['metadata:\n  - name: bar', 'metadata', 5],
    ['compatibility: ' + 'x'.repeat(501), 'compatibility', 4], ['compatibility: ""', 'compatibility', 4],
    ['license: [MIT]', 'frontmatter', 4], ['allowed-tools: [Read, Grep]', 'allowed-tools', 4],
    ['allowed-tools:\n  - Read', 'allowed-tools', 4], ['license: ', 'frontmatter', 4],
  ] as const) {
    assert.ok(lintContent(skill(extra + '\n')).some(i => i.rule === 'skill-md-' + id && i.line === line && i.severity === 'error'), extra)
  }
  for (const desc of ['', '""', 'null']) {
    assert.ok(lintContent(skill().replace(/description: .*/, 'description: ' + desc)).some(i => i.rule === 'skill-md-description'))
  }
  assert.ok(lintContent('---\nname: check\n---\nReturn the row.').some(i => i.rule === 'skill-md-description'))
  assert.deepEqual(lintContent(skill('compatibility: ' + 'x'.repeat(500) + '\n')), [])
})

test('names are lowercase, length limited and case-sensitive against the parent folder', () => {
  for (const name of ['', '-bad', 'bad-', 'two--words', 'Bad', 'foo_bar', 'é', 'a'.repeat(65)]) {
    assert.ok(lintContent(skill('', undefined, name)).some(i => i.rule === 'skill-md-name' && i.line === 2), name)
  }
  assert.deepEqual(lintContent(skill('', undefined, 'a'.repeat(64))), [])
  assert.deepEqual(lintContent(skill('', undefined, 'x-2-y')), [])
  for (const path of ['Check/SKILL.md', 'group\\Check\\SKILL.md']) {
    const [mismatch] = auditSkill(skill(), path).issues
    assert.equal(mismatch.rule, 'skill-md-directory')
    assert.equal(mismatch.line, 2)
  }
  assert.deepEqual(auditSkill(skill(), 'SKILL.md').issues, [])
})

test('each unrecognized field and Claude command produces a portability warning', () => {
  const extra = ['argument-hint', 'context', 'model', 'effort', 'hooks', 'when_to_use', 'icon', 'color', 'custom']
  const source = skill(extra.map(k => k + ': value\n').join(''), 'Read !`git status`.')
  for (const target of ['spec', 'cursor', 'codex'] as const) {
    const issues = lintContent(source, { target })
    assert.deepEqual(issues.map(i => i.line), [4,5,6,7,8,9,10,11,12,14])
    assert.ok(issues.every(i => i.severity === 'warning'))
    assert.equal(issues.at(-1)?.rule, 'skill-md-command')
  }
  assert.deepEqual(lintContent(source, { target: 'claude' }).map(i => i.line), [10, 11, 12])
  assert.deepEqual(lintContent(skill('disable-model-invocation: true\n'), { target: 'cursor' }), [])
  assert.equal(lintContent(skill('disable-model-invocation: true\n'), { target: 'codex' })[0].rule, 'skill-md-portability')
  assert.throws(() => lintContent(source, { target: 'bogus' as never }), /target/)
})

test('Claude list syntax still checks permissions and command safety', () => {
  const issues = lintContent(skill('allowed-tools:\n  - Read\n  - Bash\n', '!`rm -rf DIR`'), { target: 'claude' })
  assert.deepEqual(issues.map(i => i.rule), ['skill-md-destructive', 'skill-md-broad-tools'])
})

test('independent discovery, line and body budgets use exact boundaries and CRLF locations', () => {
  const at = (n: number) => skill().replace(/description: .*/, 'description: ' + 'a'.repeat(n - 6))
  assert.deepEqual(lintContent(at(400)), [])
  assert.equal(lintContent(at(401))[0].rule, 'skill-md-metadata-tokens')
  assert.deepEqual(lintContent(skill('', 'a\n'.repeat(499))), [])
  const result = auditSkill(skill('', 'a\n'.repeat(500)).replace(/\n/g, '\r\n'))
  assert.equal(result.bodyLines, 500)
  assert.deepEqual(result.issues.map(i => [i.rule, i.line]), [['skill-md-body-lines', 504]])
  assert.deepEqual(lintContent(skill('', 'a'.repeat(4999 * 4))), [])
  assert.equal(lintContent(skill('', 'a'.repeat(5000 * 4)))[0].rule, 'skill-md-body-tokens')
})

test('lists at the same indent as their key are valid, and Claude metadata can be nested', () => {
  const source = skill('metadata:\n  priority: 8\n  docs:\n    - https://acme.dev\narguments:\n- name\n- count\n')
  assert.deepEqual(lintContent(source, { target: 'claude' }), [])
  assert.deepEqual(lintContent(source).map(i => i.rule), ['skill-md-metadata', 'skill-md-portability'])
  assert.ok(lintContent(skill('metadata: hello\n'), { target: 'claude' }).some(i => i.rule === 'skill-md-metadata'))
  assert.ok(lintContent(skill('license: MIT\n- stray\n')).some(i => i.rule === 'skill-md-frontmatter'))
})

test('repeats of one rule cost less each time, but every unsupported field counts in full', () => {
  const orphan = (n: number) => auditSkill(skill(), 'check/SKILL.md', { files: Object.fromEntries(Array.from({ length: n }, (_, i) => [`assets/${i}.svg`, ''])) }).score
  assert.deepEqual([0, 1, 2, 3, 40].map(orphan), [100, 90, 85, 83, 80])
  assert.equal(auditSkill(skill('icon: a\ncolor: b\ncustom: c\n')).score, 70)
})
