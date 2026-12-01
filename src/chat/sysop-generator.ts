/**
 * Sysop Response Generator
 *
 * Generates context-aware replies using ELIZA pattern matching.
 * 1-in-3 chance to reference session context (boards visited, door game played).
 * Always produces non-empty English responses ≤ 160 characters.
 *
 * Requirements: 8.1–8.5, 15.2–15.3
 * Property: Sysop reply generation (Requirement 8.5, 8.7)
 */

import { Session_Context } from './chat-models';
import { ELIZA_Matcher } from './eliza-rules';

/**
 * Sysop_Generator creates contextual replies to user messages.
 */
export class Sysop_Generator {
  /**
   * Generate a reply to user input.
   * - Matches input against ELIZA rules
   * - Optionally references session context
   * - Ensures non-empty, English, ≤ 160 characters
   *
   * Requirements: 8.1–8.5
   */
  static generateReply(userInput: string, sessionContext?: Session_Context): string {
    // Step 1: Match pattern or use fallback
    let reply = ELIZA_Matcher.matchAndReply(userInput, sessionContext);

    // Step 2: Optional context reference (1-in-3 chance)
    if (sessionContext && Math.random() < 1 / 3) {
      const contextRef = this.maybeAddContextReference(sessionContext);
      if (contextRef) {
        // Check if adding context would exceed 160 character limit
        const combined = reply + ' ' + contextRef;
        if (combined.length <= 160) {
          reply = combined;
        }
      }
    }

    // Step 3: Validation
    reply = this.validateAndSanitize(reply);

    return reply;
  }

  /**
   * Optionally add a session context reference to personalize the response.
   * Returns null if no suitable context to reference.
   */
  private static maybeAddContextReference(
    ctx: Session_Context
  ): string | null {
    if (!ctx.boards_visited || ctx.boards_visited.length === 0) {
      if (!ctx.game_played) {
        return null; // Nothing to reference
      }
    }

    // Build reference string
    const refs: string[] = [];

    if (ctx.boards_visited && ctx.boards_visited.length > 0) {
      const board = ctx.boards_visited[ctx.boards_visited.length - 1]; // Use most recent board
      refs.push(`You were reading the ${board} board. I remember.`);
    }

    if (ctx.game_played && ctx.game_ending_reached) {
      refs.push(`You reached the ${ctx.game_ending_reached} ending.`);
    }

    if (refs.length === 0) {
      return null;
    }

    // Pick one reference at random
    return refs[Math.floor(Math.random() * refs.length)];
  }

  /**
   * Validate and sanitize reply.
   * Ensures non-empty, English, ≤ 160 characters.
   *
   * Property: Sysop reply generation (Requirement 8.5, 8.7)
   */
  private static validateAndSanitize(reply: string): string {
    // Ensure non-empty
    if (!reply || reply.trim().length === 0) {
      reply = 'Tell me more about that.';
    }

    // Check for Hangul and reject if found
    if (/[\uAC00-\uD7AF]/.test(reply)) {
      console.warn('Sysop reply contained Hangul; using fallback');
      reply = 'Tell me more about that.';
    }

    // Truncate if exceeds 160 characters
    if (reply.length > 160) {
      reply = reply.substring(0, 157) + '...';
    }

    // Final validation
    if (!reply || reply.trim().length === 0) {
      reply = 'Yes? The network listens.';
    }

    return reply;
  }

  /**
   * Validate reply format for testing.
   */
  static validateReply(reply: string): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!reply || reply.trim().length === 0) {
      errors.push('Reply is empty');
    }

    if (reply.length > 160) {
      errors.push(`Reply exceeds 160 characters (${reply.length})`);
    }

    if (/[\uAC00-\uD7AF]/.test(reply)) {
      errors.push('Reply contains Hangul characters');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
