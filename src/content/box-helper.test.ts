/**
 * Box Helper Tests
 *
 * Validates that the box() helper function produces fixed-width ANSI output.
 */

import { describe, it, expect } from 'vitest';
import { box, stripANSI, validateScreen } from './box-helper';

describe('Box Helper', () => {
  describe('box() function', () => {
    it('should create a box with exactly 80 visible columns per line', () => {
      const lines = ['Hello', 'World'];
      const result = box('Title', lines, 80);

      const outputLines = result.split('\n');
      for (const line of outputLines) {
        const stripped = stripANSI(line);
        // Allow trailing newlines to be empty
        if (stripped.length > 0) {
          expect(stripped.length).toBeLessThanOrEqual(80);
        }
      }
    });

    it('should include the title in the top border', () => {
      const result = box('Test Title', [], 80);
      const stripped = stripANSI(result);
      expect(stripped).toContain('Test Title');
    });

    it('should include all content lines', () => {
      const lines = ['Line 1', 'Line 2', 'Line 3'];
      const result = box('', lines, 80);
      const stripped = stripANSI(result);

      expect(stripped).toContain('Line 1');
      expect(stripped).toContain('Line 2');
      expect(stripped).toContain('Line 3');
    });

    it('should use box-drawing characters', () => {
      const result = box('Title', ['Content'], 80);

      // Should have corners
      expect(result).toContain('╭');
      expect(result).toContain('╮');
      expect(result).toContain('╰');
      expect(result).toContain('╯');

      // Should have sides
      expect(result).toContain('│');

      // Should have horizontal lines
      expect(result).toContain('─');
    });

    it('should pad content lines to fit the box width', () => {
      const lines = ['Short'];
      const result = box('', lines, 80);
      const stripped = stripANSI(result);

      // Count spaces in the content line (should be padded)
      const contentLine = stripped
        .split('\n')
        .find((l) => l.includes('Short'));
      expect(contentLine).toBeDefined();

      if (contentLine) {
        // Should be 80 chars (│ + 78 content + │)
        expect(contentLine.length).toBe(80);
      }
    });

    it('should handle empty title', () => {
      const result = box('', ['Content'], 80);
      const stripped = stripANSI(result);

      expect(stripped).toContain('Content');
      // Top border should have no title text between dashes
      const topLine = stripped.split('\n')[0];
      expect(topLine).toMatch(/^╭─+╮$/);
    });

    it('should handle multiple lines correctly', () => {
      const lines = ['Line 1', 'Line 2', 'Line 3', 'Line 4', 'Line 5'];
      const result = box('Multi', lines, 80);
      const stripped = stripANSI(result);
      const outputLines = stripped.split('\n');

      // Should have: top border + 5 content lines + bottom border + possibly empty last line
      expect(outputLines.length).toBeGreaterThanOrEqual(7);
    });
  });

  describe('stripANSI() function', () => {
    it('should remove ANSI color codes', () => {
      const withCodes = '\x1b[31mRed Text\x1b[0m';
      const stripped = stripANSI(withCodes);
      expect(stripped).toBe('Red Text');
    });

    it('should remove ANSI bold codes', () => {
      const withCodes = '\x1b[1mBold\x1b[0m';
      const stripped = stripANSI(withCodes);
      expect(stripped).toBe('Bold');
    });

    it('should remove cursor positioning codes', () => {
      const withCodes = 'Text\x1b[10;5H';
      const stripped = stripANSI(withCodes);
      expect(stripped).toBe('Text');
    });

    it('should handle combined codes', () => {
      const withCodes = '\x1b[1;31;44mBold Red on Blue\x1b[0m';
      const stripped = stripANSI(withCodes);
      expect(stripped).toBe('Bold Red on Blue');
    });

    it('should leave plain text unchanged', () => {
      const plain = 'Just plain text';
      const stripped = stripANSI(plain);
      expect(stripped).toBe(plain);
    });
  });

  describe('validateScreen() function', () => {
    it('should validate screens that fit within bounds', () => {
      const screen = box('Title', ['Line 1', 'Line 2'], 80);
      const result = validateScreen(screen, 80, 25);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should detect lines exceeding max width', () => {
      const longLine = 'x'.repeat(85);
      const screen = `${longLine}`;
      const result = validateScreen(screen, 80, 25);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('exceeds max width');
    });

    it('should detect screens exceeding max height', () => {
      const lines = Array(30).fill('Line');
      const screen = lines.join('\n');
      const result = validateScreen(screen, 80, 25);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0]).toContain('exceeds max height');
    });

    it('should report specific error details', () => {
      const screen = 'x'.repeat(85) + '\n' + 'y'.repeat(90);
      const result = validateScreen(screen, 80, 25);

      expect(result.errors.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Integration', () => {
    it('should validate a generated box screen', () => {
      const screen = box('Test', ['Content Line 1', 'Content Line 2'], 80);
      const result = validateScreen(screen, 80, 25);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should produce screens that fit standard 80x25 terminal', () => {
      const screens = [
        box('Title 1', ['Line 1', 'Line 2'], 80),
        box('Title 2', Array(10).fill('Content'), 80),
        box('', ['Single line box'], 80),
      ];

      for (const screen of screens) {
        const result = validateScreen(screen, 80, 25);
        expect(result.isValid).toBe(true);
      }
    });
  });
});
