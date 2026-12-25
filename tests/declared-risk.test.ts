import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { auditSkill, formatAuditResult } from '../src/audit.js'
import { auditSkill as browserAudit } from 'skill-auditor-linter/browser'

const levels = ['read-only', 'file-write', 'shell-exec', 'external-api']
const skill = (frontmatter: string, body = 'Read the file and report what you find.') => auditSkill(`---\nname: a\ndescription: Read a file and report problems.\n${frontmatter}\n---\n\n${body}\n`, 'a/SKILL.md')

test('every skill in the role-based-agent-skills registry keeps the risk it declares', () => {
  // The frontmatter of each skill, copied from github.com/haardikmiglani/role-based-agent-skills on 26 December 2026.
  const skills = JSON.parse(readFileSync(new URL('./fixtures/registry-skills.json', import.meta.url), 'utf8')) as { slug: string; risk: string; frontmatter: string }[]
  assert.equal(skills.length, 57)
  for (const { slug, risk, frontmatter } of skills) {
    const text = `${frontmatter}\n\n## Purpose\n\nRead the input and report what you find.\n`
    for (const audit of [auditSkill, browserAudit]) {
      const result = audit(text, `${slug}/SKILL.md`)
      assert.equal(result.declaredRisk, risk, slug)
      assert.ok(levels.indexOf(result.riskLevel) >= levels.indexOf(risk), `${slug} is ${risk}, not ${result.riskLevel}`)
    }
  }
})

test('risk can be declared at the top level or under metadata, in any YAML spelling', () => {
  for (const declaration of ['risk_level: shell-exec', 'metadata:\n  risk_level: shell-exec', 'metadata:\n    risk_level: "shell-exec" # runs tests', "metadata:\n  author: me\n  'risk_level': 'shell-exec'",
    'metadata: { author: "me", risk_level: "shell-exec" }', 'metadata:\n  risk-level: shell-exec', 'metadata:\n  summary: "a: b # c"\n  risk_level: shell-exec']) {
    const result = skill(declaration)
    assert.equal(result.declaredRisk, 'shell-exec', declaration)
    assert.equal(result.riskLevel, 'shell-exec', declaration)
    assert.equal(result.riskLevelSource, 'declared')
    assert.equal(result.inferredRisk, 'read-only')
  }
})

test('the higher level always counts, and both are shown', () => {
  const low = skill('metadata:\n  risk_level: read-only', 'Run the command `npm test` in the project.')
  assert.deepEqual([low.riskLevel, low.riskLevelSource, low.declaredRisk, low.inferredRisk], ['shell-exec', 'inferred', 'read-only', 'shell-exec'])
  assert.match(formatAuditResult(low), /Risk: shell-exec .*\n {4}Declared: read-only {2}Found in the text: shell-exec/)
  assert.equal(skill('risk_level: read-only\nmetadata:\n  risk_level: external-api').riskLevel, 'external-api')
  assert.equal(skill('risk_level: external-api\nmetadata:\n  risk_level: read-only').riskLevel, 'external-api')
})

test('no declaration, or a word that is not a level, leaves only what the text shows', () => {
  for (const declaration of ['license: MIT', 'metadata:\n  risk_level: harmless', 'metadata:\n  notes: "risk_level: shell-exec"', 'metadata: { risk_level: "shell-exec"']) {
    const result = skill(declaration)
    assert.equal(result.declaredRisk, undefined, declaration)
    assert.equal(result.riskLevel, 'read-only')
    assert.equal(result.riskLevelSource, 'inferred')
  }
  assert.match(formatAuditResult(skill('license: MIT')), /Declared: nothing/)
})
