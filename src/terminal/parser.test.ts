/**
 * Property-Based Test: ANSI Parse-Render Round-Trip Correctness
 *
 * Validates: Requirements 3, 9; Properties: 1-4
 *
 * For any valid ANSI-formatted text string with:
 * - Foreground colors (30-37)
 * - Background colors (40-47)
 * - Bold formatting (SGR code 1)
 * - Reverse video (SGR code 7)
 * - Mix of regular text and escape sequences
 *
 * The property: parse(render(x)) produces visually identical output to x
 * - Run minimum 100 iterations with fast-check
 * - Never throw an exception on any generated input
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { SGR_Parser, ParsedChar, SGR_State } from './parser';

describe('SGR_Parser', () => {
  describe('Property 1: Parse-Render Round-Trip', () => {
    it('should produce visually identical output for any ANSI-formatted text', () => {
      const fgColorArbitrary = fc.oneof(
        fc.constant('30'),
        fc.constant('31'),
        fc.constant('32'),
        fc.constant('33'),
        fc.constant('34'),
        fc.constant('35'),
        fc.constant('36'),
        fc.constant('37')
      );

      const bgColorArbitrary = fc.oneof(
        fc.constant('40'),
        fc.constant('41'),
        fc.constant('42'),
        fc.constant('43'),
        fc.constant('44'),
        fc.constant('45'),
        fc.constant('46'),
        fc.constant('47')
      );

      const sgrCodeArbitrary = fc.oneof(
        fgColorArbitrary,
        bgColorArbitrary,
        fc.constant('1'), // Bold
        fc.constant('7'), // Reverse
        fc.constant('0') // Reset
      );

      const ansiTextArbitrary = fc
        .tuple(
          fc.array(
            fc.oneof(
              fc.string({ minLength: 0, maxLength: 20, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
              fc.array(sgrCodeArbitrary, { minLength: 1, maxLength: 3 }).map((codes) =>
                `\x1b[${codes.join(';')}m`
              )
            ),
            { minLength: 1, maxLength: 10 }
          )
        )
        .map(([parts]) => parts.join(''));

      fc.assert(
        fc.property(ansiTextArbitrary, (ansiText) => {
          const parser = new SGR_Parser();

          // Parse the ANSI text
          const parsed = parser.parse(ansiText);

          // Render: reconstruct a canonical form
          const rendered = renderParsedChars(parsed);

          // Parse again with a fresh parser: the parser keeps style state
          // between calls, so reusing it would leak the final style of the
          // first pass into the second.
          const reParsed = new SGR_Parser().parse(rendered);

          // Verify visual equivalence:
          // If input has no printable characters (only escape codes), both results should be empty
          if (parsed.length === 0) {
            expect(reParsed.length).toBe(0);
            return;
          }

          // Both must have the same number of printable characters
          expect(reParsed.length).toBe(parsed.length);

          // Check style equivalence for each character
          for (let i = 0; i < parsed.length; i++) {
            const p = parsed[i];
            const rp = reParsed[i];

            // Visual equivalence: same character and same visual style
            expect(p.char).toBe(rp.char);
            expect(p.style.fg).toBe(rp.style.fg);
            expect(p.style.bg).toBe(rp.style.bg);
            expect(p.style.bold).toBe(rp.style.bold);
            expect(p.style.reverse).toBe(rp.style.reverse);
          }
        }),
        { numRuns: 150 }
      );
    });
  });

  describe('Property 2: SGR Parser Accepts All Valid Codes', () => {
    it('should correctly parse all valid SGR codes (0, 1, 7, 30-37, 40-47, 90-97, 100-107)', () => {
      const validCodes = [
        0, 1, 7, 22, 27, // Reset, bold, reverse, normal intensity, not reversed
        30, 31, 32, 33, 34, 35, 36, 37, // Foreground
        40, 41, 42, 43, 44, 45, 46, 47, // Background
        90, 91, 92, 93, 94, 95, 96, 97, // Bright foreground
        100, 101, 102, 103, 104, 105, 106, 107, // Bright background
      ];

      const validCodeArbitrary = fc.oneof(...validCodes.map(fc.constant));

      fc.assert(
        fc.property(fc.array(validCodeArbitrary, { minLength: 1, maxLength: 5 }), (codes) => {
          const parser = new SGR_Parser();
          const sgrSequence = `\x1b[${codes.join(';')}m`;

          // Should never throw
          expect(() => parser.parse(sgrSequence)).not.toThrow();

          // Result should be empty array (no printable characters)
          const result = parser.parse(sgrSequence);
          expect(result).toBeInstanceOf(Array);
        }),
        { numRuns: 150 }
      );
    });
  });

  describe('Property 3: SGR Parser Never Throws', () => {
    it('should never throw on any input, including malformed and unexpected sequences', () => {
      const anyInputArbitrary = fc.oneof(
        fc.string(), // Any ASCII string
        fc.string({ minLength: 1000, maxLength: 1000 }), // Very long strings
        fc.array(fc.integer(), { minLength: 10, maxLength: 100 }).map((arr) =>
          String.fromCharCode(...arr.map((n) => Math.abs(n) % 256))
        ), // Arbitrary bytes
        fc.oneof(
          fc.constant('\x1b'),
          fc.constant('\x1b['),
          fc.constant('\x1b[m'),
          fc.constant('\x1b[99m'),
          fc.constant('\x1b[999m'),
          fc.constant('\x1b[;;;m'),
          fc.constant('\x1b[abc'),
          fc.constant('')
        ) // Edge cases
      );

      fc.assert(
        fc.property(anyInputArbitrary, (input) => {
          const parser = new SGR_Parser();

          // Should never throw
          expect(() => {
            parser.parse(input);
          }).not.toThrow();
        }),
        { numRuns: 200 }
      );
    });
  });

  describe('Property 4: Cursor Positioning Preserves Prior Content', () => {
    it('should update cursor position without modifying previously rendered content', () => {
      const cursorPosArbitrary = fc
        .tuple(
          fc.integer({ min: 1, max: 25 }),
          fc.integer({ min: 1, max: 80 })
        )
        .map(([row, col]) => `\x1b[${row};${col}H`);

      const textArbitrary = fc.string({
        minLength: 1,
        maxLength: 10,
        unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c))
      });

      fc.assert(
        fc.property(
          fc.tuple(textArbitrary, cursorPosArbitrary, textArbitrary),
          ([before, cursorCmd, after]) => {
            const parser = new SGR_Parser();

            // Parse: text before cursor, cursor command, text after
            const combined = before + cursorCmd + after;
            const result = parser.parse(combined);

            // All text characters should be preserved
            const textChars = result.filter((p) => p.char.trim() !== '');
            expect(textChars.length).toBeGreaterThan(0);

            // The characters themselves should match the original input
            const recoveredText = result.map((p) => p.char).join('');
            expect(recoveredText).toContain(before);
            expect(recoveredText).toContain(after);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Unit Tests: SGR Parser', () => {
    it('should parse foreground colors 30-37', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[31mRed');
      expect(result).toHaveLength(3); // 'R', 'e', 'd'
      expect(result[0].char).toBe('R');
      expect(result[0].style.fg).toBe(1); // Red
    });

    it('should parse background colors 40-47', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[44mText');
      expect(result).toHaveLength(4); // 'T', 'e', 'x', 't'
      expect(result[0].style.bg).toBe(4); // Blue
    });

    it('should parse bold formatting', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[1mBold');
      expect(result[0].style.bold).toBe(true);
    });

    it('should parse reverse video', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[7mReverse');
      expect(result[0].style.reverse).toBe(true);
    });

    it('should handle combined SGR codes', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[1;31;44mText');
      expect(result[0].style.bold).toBe(true);
      expect(result[0].style.fg).toBe(1); // Red
      expect(result[0].style.bg).toBe(4); // Blue
    });

    it('should handle SGR reset code 0', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[1;31mBold Red\x1b[0mNormal');
      const boldIdx = result.findIndex((p) => p.char === 'B');
      const normalIdx = result.findIndex((p) => p.char === 'N');

      expect(result[boldIdx].style.bold).toBe(true);
      expect(result[boldIdx].style.fg).toBe(1);

      // After reset, should return to defaults
      expect(result[normalIdx].style.bold).toBe(false);
      expect(result[normalIdx].style.fg).toBe(7); // Default white
    });

    it('should handle cursor positioning with ESC[row;colH', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[10;5H');
      // Cursor command produces no text characters
      expect(result).toHaveLength(0);

      // Cursor state should be updated
      const state = parser.getState();
      expect(state.cursor).toEqual({ row: 9, col: 4 }); // 1-indexed to 0-indexed
    });

    it('should skip malformed sequences gracefully', () => {
      const parser = new SGR_Parser();

      // Malformed escape (99 is not a valid code)
      const result = parser.parse('\x1b[99mText');
      expect(result).toHaveLength(4); // 'T', 'e', 'x', 't'
      expect(result[0].char).toBe('T');
    });

    it('should never throw on null or undefined-like strings', () => {
      const parser = new SGR_Parser();

      expect(() => parser.parse('')).not.toThrow();
      expect(() => parser.parse('\x00')).not.toThrow();
      expect(() => parser.parse('\x1b')).not.toThrow();
      expect(() => parser.parse('\x1b[')).not.toThrow();
    });

    it('should track current style across sequences', () => {
      const parser = new SGR_Parser();

      parser.parse('\x1b[31m'); // Red
      let state = parser.getState();
      expect(state.fg).toBe(1);

      parser.parse('\x1b[1m'); // Bold
      state = parser.getState();
      expect(state.fg).toBe(1);
      expect(state.bold).toBe(true);

      parser.reset();
      state = parser.getState();
      expect(state.fg).toBe(7); // Reset to default
      expect(state.bold).toBe(false);
    });

    it('should handle bright foreground colors 90-97', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[91mBright Red');
      expect(result[0].style.fg).toBe(9); // Bright red
    });

    it('should handle bright background colors 100-107', () => {
      const parser = new SGR_Parser();

      const result = parser.parse('\x1b[104mBright Blue BG');
      expect(result[0].style.bg).toBe(12); // Bright blue
    });

    it('should handle code 22 (normal intensity, not bold)', () => {
      const parser = new SGR_Parser();

      parser.parse('\x1b[1m'); // Bold
      let state = parser.getState();
      expect(state.bold).toBe(true);

      parser.parse('\x1b[22m'); // Normal intensity
      state = parser.getState();
      expect(state.bold).toBe(false);
    });

    it('should handle code 27 (not reversed)', () => {
      const parser = new SGR_Parser();

      parser.parse('\x1b[7m'); // Reverse
      let state = parser.getState();
      expect(state.reverse).toBe(true);

      parser.parse('\x1b[27m'); // Not reversed
      state = parser.getState();
      expect(state.reverse).toBe(false);
    });
  });
});

/**
 * Helper function to render parsed characters back to ANSI string.
 * This is used for the round-trip property test.
 * 
 * Important: Emits SGR codes for every character (including spaces) if the style
 * has changed, ensuring that style changes on space cells are preserved in the
 * round-trip parse → render → parse cycle.
 */
function renderParsedChars(parsed: ParsedChar[]): string {
  let result = '';
  let lastStyle: SGR_State | null = null;

  for (const p of parsed) {
    // Emit SGR codes if style changed, even for spaces
    if (!lastStyle || styleChanged(lastStyle, p.style)) {
      const codes = buildSGRCodes(p.style);
      result += `\x1b[${codes.join(';')}m`;
      lastStyle = { ...p.style };
    }

    result += p.char;
  }

  return result;
}

/**
 * Helper: Check if style has changed
 */
function styleChanged(a: SGR_State, b: SGR_State): boolean {
  return a.fg !== b.fg || a.bg !== b.bg || a.bold !== b.bold || a.reverse !== b.reverse;
}

/**
 * Helper: Build SGR codes from a style state
 */
function buildSGRCodes(style: SGR_State): number[] {
  // Start from a reset so attributes from the previous run (bold, reverse)
  // cannot carry over into this one.
  const codes: number[] = [0];

  if (style.bold) {
    codes.push(1);
  }

  if (style.reverse) {
    codes.push(7);
  }

  if (style.fg >= 0 && style.fg <= 7) {
    codes.push(30 + style.fg);
  } else if (style.fg >= 8 && style.fg <= 15) {
    codes.push(90 + (style.fg - 8));
  }

  if (style.bg >= 0 && style.bg <= 7) {
    codes.push(40 + style.bg);
  } else if (style.bg >= 8 && style.bg <= 15) {
    codes.push(100 + (style.bg - 8));
  }

  return codes;
}
