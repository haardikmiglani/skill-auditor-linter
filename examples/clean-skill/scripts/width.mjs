import { createInterface } from 'node:readline'

let row = 0, expected
for await (const line of createInterface({ input: process.stdin })) {
  row++
  const width = line.split('\t').length
  expected ??= width
  if (width !== expected) {
    console.log(`Row ${row}: expected ${expected} columns, found ${width}`)
    process.exitCode = 1
    break
  }
}
if (!process.exitCode) console.log(row ? `Checked ${row} rows` : 'Missing header')
