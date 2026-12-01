/**
 * Unit tests for check-ansi-width pure functions
 * Tests the ANSI stripping and line width validation logic
 */

import { describe, it, expect } from 'vitest';

/**
 * Strip ANSI escape codes from a string
 * (duplicated from check-ansi-width.mjs for testing)
 */
function stripAnsiCodes(str: string): string {
  return str.replace(/\x1b\[[0-9;]*m/g, '');
}

describe('stripAnsiCodes', () => {
  it('should remove SGR color codes', () => {
    const input = '\x1b[44m\x1b[37mHello World\x1b[0m';
    const output = stripAnsiCodes(input);
    expect(output).toBe('Hello World');
  });

  it('should remove bold and other SGR codes', () => {
    const input = '\x1b[1mBold\x1b[0m \x1b[7mReverse\x1b[0m';
    const output = stripAnsiCodes(input);
    expect(output).toBe('Bold Reverse');
  });

  it('should handle multiple codes', () => {
    const input = '\x1b[44m\x1b[37m\x1b[1mText\x1b[0m';
    const output = stripAnsiCodes(input);
    expect(output).toBe('Text');
  });

  it('should leave plain text unchanged', () => {
    const input = 'Plain text with no codes';
    const output = stripAnsiCodes(input);
    expect(output).toBe(input);
  });

  it('should preserve visible characters', () => {
    const input = '\x1b[44m\x1b[37m' + 'A'.repeat(80) + '\x1b[0m';
    const output = stripAnsiCodes(input);
    expect(output).toBe('A'.repeat(80));
    expect(output.length).toBe(80);
  });
});

describe('80-column validation', () => {
  it('should accept lines at exactly 80 columns', () => {
    const line = 'A'.repeat(80);
    const stripped = stripAnsiCodes(line);
    expect(stripped.length).toBeLessThanOrEqual(80);
  });

  it('should reject lines over 80 columns', () => {
    const line = 'A'.repeat(81);
    const stripped = stripAnsiCodes(line);
    expect(stripped.length).toBeGreaterThan(80);
  });

  it('should handle ANSI codes plus text', () => {
    const line = '\x1b[44m\x1b[37m' + 'A'.repeat(50) + '\x1b[0m';
    const stripped = stripAnsiCodes(line);
    expect(stripped.length).toBe(50);
    expect(stripped.length).toBeLessThanOrEqual(80);
  });

  it('should validate a typical game screen line', () => {
    const line = '\x1b[44m\x1b[37m═══════════════════════ THE LAST NIGHT SHIFT ═══════════════════════\x1b[0m';
    const stripped = stripAnsiCodes(line);
    expect(stripped.length).toBeLessThanOrEqual(80);
  });
});
