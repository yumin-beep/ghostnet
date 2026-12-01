#!/usr/bin/env node

/**
 * run-related-tests.mjs
 * 
 * Runs vitest with --related flag for a saved source file.
 * Reads the file path from STDIN JSON (hook protocol).
 * 
 * Usage:
 *   - Via hook (STDIN JSON): reads file path and runs vitest related for that file
 *   - Skips non-.ts files and prints "ok: 0 files checked"
 * 
 * Exit codes:
 *   0: tests passed or file not relevant
 *   1: tests failed
 *   2: hook input error or vitest error
 */

import { spawn } from 'child_process';

/**
 * Extract file path from hook input JSON
 * Tries multiple field names, returns null if none found
 */
function extractFilePath(hookData) {
  return hookData.file_path || hookData.path || hookData.file || hookData.tool_input?.path || hookData.tool_input?.file_path || null;
}

/**
 * Check if a file should run tests (source .ts files only, not test files)
 */
function isRelevantFile(filePath) {
  return filePath.endsWith('.ts') && !filePath.endsWith('.test.ts') && !filePath.endsWith('.spec.ts');
}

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
    console.log(`ok: 0 files checked`);
    process.exit(0);
  }

  let hookData;
  try {
    hookData = JSON.parse(input);
  } catch (err) {
    console.error(`JSON parse error: ${err.message}`);
    process.exit(2);
  }

  const filePath = extractFilePath(hookData);
  
  if (!filePath) {
    console.log(`ok: 0 files checked`);
    process.exit(0);
  }

  // Skip if not a relevant source file
  if (!isRelevantFile(filePath)) {
    console.log(`ok: 0 files checked`);
    process.exit(0);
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
