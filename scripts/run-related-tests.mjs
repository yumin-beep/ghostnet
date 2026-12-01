#!/usr/bin/env node

/**
 * run-related-tests.mjs
 * 
 * Runs vitest with --related flag for a saved source file.
 * Reads the file path from STDIN JSON (hook protocol).
 * 
 * Usage:
 *   - Via hook (STDIN JSON): reads { "file": "..." } and runs vitest related for that file
 * 
 * Exit codes:
 *   0: tests passed
 *   1: tests failed
 *   2: hook input error or vitest error
 */

import { spawn } from 'child_process';

/**
 * Main: read file path from STDIN JSON (hook protocol)
 */
async function main() {
  let input = '';

  process.stdin.setEncoding('utf-8');

  for await (const chunk of process.stdin) {
    input += chunk;
  }

  if (!input) {
    console.error('Hook input missing (expected JSON on STDIN)');
    process.exit(2);
  }

  let hookData;
  try {
    hookData = JSON.parse(input);
  } catch (err) {
    console.error(`JSON parse error: ${err.message}`);
    process.exit(2);
  }

  const filePath = hookData.file;
  if (!filePath) {
    console.error('Hook input missing "file" field');
    process.exit(2);
  }

  // Spawn vitest related --run <file>
  const vitest = spawn('npx', ['vitest', 'related', '--run', filePath], {
    stdio: 'inherit',
  });

  vitest.on('close', (code) => {
    process.exit(code ?? 0);
  });

  vitest.on('error', (err) => {
    console.error(`Failed to spawn vitest: ${err.message}`);
    process.exit(2);
  });
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(2);
});
