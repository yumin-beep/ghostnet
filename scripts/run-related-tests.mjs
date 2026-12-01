#!/usr/bin/env node

/**
 * run-related-tests.mjs
 * 
 * Runs vitest with --related flag for a saved source file.
 * Reads the file path from STDIN JSON (hook protocol) only when stdin is not a TTY and no args provided.
 * 
 * Usage:
 *   - Via hook (STDIN JSON): reads file path and runs vitest related for that file
 *   - Direct: `node run-related-tests.mjs <file>` or `node run-related-tests.mjs` with stdin
 *   - Skips non-.ts files and prints "ok: 0 files checked"
 * 
 * Exit codes:
 *   0: tests passed or file not relevant
 *   1: tests failed
 *   2: hook input error or vitest error
 */

import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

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
 * Log hook run to docs/kiro-evidence/hook-runs.log
 */
function logHookRun(filePath, result) {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const logPath = path.join(__dirname, '..', 'docs', 'kiro-evidence', 'hook-runs.log');
    const isoTimestamp = new Date().toISOString();
    const scriptName = 'run-related-tests.mjs';
    const repoRoot = path.join(__dirname, "..");
    const shownPath = path.isAbsolute(filePath) ? path.relative(repoRoot, filePath) : filePath;
    const logLine = `${isoTimestamp} ${scriptName} ${shownPath} ${result}\n`;
    fs.appendFileSync(logPath, logLine, 'utf-8');
  } catch (err) {
    // Silent fail: do not interrupt the hook
  }
}

/**
 * Main: read file path from STDIN JSON (hook protocol) only when needed
 */
async function main() {
  let input = '';

  // Only read STDIN if no arguments and stdin is not a TTY
  if (process.argv.length <= 2 && !process.stdin.isTTY) {
    process.stdin.setEncoding('utf-8');
    
    const timeout = setTimeout(() => {
      processFile(input);
      process.exit(0);
    }, 100);

    for await (const chunk of process.stdin) {
      input += chunk;
    }
    clearTimeout(timeout);
  }

  processFile(input);
}

function processFile(input) {
  let isFromHook = !!input;
  let hookedFilePath = null;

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
  hookedFilePath = filePath;
  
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
    // Log hook run if from STDIN
    if (isFromHook && hookedFilePath) {
      const logResult = code === 0 ? `ok` : `fail: tests failed`;
      logHookRun(hookedFilePath, logResult);
    }
    process.exit(code ?? 0);
  });

  vitest.on('error', (err) => {
    console.error(`Failed to spawn vitest: ${err.message}`);
    // Log hook run if from STDIN
    if (isFromHook && hookedFilePath) {
      logHookRun(hookedFilePath, `fail: vitest error`);
    }
    process.exit(2);
  });
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(2);
});
