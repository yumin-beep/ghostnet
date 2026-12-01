/**
 * Tests for plain text conversion and ANSI stripping
 * Validates accessibility mode and content validation
 */

import { describe, it, expect } from 'vitest';
import { stripANSI, parsedCharsToPlainText, measureLineWidth, validateLineWidths } from './text-converter';
import { SGR_Parser, ParsedChar } from './parser';

describe('Text Converter: stripANSI', () => {
  it('should remove SGR color codes', () => {
    const ansi = '\x1b[31mRed Text\x1b[0m';
    expect(stripANSI(ansi)).toBe('Red Text');
  });

  it('should remove SGR style codes (bold, reverse)', () => {
    const ansi = '\x1b[1mBold\x1b[0m \x1b[7mReverse\x1b[0m';
    expect(stripANSI(ansi)).toBe('Bold Reverse');
  });

  it('should remove cursor positioning codes', () => {
    const ansi = '\x1b[10;5HText';
    expect(stripANSI(ansi)).toBe('Text');
  });

  it('should handle combined codes', () => {
    const ansi = '\x1b[1;31;44mBold Red on Blue\x1b[0m';
    expect(stripANSI(ansi)).toBe('Bold Red on Blue');
  });

  it('should leave plain text unchanged', () => {
    const plain = 'Hello, world!';
    expect(stripANSI(plain)).toBe('Hello, world!');
  });

  it('should handle newlines', () => {
    const ansi = 'Line 1\n\x1b[31mRed Line 2\x1b[0m\nLine 3';
    expect(stripANSI(ansi)).toBe('Line 1\nRed Line 2\nLine 3');
  });

  it('should handle empty strings', () => {
    expect(stripANSI('')).toBe('');
    expect(stripANSI('\x1b[31m\x1b[0m')).toBe('');
  });

  it('should handle multiple escape sequences in a row', () => {
    const ansi = '\x1b[1m\x1b[31m\x1b[44mText';
    expect(stripANSI(ansi)).toBe('Text');
  });

  it('should handle malformed codes gracefully', () => {
    const ansi = '\x1b[Text\x1b[99mMore';
    expect(stripANSI(ansi)).toContain('Text');
    expect(stripANSI(ansi)).toContain('More');
  });
});

describe('Text Converter: measureLineWidth', () => {
  it('should measure width of plain text', () => {
    expect(measureLineWidth('Hello')).toBe(5);
  });

  it('should measure width ignoring ANSI codes', () => {
    expect(measureLineWidth('\x1b[31mHello\x1b[0m')).toBe(5);
  });

  it('should handle empty lines', () => {
    expect(measureLineWidth('')).toBe(0);
  });

  it('should handle spaces', () => {
    expect(measureLineWidth('  Hello  ')).toBe(9);
  });

  it('should validate 80-column standard', () => {
    const line80 = 'x'.repeat(80);
    expect(measureLineWidth(line80)).toBe(80);

    const line81 = 'x'.repeat(81);
    expect(measureLineWidth(line81)).toBe(81);
  });

  it('should handle mixed content', () => {
    const line = '\x1b[1mBold\x1b[0m \x1b[31mRed\x1b[0m Text';
    expect(measureLineWidth(line)).toBe('Bold Red Text'.length);
  });
});

describe('Text Converter: validateLineWidths', () => {
  it('should validate lines within width limit', () => {
    const result = validateLineWidths('Line 1\nLine 2\nLine 3', 80);
    expect(result.valid).toBe(true);
    expect(result.violations).toHaveLength(0);
  });

  it('should detect lines exceeding width limit', () => {
    const longLine = 'x'.repeat(85);
    const result = validateLineWidths(longLine, 80);
    expect(result.valid).toBe(false);
    expect(result.violations).toContain(0);
  });

  it('should identify violation line numbers', () => {
    const text = 'Line 1\n' + 'x'.repeat(85) + '\nLine 3';
    const result = validateLineWidths(text, 80);
    expect(result.violations).toContain(1);
    expect(result.violations).not.toContain(0);
  });

  it('should handle multiple violations', () => {
    const text = 'x'.repeat(85) + '\nOK\n' + 'y'.repeat(90);
    const result = validateLineWidths(text, 80);
    expect(result.violations.length).toBe(2);
  });

  it('should ignore ANSI codes in width calculation', () => {
    const line = '\x1b[1m' + 'x'.repeat(80) + '\x1b[0m';
    const result = validateLineWidths(line, 80);
    expect(result.valid).toBe(true);
  });

  it('should use 80 as default max width', () => {
    const line = 'x'.repeat(85);
    const result = validateLineWidths(line);
    expect(result.valid).toBe(false);
  });

  it('should handle custom max width', () => {
    const line = 'x'.repeat(50);
    const result = validateLineWidths(line, 40);
    expect(result.valid).toBe(false);
  });
});

describe('Text Converter: parsedCharsToPlainText', () => {
  it('should convert parsed chars to plain text', () => {
    const parser = new SGR_Parser();
    const parsed = parser.parse('\x1b[31mHello\x1b[0m World');
    const text = parsedCharsToPlainText(parsed);
    expect(text).toBe('Hello World');
  });

  it('should preserve character order', () => {
    const parser = new SGR_Parser();
    const parsed = parser.parse('A B C');
    const text = parsedCharsToPlainText(parsed);
    expect(text).toBe('A B C');
  });

  it('should handle empty parsed array', () => {
    const parsed: ParsedChar[] = [];
    const text = parsedCharsToPlainText(parsed);
    expect(text).toBe('');
  });

  it('should handle spaces and special chars', () => {
    const parser = new SGR_Parser();
    const parsed = parser.parse('  [Test]  ');
    const text = parsedCharsToPlainText(parsed);
    expect(text).toBe('  [Test]  ');
  });
});

describe('Text Converter: Integration', () => {
  it('should round-trip: ANSI → plain → validate', () => {
    const ansi = '\x1b[44m\x1b[37m' + 'x'.repeat(70) + '\x1b[0m';
    const plain = stripANSI(ansi);
    const result = validateLineWidths(plain, 80);
    
    expect(result.valid).toBe(true);
  });

  it('should detect overlong lines after ANSI stripping', () => {
    const ansi = '\x1b[1m' + 'x'.repeat(90) + '\x1b[0m';
    const plain = stripANSI(ansi);
    const result = validateLineWidths(plain, 80);
    
    expect(result.valid).toBe(false);
  });

  it('should validate GhostNet board content', () => {
    const boardContent = `\x1b[0m\x1b[44m\x1b[37m\x1b[1m[Free Board]\x1b[0m\x1b[44m\x1b[37m
\x1b[1m Post  Author        Subject\x1b[0m\x1b[44m\x1b[37m
\x1b[1m──────────────────────────────────────────────────────────────────────────\x1b[0m\x1b[44m\x1b[37m
\x1b[1m 1\x1b[0m\x1b[44m\x1b[37m     Ghost          The last post
[1-9] Read post  [P] Previous  [W] Write post`;

    const result = validateLineWidths(boardContent, 80);
    expect(result.valid).toBe(true);
  });
});
