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
 *   - Via hook (STDIN JSON): reads { "file": "..." } and checks that file
 *   - Direct: `node check-content.mjs [files...]` or `node check-content.mjs` to check all
 * 
 * Exit codes:
 *   0: file valid
 *   1: safety issue detected
 *   2: file read/parse error
 */

import fs from 'fs';
import path from 'path';

/**
 * Check content for Hangul characters (U+AC00 to U+D7AF)
 */
function hasHangul(str) {
  return /[\uAC00-\uD7AF]/.test(str);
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
 * Main: read file paths from STDIN JSON (hook protocol) or args
 */
function main() {
  // If arguments are provided, process them directly (no STDIN expected)
  if (process.argv.length > 2) {
    const filePaths = process.argv.slice(2);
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
    return;
  }

  // Otherwise, try to read from STDIN
  let input = '';
  process.stdin.setEncoding('utf-8');

  process.stdin.on('data', (chunk) => {
    input += chunk;
  });

  process.stdin.on('end', () => {
    processInput(input);
  });

  // Set a timeout: if no STDIN arrives quickly, process without it
  setTimeout(() => {
    if (input === '' && process.stdin.isTTY) {
      processInput(input);
    }
  }, 100);
}

function processInput(input) {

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
  } else {
    // No args, no STDIN: check all content files
    try {
      filePaths = findJsonFiles('src/content');
    } catch (err) {
      console.error(`Error scanning content directory: ${err.message}`);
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

main();
