#!/usr/bin/env node

/**
 * check-ansi-width.mjs
 * 
 * Validates that all rendered screen lines and seed posts are at most 80 columns.
 * Strips ANSI escape codes before measuring.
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

/**
 * Strip ANSI escape codes from a string
 */
function stripAnsiCodes(str) {
  return str.replace(/\x1b\[[0-9;]*m/g, '');
}

/**
 * Recursively find all TypeScript content and door files
 */
function findRelevantFiles(dir) {
  const results = [];

  function walk(current) {
    try {
      const entries = fs.readdirSync(current, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(current, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
        } else if (entry.isFile() && entry.name.endsWith('.ts')) {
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
 * Extract file path from hook input JSON
 * Tries multiple field names, returns null if none found
 */
function extractFilePath(hookData) {
  return hookData.file_path || hookData.path || hookData.file || hookData.tool_input?.path || hookData.tool_input?.file_path || null;
}

/**
 * Check if a file should be validated (content or door .ts files)
 */
function isRelevantFile(filePath) {
  return filePath.includes('/content/') && filePath.endsWith('.ts') ||
         filePath.includes('/door/') && filePath.endsWith('.ts');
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
  let checkedCount = 0;

  if (input) {
    // Hook input: JSON on STDIN
    let hookData;
    try {
      hookData = JSON.parse(input);
    } catch (err) {
      console.error(`JSON parse error: ${err.message}`);
      process.exit(2);
    }

    const filePath = extractFilePath(hookData);
    
    // If we got a file path, check it (skip if not relevant)
    if (filePath) {
      if (!isRelevantFile(filePath)) {
        console.log(`ok: 0 files checked`);
        process.exit(0);
      }
      filePaths = [filePath];
    } else {
      // No file path found in hook input, check all relevant files
      filePaths = [
        ...findRelevantFiles('src/content'),
        ...findRelevantFiles('src/door'),
      ];
    }
  } else if (process.argv.length > 2) {
    // Direct command: file paths as arguments
    filePaths = process.argv.slice(2).filter(isRelevantFile);
  } else {
    // Direct command: no args, check all content and door files
    filePaths = [
      ...findRelevantFiles('src/content'),
      ...findRelevantFiles('src/door'),
    ];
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
    checkedCount++;
  }

  console.log(`ok: ${checkedCount} files checked`);
  process.exit(hasErrors ? 1 : 0);
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(2);
});
