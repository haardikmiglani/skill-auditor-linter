import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { RULES } from '../src/rules.js'
import { formatAuditResult } from '../src/audit.js'
import { auditPath } from '../src/files.js'

test('every rule has exactly one documented severity and example at its SARIF anchor', () => {
  const catalog = readFileSync('docs/RULES.md', 'utf8')
  const entries = [...catalog.matchAll(/^### (skill-md-[\w-]+)\n\n\*\*(\w+)\*\* · (.+)$/gm)]
  assert.deepEqual(entries.map(m => m[1]).sort(), Object.keys(RULES).sort())
  for (const [, id, severity, example] of entries) {
    assert.equal(severity, RULES[id as keyof typeof RULES][0], id)
    assert.match(example, /→/, id)
  }
})

test('the README excerpt comes from an actual audit of the risky example', () => {
  const readme = readFileSync('README.md', 'utf8')
  const excerpt = readme.match(/```text\n([\s\S]+?)\n```/)![1]
  const [report] = auditPath('examples/risky-skill', {}, false, false)
  assert.ok(formatAuditResult(report).includes(excerpt))
})
