#!/usr/bin/env node

/**
 * check-content.mjs
 * 
 * Validates seed post content for safety issues:
 *   - No Hangul characters
 *   - No real Korean network brand names (Hitel, Chollian, Nownuri, Unitel)
 *   - No suspicious phone number patterns
 * 
 * Usage:
 *   - Via hook (STDIN JSON): reads { "file": "..." } and checks that file (only when stdin is not a TTY)
 *   - Direct: `node check-content.mjs [files...]` or `node check-content.mjs` to check all
 * 
 * Exit codes:
 *   0: file valid
 *   1: safety issue detected
 *   2: file read/parse error
 */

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
 * Check if a file should be validated (content .json files only)
 */
function isRelevantFile(filePath) {
  return filePath.includes('/content/') && filePath.endsWith('.json');
}

/**
 * Check content for Hangul characters (U+AC00 to U+D7AF)
 */
function hasHangul(str) {
  return /[\uAC00-\uD7AF]/.test(str);
}

/**
 * Log hook run to docs/kiro-evidence/hook-runs.log
 */
function logHookRun(filePath, result) {
  try {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const logPath = path.join(__dirname, '..', 'docs', 'kiro-evidence', 'hook-runs.log');
    const isoTimestamp = new Date().toISOString();
    const scriptName = 'check-content.mjs';
    const repoRoot = path.join(__dirname, "..");
    const shownPath = path.isAbsolute(filePath) ? path.relative(repoRoot, filePath) : filePath;
    const logLine = `${isoTimestamp} ${scriptName} ${shownPath} ${result}\n`;
    fs.appendFileSync(logPath, logLine, 'utf-8');
  } catch (err) {
    // Silent fail: do not interrupt the hook
  }
}

/**
 * Check for Korean network brand names
 */
function hasRealNetworkNames(str) {
  const brands = /\b(Hitel|Chollian|Nownuri|Unitel|hitel|chollian|nownuri|unitel)\b/;
  return brands.test(str);
}

/**
 * Check for phone number patterns (too broad, but flags common formats)
 * This is a simple heuristic: (NNN)NNN-NNNN or similar real Korean formats
 */
function hasRealPhoneNumbers(str) {
  // Real Korean format: 02-XXXX-XXXX (Seoul), 031-XXXX-XXXX, etc.
  // Real mobile: 010-XXXX-XXXX, 011-XXXX-XXXX, etc.
  const realPatterns = /\b(02|031|032|033|041|042|043|051|052|053|054|055|061|062|063|064|070|010|011|016|017|018|019)-\d{3,4}-\d{4}\b/;
  return realPatterns.test(str);
}

/**
 * Recursively find all .json files in a directory
 */
function findJsonFiles(dir) {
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
 * Check a file's content for safety issues
 * Returns { valid: boolean, errors: string[] }
 */
function checkFile(filePath) {
  const errors = [];

  try {
    const content = fs.readFileSync(filePath, 'utf-8');

    if (hasHangul(content)) {
      errors.push(`${path.relative(process.cwd(), filePath)}: contains Hangul characters (English only)`);
    }

    if (hasRealNetworkNames(content)) {
      errors.push(`${path.relative(process.cwd(), filePath)}: contains real Korean network brand name`);
    }

    if (hasRealPhoneNumbers(content)) {
      errors.push(`${path.relative(process.cwd(), filePath)}: contains real Korean phone number pattern`);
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
 * Main: read file paths from STDIN JSON (hook protocol) only when needed, or args
 */
async function main() {
  let input = '';

  // Only read STDIN if no arguments and stdin is not a TTY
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
  let checkedCount = 0;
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
    
    // If we got a file path, check it (skip if not relevant)
    if (filePath) {
      if (!isRelevantFile(filePath)) {
        console.log(`ok: 0 files checked`);
        process.exit(0);
      }
      filePaths = [filePath];
    } else {
      // No file path found in hook input, check all relevant files
      filePaths = findJsonFiles('src/content');
    }
  } else if (argFilePaths.length > 0) {
    // Direct command: file paths as arguments
    filePaths = argFilePaths.filter(isRelevantFile);
  } else {
    // Direct command: no args, check all content files
    filePaths = findJsonFiles('src/content');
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

  // Log hook run if from STDIN
  if (isFromHook && hookedFilePath) {
    const logResult = hasErrors ? `fail: ${checkedCount} errors` : `ok`;
    logHookRun(hookedFilePath, logResult);
  }

  console.log(`ok: ${checkedCount} files checked`);
  process.exit(hasErrors ? 1 : 0);
}

main().catch((err) => {
  console.error(`Fatal error: ${err.message}`);
  process.exit(2);
});
