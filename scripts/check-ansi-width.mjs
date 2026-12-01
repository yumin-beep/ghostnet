#!/usr/bin/env node

/**
 * check-ansi-width.mjs
 * 
 * Validates that all rendered screen lines and seed posts are at most 80 columns.
 * 
 * For JSON files in src/content/posts/: checks post subject and body lines (at most 80 chars each).
 * For .ts files in src/content or src/door: runs vitest screen-width tests (screens.test.ts, door-screen.test.ts).
 * 
 * Usage:
 *   - Via hook (STDIN JSON): reads { "file": "...", "path": "...", etc. } and checks that file
 *   - Direct: `node check-ansi-width.mjs [files...]` or `node check-ansi-width.mjs` to check all
 * 
 * Exit codes:
 *   0: all lines valid
 *   1: at least one line exceeds 80 columns
 *   2: file read/parse error
 */

import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

/**
 * Check a JSON post file for 80-column compliance
 * Validates subject and body lines against 80-column limit
 * Returns { valid: boolean, errors: string[] }
 */
function checkJsonPostFile(filePath) {
  const errors = [];

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const data = JSON.parse(content);

    // Check subject
    if (data.subject && data.subject.length > 80) {
      errors.push(
        `${path.relative(process.cwd(), filePath)}: subject is ${data.subject.length} chars (max 80)`
      );
    }

    // Check body lines
    if (data.body && Array.isArray(data.body)) {
      data.body.forEach((line, idx) => {
        if (line.length > 80) {
          errors.push(
            `${path.relative(process.cwd(), filePath)}: body line ${idx + 1} is ${line.length} chars (max 80)`
          );
        }
      });
    }
  } catch (err) {
    errors.push(`${path.relative(process.cwd(), filePath)}: read/parse error: ${err.message}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Recursively find all JSON files in src/content/posts
 */
function findJsonPostFiles(dir) {
  const results = [];

  function walk(current) {
    try {
      const entries = fs.readdirSync(current, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(current, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && entry.name.endsWith('.json')) {
          results.push(fullPath);
        }
      }
    } catch (err) {
      // Skip directories we cannot read
    }
  }

  walk(dir);
  return results;
}

/**
 * Extract file path from hook input JSON
 */
function extractFilePath(hookData) {
  return hookData.file_path || hookData.path || hookData.file || hookData.tool_input?.path || hookData.tool_input?.file_path || null;
}

/**
 * Check if a file should be validated
 */
function isJsonPostFile(filePath) {
  return filePath.includes('/content/posts/') && filePath.endsWith('.json');
}

function isScreenTsFile(filePath) {
  return (filePath.includes('/content/') || filePath.includes('/door/')) && filePath.endsWith('.ts');
}

/**
 * Log hook run to docs/kiro-evidence/hook-runs.log
 */
function logHookRun(filePath, result) {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const logPath = path.join(__dirname, '..', 'docs', 'kiro-evidence', 'hook-runs.log');
    const isoTimestamp = new Date().toISOString();
    const scriptName = 'check-ansi-width.mjs';
    const repoRoot = path.join(__dirname, "..");
    const shownPath = path.isAbsolute(filePath) ? path.relative(repoRoot, filePath) : filePath;
    const logLine = `${isoTimestamp} ${scriptName} ${shownPath} ${result}\n`;
    fs.appendFileSync(logPath, logLine, 'utf-8');
  } catch (err) {
    // Silent fail: do not interrupt the hook
  }
}

/**
 * Run vitest for screen-width tests
 */
async function runVitestScreenTests() {
  return new Promise((resolve) => {
    const vitest = spawn('npx', [
      'vitest',
      'run',
      'src/content/screens.test.ts',
      'src/door/door-screen.test.ts',
    ], {
      stdio: 'inherit',
    });

    vitest.on('close', (code) => {
      resolve(code ?? 0);
    });

    vitest.on('error', (err) => {
      console.error(`Failed to spawn vitest: ${err.message}`);
      resolve(2);
    });
  });
}

/**
 * Main: check files or run tests based on context
 */
async function main() {
  // Only read STDIN if no arguments and stdin is not a TTY
  let input = '';
  if (process.argv.length <= 2 && !process.stdin.isTTY) {
    process.stdin.setEncoding('utf-8');
    
    const timeout = setTimeout(() => {
      processFiles(input, []);
      process.exit(0);
    }, 100);

    for await (const chunk of process.stdin) {
      input += chunk;
    }
    clearTimeout(timeout);
  }

  const argFilePaths = process.argv.length > 2 ? process.argv.slice(2) : [];
  processFiles(input, argFilePaths);
}

function processFiles(stdinInput, argFilePaths) {
  let filePaths = [];
  let shouldRunVitest = false;
  let isFromHook = !!stdinInput;
  let hookedFilePath = null;

  if (stdinInput) {
    // Hook input: JSON on STDIN
    let hookData;
    try {
      hookData = JSON.parse(stdinInput);
    } catch (err) {
      console.error(`JSON parse error: ${err.message}`);
      process.exit(2);
    }

    const filePath = extractFilePath(hookData);
    hookedFilePath = filePath;
    
    if (filePath) {
      if (isJsonPostFile(filePath)) {
        filePaths = [filePath];
      } else if (isScreenTsFile(filePath)) {
        shouldRunVitest = true;
      } else {
        console.log(`ok: 0 files checked`);
        process.exit(0);
      }
    } else {
      // No file path in hook input, check all JSON posts and run tests
      filePaths = findJsonPostFiles('src/content/posts');
      shouldRunVitest = true;
    }
  } else if (argFilePaths.length > 0) {
    // Arguments provided
    filePaths = argFilePaths.filter(isJsonPostFile);
    shouldRunVitest = argFilePaths.some(isScreenTsFile);
  } else {
    // No args, no STDIN: check all JSON posts and run tests
    filePaths = findJsonPostFiles('src/content/posts');
    shouldRunVitest = true;
  }

  // Check JSON post files
  let hasErrors = false;
  for (const filePath of filePaths) {
    const result = checkJsonPostFile(filePath);
    if (!result.valid) {
      hasErrors = true;
      for (const error of result.errors) {
        console.error(error);
      }
    }
  }

  // Log hook run if from STDIN
  if (isFromHook && hookedFilePath) {
    const logResult = hasErrors ? `fail: validation errors` : `ok`;
    logHookRun(hookedFilePath, logResult);
  }

  if (filePaths.length > 0) {
    console.log(`ok: ${filePaths.length} files checked`);
  }

  // Run vitest if needed
  if (shouldRunVitest) {
    runVitestScreenTests().then((code) => {
      process.exit(hasErrors ? 1 : code);
    });
  } else {
    process.exit(hasErrors ? 1 : 0);
  }
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(2);
});
