/**
 * Sysop Generator Tests
 *
 * Property-based testing using fast-check.
 * Requirement 3: Sysop Ghost Reply Generation
 * Property: For any UTF-8 user input, reply is non-empty English ≤ 160 characters
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { Sysop_Generator } from './sysop-generator';
import { Session_Context_Manager } from './chat-models';

describe('Sysop_Generator - Property-Based Tests (Requirement 3)', () => {
  /**
   * Property 3.1: For any UTF-8 input string, reply is non-empty English ≤ 160 characters
   * Requirement: 8.5–8.7
   */
  it('should always generate non-empty English reply ≤ 160 chars (Property 3.1)', () => {
    const utf8StringArbitrary = fc.string({ minLength: 0, maxLength: 500 });

    const property = (input: string) => {
      const reply = Sysop_Generator.generateReply(input);

      // Check non-empty
      expect(reply).toBeTruthy();
      expect(reply.trim().length).toBeGreaterThan(0);

      // Check length ≤ 160
      expect(reply.length).toBeLessThanOrEqual(160);

      // Check English only (ASCII + basic punctuation, no Hangul)
      expect(/[\uAC00-\uD7AF]/.test(reply)).toBe(false);

      // Check validation passes
      const validation = Sysop_Generator.validateReply(reply);
      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);

      return true;
    };

    fc.assert(fc.property(utf8StringArbitrary, property), { numRuns: 100 });
  });

  /**
   * Property 3.2: Reply generation with session context.
   * When session context is provided, reply may reference it.
   */
  it('should generate valid replies with session context (Property 3.2)', () => {
    const utf8StringArbitrary = fc.string({ minLength: 0, maxLength: 500 });

    const property = (input: string) => {
      const ctx = Session_Context_Manager.createContext();

      // Add some context
      Session_Context_Manager.recordBoardVisit(ctx, 'Free');
      Session_Context_Manager.recordBoardVisit(ctx, 'Humor');

      const reply = Sysop_Generator.generateReply(input, ctx);

      // All validation should pass
      const validation = Sysop_Generator.validateReply(reply);
      expect(validation.valid).toBe(true);

      return true;
    };

    fc.assert(fc.property(utf8StringArbitrary, property), { numRuns: 100 });
  });

  /**
   * Property 3.3: Edge cases - empty input, special characters, Hangul.
   */
  it('should handle edge case inputs gracefully (Property 3.3)', () => {
    const edgeCases = [
      '',
      ' ',
      '\n\n\n',
      '!!!???',
      'مرحبا', // Arabic
      '你好', // Chinese
      '한국어', // Hangul - should NOT appear in reply
      '12345',
      'a'.repeat(500),
    ];

    for (const input of edgeCases) {
      const reply = Sysop_Generator.generateReply(input);

      expect(reply).toBeTruthy();
      expect(reply.trim().length).toBeGreaterThan(0);
      expect(reply.length).toBeLessThanOrEqual(160);
      expect(/[\uAC00-\uD7AF]/.test(reply)).toBe(false);

      const validation = Sysop_Generator.validateReply(reply);
      expect(validation.valid).toBe(true);
    }
  });

  /**
   * Property 3.4: Reply consistency - same input may produce different replies
   * but all are valid.
   */
  it('should produce consistent valid replies for repeated inputs (Property 3.4)', () => {
    const input = 'Tell me about the network';
    const replies = new Set<string>();

    for (let i = 0; i < 20; i++) {
      const reply = Sysop_Generator.generateReply(input);
      replies.add(reply);

      // All must be valid
      const validation = Sysop_Generator.validateReply(reply);
      expect(validation.valid).toBe(true);
    }

    // Should produce multiple different replies (not stuck on one)
    expect(replies.size).toBeGreaterThan(1);
  });

  /**
   * Unit test: validateReply detects invalid replies.
   */
  it('validateReply should detect empty replies', () => {
    const validation = Sysop_Generator.validateReply('');
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('empty'))).toBe(true);
  });

  it('validateReply should detect Hangul', () => {
    const validation = Sysop_Generator.validateReply('한국어');
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('Hangul'))).toBe(true);
  });

  it('validateReply should detect length overflow', () => {
    const longReply = 'a'.repeat(161);
    const validation = Sysop_Generator.validateReply(longReply);
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('exceeds'))).toBe(true);
  });

  /**
   * Unit test: Context reference personalization.
   */
  it('should personalize reply with board visit context', () => {
    const ctx = Session_Context_Manager.createContext();
    Session_Context_Manager.recordBoardVisit(ctx, 'Free');

    let foundPersonalized = false;

    for (let i = 0; i < 50; i++) {
      const reply = Sysop_Generator.generateReply('boards', ctx);
      if (reply.includes('Free') || reply.includes('board')) {
        foundPersonalized = true;
        break;
      }
    }

    expect(foundPersonalized).toBe(true);
  });

  it('should reference most recent board visited (Requirement R5)', () => {
    const ctx = Session_Context_Manager.createContext();
    Session_Context_Manager.recordBoardVisit(ctx, 'Free');
    Session_Context_Manager.recordBoardVisit(ctx, 'Humor');
    Session_Context_Manager.recordBoardVisit(ctx, 'Game Club');

    // Most recent is Game Club
    let foundGameClubRef = false;

    for (let i = 0; i < 100; i++) {
      const reply = Sysop_Generator.generateReply('talk', ctx);
      if (reply.includes('Game Club')) {
        foundGameClubRef = true;
        break;
      }
    }

    // Should find reference to most recent board with reasonable probability
    expect(foundGameClubRef).toBe(true);
  });

  it('should track game ending context', () => {
    const ctx = Session_Context_Manager.createContext();
    Session_Context_Manager.recordGamePlayed(ctx, 'shutdown');

    expect(ctx.game_played).toBe(true);
    expect(ctx.game_ending_reached).toBe('shutdown');

    const reply = Sysop_Generator.generateReply('game', ctx);
    expect(reply).toBeTruthy();
  });
});

describe('Sysop_Generator - Requirement 8.5-8.7 Compliance', () => {
  it('Requirement 8.5: Reply always non-empty English ≤160 chars', () => {
    const inputs = [
      'hello',
      'help me',
      'boards',
      'chat room',
      'game',
      'memory',
      'goodbye',
      '',
      '12345',
    ];

    for (const input of inputs) {
      const reply = Sysop_Generator.generateReply(input);

      // Non-empty
      expect(reply.trim().length).toBeGreaterThan(0);

      // English only
      expect(/[\uAC00-\uD7AF]/.test(reply)).toBe(false);

      // ≤ 160 chars
      expect(reply.length).toBeLessThanOrEqual(160);
    }
  });

  it('Requirement 8.7: Fallback reply is always generated', () => {
    const weirdInput = 'xyzabc qwerty 12345 !@#$%^';
    const reply = Sysop_Generator.generateReply(weirdInput);

    expect(reply).toBeTruthy();
    expect(reply.length).toBeGreaterThan(0);
    expect(reply.length).toBeLessThanOrEqual(160);
  });
});
