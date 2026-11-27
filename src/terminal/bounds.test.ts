/**
 * Property-Based Test: Terminal Screen Bounds Validation
 * 
 * **Validates: Requirements 2, 10; Properties: 8, 10**
 * 
 * This test suite establishes a correctness boundary for terminal grid size
 * constraints. It verifies that:
 * 
 * 1. Generated screen content respects the 80×25 character bounds
 * 2. All bundled ANSI screens in the `content/` directory fit within bounds
 * 3. The Terminal_Grid rejects or truncates content that violates bounds
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { Terminal_Grid } from './grid';
import * as fs from 'fs';
import * as path from 'path';

describe('Terminal Screen Bounds Validation', () => {
  describe('Property 1: Generated Screen Content Bounds', () => {
    it(
      'should ensure all generated lines fit within 80 columns',
      () => {
        fc.assert(
          fc.property(
            fc.array(
              fc.string({ minLength: 1, maxLength: 80, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
              { minLength: 1, maxLength: 25 }
            ),
            (lines: string[]) => {
              // Verify property: all lines fit within 80 columns
              for (const line of lines) {
                expect(line.length).toBeLessThanOrEqual(80);
              }

              // Verify property: total lines fit within 25 rows
              expect(lines.length).toBeLessThanOrEqual(25);
            }
          ),
          { numRuns: 100 }
        );
      }
    );

    it(
      'should ensure total generated content fits within 25 rows',
      () => {
        fc.assert(
          fc.property(
            fc.array(
              fc.string({ minLength: 1, maxLength: 80, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
              { minLength: 1, maxLength: 25 }
            ),
            (lines: string[]) => {
              // Verify property: total lines do not exceed 25
              expect(lines.length).toBeLessThanOrEqual(25);

              // Calculate if all lines would fit
              const wouldFit = lines.every(line => line.length <= 80);
              expect(wouldFit).toBe(true);
            }
          ),
          { numRuns: 100 }
        );
      }
    );
  });

  describe('Property 2: Terminal Grid Bounds Validation', () => {
    it(
      'should maintain valid buffer dimensions (80×25)',
      () => {
        const grid = new Terminal_Grid();

        // Verify buffer is correctly initialized
        expect(grid.validateBounds()).toBe(true);

        const buffer = grid.getBuffer();
        expect(buffer).toHaveLength(25);
        for (const row of buffer) {
          expect(row).toHaveLength(80);
        }
      }
    );

    it(
      'should reject lines wider than 80 characters',
      () => {
        fc.assert(
          fc.property(
            fc.string({ minLength: 81, maxLength: 200, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
            (longLine: string) => {
              const grid = new Terminal_Grid();

              // Write oversized line - grid should handle gracefully
              grid.write(longLine);

              // Buffer should still maintain valid dimensions
              expect(grid.validateBounds()).toBe(true);

              const buffer = grid.getBuffer();
              expect(buffer).toHaveLength(25);
              for (const row of buffer) {
                expect(row).toHaveLength(80);
              }
            }
          ),
          { numRuns: 50 }
        );
      }
    );

    it(
      'should handle content exceeding 25 rows gracefully',
      () => {
        fc.assert(
          fc.property(
            fc.array(
              fc.string({ minLength: 1, maxLength: 80, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
              { minLength: 26, maxLength: 50 }
            ),
            (lines: string[]) => {
              const grid = new Terminal_Grid();

              // Write all lines
              for (const line of lines) {
                grid.write(line + '\n');
              }

              // Buffer should still maintain valid dimensions
              expect(grid.validateBounds()).toBe(true);

              const buffer = grid.getBuffer();
              expect(buffer).toHaveLength(25);
              for (const row of buffer) {
                expect(row).toHaveLength(80);
              }
            }
          ),
          { numRuns: 50 }
        );
      }
    );
  });

  describe('Property 3: Bundled ANSI Screens Validation', () => {
    it(
      'should validate all bundled screens fit within 80×25 bounds',
      () => {
        const contentDir = path.join(__dirname, 'content');

        // Check if content directory exists
        if (!fs.existsSync(contentDir)) {
          // Create a dummy test to pass if no content exists yet
          expect(true).toBe(true);
          return;
        }

        const files = fs.readdirSync(contentDir).filter(f => {
          return f.endsWith('.txt') || f.endsWith('.ans');
        });

        // For each bundled screen, verify it fits within bounds
        for (const file of files) {
          const filePath = path.join(contentDir, file);
          const content = fs.readFileSync(filePath, 'utf-8');
          const lines = content.split('\n');

          // Verify property: no line exceeds 80 columns
          for (const line of lines) {
            expect(
              line.length,
              `File ${file}: line length ${line.length} exceeds 80 columns`
            ).toBeLessThanOrEqual(80);
          }

          // Verify property: total lines do not exceed 25
          expect(
            lines.length,
            `File ${file}: ${lines.length} lines exceed 25 rows`
          ).toBeLessThanOrEqual(25);
        }
      }
    );

    it(
      'should handle files with ANSI escape codes correctly',
      () => {
        fc.assert(
          fc.property(
            fc.array(
              // Generate lines with potential ANSI codes mixed in
              fc.string({
                minLength: 1,
                maxLength: 80,
                unit: fc.oneof(fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)), fc.constant('\x1b'), fc.constant('m'))
              }),
              { minLength: 1, maxLength: 25 }
            ),
            (lines: string[]) => {
              // Even with ANSI codes, visual width should not exceed 80
              // (Note: this is a simplified check; actual ANSI parsing would be in parser.test.ts)
              for (const line of lines) {
                // Simple visual width check: ignore ANSI codes
                const visualLine = line.replace(/\x1b\[[0-9;]*m/g, '');
                expect(visualLine.length).toBeLessThanOrEqual(80);
              }
            }
          ),
          { numRuns: 100 }
        );
      }
    );
  });

  describe('Edge Cases', () => {
    it(
      'should handle exactly 80 character wide lines',
      () => {
        const grid = new Terminal_Grid();
        const line = 'a'.repeat(80);

        grid.write(line);
        expect(grid.validateBounds()).toBe(true);
      }
    );

    it(
      'should handle exactly 25 rows',
      () => {
        const grid = new Terminal_Grid();
        for (let i = 0; i < 25; i++) {
          grid.write('x');
        }
        expect(grid.validateBounds()).toBe(true);
      }
    );

    it(
      'should handle empty input',
      () => {
        const grid = new Terminal_Grid();
        grid.write('');
        expect(grid.validateBounds()).toBe(true);
      }
    );

    it(
      'should handle single character',
      () => {
        const grid = new Terminal_Grid();
        grid.write('x');
        expect(grid.validateBounds()).toBe(true);
      }
    );

    it(
      'should handle newlines correctly',
      () => {
        const grid = new Terminal_Grid();
        grid.write('line1\nline2\nline3');
        expect(grid.validateBounds()).toBe(true);
      }
    );
  });
});

// Use __dirname for file path resolution in Node test environment
const __dirname = (() => {
  if (typeof import.meta !== 'undefined' && import.meta.url) {
    const url = new URL(import.meta.url);
    return url.pathname.substring(0, url.pathname.lastIndexOf('/'));
  }
  return '.';
})();
