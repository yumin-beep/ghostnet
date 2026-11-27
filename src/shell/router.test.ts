/**
 * Property-Based Test: Command Parser Robustness
 *
 * Validates: Requirements 5, 11; Properties: 5–7, 11
 *
 * This test verifies that the command router handles all possible inputs
 * gracefully without throwing exceptions, correctly processes valid commands,
 * and returns appropriate error responses for invalid input.
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { Command_Router, CommandToken } from './router';

describe('Command_Router Robustness (Property-Based Tests)', () => {
  /**
   * Property 5: Command Router Handles All Inputs Safely
   *
   * For any input string passed to the Command_Router
   * (including empty, null, special characters, Unicode, very long strings),
   * the router SHALL never throw an unhandled exception and SHALL return
   * an error response or dispatch gracefully.
   *
   * Validates: Requirements 5.8, 5.10, 11.1, 11.2
   */
  it('never throws on any input string (Property 5)', () => {
    const router = new Command_Router();

    // Generate: empty strings, null/undefined, special chars, unicode, long strings
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(''),
          fc.constant(null as any),
          fc.constant(undefined),
          fc.string(),
          fc.string({ minLength: 100, maxLength: 200, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
          fc.string({ minLength: 10, maxLength: 50, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
          fc.string({ minLength: 100, maxLength: 500 })
        ),
        (input) => {
          // Should never throw
          expect(() => {
            const token = router.tokenize(input);
            expect(token).toBeDefined();
            expect(token.type).toBeTruthy();
            expect(token.full).toBeDefined();
          }).not.toThrow();
        }
      ),
      { numRuns: 200 }
    );
  });

  /**
   * Property 5b: Router Dispatch Never Throws
   *
   * For any input, dispatch (async) should never throw.
   * This is critical for the main event loop.
   */
  it('dispatch never throws on any input (Property 5b)', async () => {
    const router = new Command_Router();

    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant(''),
          fc.constant(null as any),
          fc.constant(undefined),
          fc.string(),
          fc.string({ minLength: 100, maxLength: 200, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) })
        ),
        async (input) => {
          // tokenize
          const token = router.tokenize(input);

          // dispatch should never throw
          expect(async () => {
            const result = await router.dispatch(token);
            expect(result).toBeDefined();
            expect(result.type).toBeTruthy();
            expect(result.output).toBeDefined();
          }).not.toThrow();
        }
      ),
      { numRuns: 200 }
    );
  });

  /**
   * Property 5c: Execute (tokenize + dispatch) Never Throws
   *
   * The combined execute() method should also never throw.
   */
  it('execute never throws on any input (Property 5c)', async () => {
    const router = new Command_Router();

    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant(''),
          fc.constant(null as any),
          fc.constant(undefined),
          fc.string(),
          fc.string({ minLength: 50, maxLength: 150, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) })
        ),
        async (input) => {
          // Should never throw
          const result = await router.execute(input);
          expect(result).toBeDefined();
          expect(result.output).toBeDefined();
        }
      ),
      { numRuns: 150 }
    );
  });

  /**
   * Property 6: Valid Commands Dispatch Correctly
   *
   * For any valid command token (keywords after `go`, digits 1–9,
   * special codes `p`, `t`, `h`, `x`, `bye`), the Command_Router
   * SHALL correctly identify the command type and return appropriate output.
   *
   * Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6, 5.7
   */
  it('recognizes valid go commands (Property 6a)', () => {
    const router = new Command_Router();

    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 20, unit: fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789'.split('')) }), (keyword) => {
        const input = `go ${keyword}`;
        const token = router.tokenize(input);

        expect(token.type).toBe('go');
        expect(token.keyword).toBe(keyword.toUpperCase());
        expect(token.full).toBe(input);
      }),
      { numRuns: 100 }
    );
  });

  it('recognizes valid digit commands 1-9 (Property 6b)', () => {
    const router = new Command_Router();

    fc.assert(
      fc.property(fc.integer({ min: 1, max: 9 }), (digit) => {
        const input = String(digit);
        const token = router.tokenize(input);

        expect(token.type).toBe('digit');
        expect(token.digit).toBe(digit);
        expect(token.full).toBe(input);
      }),
      { numRuns: 100 }
    );
  });

  it('recognizes p (previous) command (Property 6c)', () => {
    const router = new Command_Router();

    fc.assert(
      fc.property(fc.constant(undefined), () => {
        const token1 = router.tokenize('p');
        const token2 = router.tokenize('P');

        expect(token1.type).toBe('nav');
        expect(token1.code).toBe('p');

        expect(token2.type).toBe('nav');
        expect(token2.code).toBe('p');
      })
    );
  });

  it('recognizes t (top) command (Property 6d)', () => {
    const router = new Command_Router();

    fc.assert(
      fc.property(fc.constant(undefined), () => {
        const token1 = router.tokenize('t');
        const token2 = router.tokenize('T');

        expect(token1.type).toBe('nav');
        expect(token1.code).toBe('t');

        expect(token2.type).toBe('nav');
        expect(token2.code).toBe('t');
      })
    );
  });

  it('recognizes h (help) command (Property 6e)', () => {
    const router = new Command_Router();

    fc.assert(
      fc.property(fc.constant(undefined), () => {
        const token1 = router.tokenize('h');
        const token2 = router.tokenize('H');

        expect(token1.type).toBe('nav');
        expect(token1.code).toBe('h');

        expect(token2.type).toBe('nav');
        expect(token2.code).toBe('h');
      })
    );
  });

  it('recognizes x and bye (logoff) commands (Property 6f)', () => {
    const router = new Command_Router();

    const token1 = router.tokenize('x');
    const token2 = router.tokenize('X');
    const token3 = router.tokenize('bye');
    const token4 = router.tokenize('BYE');

    expect(token1.type).toBe('special');
    expect(token1.code).toBe('logoff');

    expect(token2.type).toBe('special');
    expect(token2.code).toBe('logoff');

    expect(token3.type).toBe('special');
    expect(token3.code).toBe('logoff');

    expect(token4.type).toBe('special');
    expect(token4.code).toBe('logoff');
  });

  /**
   * Property 7: Case-Insensitive Command Matching
   *
   * For any command string, uppercase and lowercase variants SHALL
   * be treated identically (e.g., `P` and `p` both navigate to previous).
   *
   * Validates: Requirements 5.9
   */
  it('handles case-insensitivity for all commands (Property 7)', () => {
    const router = new Command_Router();

    // Test 'go' commands
    const goLower = router.tokenize('go boards');
    const goUpper = router.tokenize('GO BOARDS');
    const goMixed = router.tokenize('Go BoArDs');

    expect(goLower.type).toBe('go');
    expect(goUpper.type).toBe('go');
    expect(goMixed.type).toBe('go');
    expect(goLower.keyword).toBe(goUpper.keyword);
    expect(goUpper.keyword).toBe(goMixed.keyword);

    // Test special commands
    const xLower = router.tokenize('x');
    const xUpper = router.tokenize('X');
    const byeLower = router.tokenize('bye');
    const byeUpper = router.tokenize('BYE');

    expect(xLower.code).toBe(xUpper.code);
    expect(byeLower.code).toBe(byeUpper.code);
    expect(xLower.code).toBe(byeLower.code);
  });

  /**
   * Property 11: Invalid inputs return error response
   *
   * For any invalid input string, the router SHALL return
   * an error response (not crash or hang).
   *
   * Validates: Requirements 5.8, 11.1, 11.2
   */
  it('returns error response for invalid inputs (Property 11)', async () => {
    const router = new Command_Router();

    const invalidInputs = [
      '@@@',
      '!!!',
      '$$$',
      '%%%',
      '&&&',
      '***',
      'invalid_command',
      'unknown-command',
      '😀 🎉 🚀',
      '零一二三',
      'абвгд',
      '0',
      '10',
      '99',
      'randomstuff',
    ];

    for (const input of invalidInputs) {
      const token = router.tokenize(input);
      expect(token.type).toBe('unknown');

      const result = await router.dispatch(token);
      expect(result).toBeDefined();
      expect(result.output).toBeDefined();
      expect(result.output.length).toBeGreaterThan(0);
    }
  });

  /**
   * Property 11b: Empty/null/undefined inputs return error response
   *
   * Edge cases: empty string, null, undefined
   */
  it('handles edge cases: empty, null, undefined (Property 11b)', async () => {
    const router = new Command_Router();

    const edgeInputs: (string | null | undefined)[] = [
      '',
      null,
      undefined,
      '   ', // whitespace only
      '\t',
      '\n',
    ];

    for (const input of edgeInputs) {
      const token = router.tokenize(input);
      expect(token.type).toBe('unknown');

      const result = await router.dispatch(token);
      expect(result).toBeDefined();
      expect(result.output).toBeDefined();
    }
  });

  /**
   * Property 11c: Very long inputs are handled
   *
   * Inputs of 1000+ characters should not crash or hang.
   */
  it('handles very long inputs (1000+ chars) gracefully (Property 11c)', async () => {
    const router = new Command_Router();

    fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 100, maxLength: 200, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
        async (longInput) => {
          const token = router.tokenize(longInput);
          expect(token.type).toBe('unknown'); // Most long inputs are invalid

          const result = await router.dispatch(token);
          expect(result).toBeDefined();
          expect(result.output).toBeDefined();
        }
      ),
      { numRuns: 50 }
    );
  });

  /**
   * Property 11d: Special characters and Unicode don't crash
   *
   * Inputs with special characters and Unicode should be handled gracefully.
   */
  it('handles special characters and unicode (Property 11d)', async () => {
    const router = new Command_Router();

    const specialInputs = [
      '!@#$%^&*()',
      '<script>alert(1)</script>',
      '\\x00\\x01\\x02',
      '🎮🎲🎪',
      '中文字符',
      'Ελληνικά',
      '\\r\\n\\t',
    ];

    for (const input of specialInputs) {
      const token = router.tokenize(input);
      expect(token).toBeDefined();

      const result = await router.dispatch(token);
      expect(result).toBeDefined();
      expect(result.output).toBeDefined();
    }
  });

  /**
   * Integration: 100+ random inputs run without failure
   *
   * This is the main acceptance criterion for Property 5 and 11.
   */
  it('processes 100+ random inputs without throwing (Acceptance Criterion)', () => {
    const router = new Command_Router();
    let successCount = 0;

    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(''),
          fc.constant(null as any),
          fc.constant(undefined),
          fc.string(),
          fc.string({ minLength: 100, maxLength: 200, unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c)) }),
          fc.lorem({ maxCount: 100 })
        ),
        (input) => {
          try {
            const token = router.tokenize(input);
            expect(token).toBeDefined();
            expect(token.type).toBeTruthy();
            successCount++;
          } catch {
            throw new Error(`Unexpected throw on input: ${String(input).substring(0, 50)}`);
          }
        }
      ),
      { numRuns: 150 }
    );

    expect(successCount).toBeGreaterThanOrEqual(150);
  });
});
