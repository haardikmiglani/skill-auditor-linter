#!/usr/bin/env node
import { run } from './cli.js'

try {
  run(process.argv.slice(2))
} catch (error) {
  console.error('Error: ' + (error as Error).message)
  process.exitCode = 2
}
