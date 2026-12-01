#!/usr/bin/env node

/**
 * check-ansi-width.mjs
 * 
 * Validates that all rendered screen lines and seed posts are at most 80 columns.
 * Strips ANSI escape codes before measuring.
 * 
 * Usage:
 *   - Via hook (STDIN JSON): reads { "file": "..." } and checks that file
 *   - Direct: `node check-ansi-width.mjs [files...]` or `node check-ansi-width.mjs` to check all
 * 
 * Exit codes:
 *   0: all lines valid
 *   1: at least one line exceeds 80 columns
 *   2: file read/parse error
 */

import fs from 'fs';
import path from 'path';
import { glob } from 'glob';

/**
 * Strip ANSI escape codes from a string
 */
function stripAnsiCodes(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '');
}

/**
 * Check a file's content for 80-column compliance
 * Returns { valid: boolean, errors: string[] }
 */
function checkFile(filePath) {
  const errors = [];

  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const lines = content.split('\n');

    let lineNum = 1;
    for (const line of lines) {
      const stripped = stripAnsiCodes(line);
      if (stripped.length > 80) {
        errors.push(
          `${path.relative(process.cwd(), filePath)}:${lineNum}: line is ${stripped.length} chars (max 80)`
        );
      }
      lineNum++;
    }
  } catch (err) {
    errors.push(`${path.relative(process.cwd(), filePath)}: read error: ${err.message}`);
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Main: read file paths from STDIN JSON (hook protocol) or args
 */
async function main() {
  let input = '';

  process.stdin.setEncoding('utf-8');

  for await (const chunk of process.stdin) {
    input += chunk;
  }

  let filePaths = [];

  if (input) {
    // Hook input: JSON on STDIN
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

    filePaths = [filePath];
  } else if (process.argv.length > 2) {
    // Direct command: file paths as arguments
    filePaths = process.argv.slice(2);
  } else {
    // Direct command: no args, check all content and door files
    try {
      const contentFiles = await glob('src/content/**/*.ts');
      const doorFiles = await glob('src/door/**/*.ts');
      filePaths = [...contentFiles, ...doorFiles];
    } catch (err) {
      console.error(`Glob error: ${err.message}`);
      process.exit(2);
    }
  }

  let hasErrors = false;
  for (const filePath of filePaths) {
    const result = checkFile(filePath);
    if (!result.valid) {
      hasErrors = true;
      for (const error of result.errors) {
        console.error(error);
      }
    }
  }

  process.exit(hasErrors ? 1 : 0);
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(2);
});
