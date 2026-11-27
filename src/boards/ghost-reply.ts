/**
 * Ghost Reply Generator
 *
 * Generates automated replies to user posts using period-flavored BBS templates.
 * Scheduled 2-5 seconds after user post submission.
 * Each reply is from a predefined ghost user.
 *
 * Requirements: 4, 17
 * Property: Bounded, non-empty English replies ≤ 160 characters (Requirement 8.5)
 */

import { Ghost_Post, Post } from './board-models';

/**
 * Pool of ghost user names for replies.
 * All English, period-authentic 1990s BBS vocabulary.
 */
const GHOST_USER_NAMES = [
  'night_keeper',
  'echo_sys',
  'phantom',
  'dial_tone',
  'static_ghost',
];

/**
 * Response templates for ghost replies.
 * Period-flavored 1990s BBS tone.
 * No modern slang, no emoji, no Hangul.
 * All templates ≤ 160 characters.
 */
const REPLY_TEMPLATES = [
  'Interesting thought. The network remembers things like that.',
  'I saw something similar happen once. It was strange.',
  'Tell me more about that. We have time here.',
  'The last post grows each night you visit. Yours will too.',
  'File transfer incoming? Or just memories.',
  'What else is on your mind? The boards await.',
  'Until next connection, friend.',
  'The network keeps its promises.',
  'Your words echo in the digital void now.',
  'Stay awhile. The lines are always open.',
  'That could have been any of us, you know.',
  'The board remembers every message ever posted.',
  'I have been here since before dawn.',
  'Still dialing in? Good. We need you.',
  'The sysop has gone home. Only the ghosts remain.',
];

/**
 * Ghost_Reply_Generator creates automated responses to user posts.
 */
export class Ghost_Reply_Generator {
  /**
   * Generate a random ghost user name.
   */
  static selectGhostUser(): string {
    const index = Math.floor(Math.random() * GHOST_USER_NAMES.length);
    return GHOST_USER_NAMES[index];
  }

  /**
   * Select a template response.
   * Can be overridden with keyword matching if needed.
   */
  static selectTemplate(userPostBody?: string): string {
    // Simple keyword-based steering (optional enhancement)
    if (userPostBody) {
      const lower = userPostBody.toLowerCase();

      if (lower.includes('game') || lower.includes('play')) {
        return 'The last post grows each night you visit. Yours will too.';
      }
      if (lower.includes('memory') || lower.includes('remember')) {
        return 'The board remembers every message ever posted.';
      }
      if (lower.includes('goodbye') || lower.includes('leaving')) {
        return 'Until next connection, friend.';
      }
    }

    // Default: random template
    const index = Math.floor(Math.random() * REPLY_TEMPLATES.length);
    return REPLY_TEMPLATES[index];
  }

  /**
   * Generate a complete Ghost_Post reply.
   * Returns a Post object ready to store.
   */
  static generateReply(
    userPost: Post,
    delayMs: number = 0
  ): Promise<Ghost_Post> {
    return new Promise((resolve) => {
      const delay = delayMs > 0 ? delayMs : Math.floor(Math.random() * 3000) + 2000; // 2-5 seconds

      setTimeout(() => {
        const ghostAuthor = this.selectGhostUser();
        const body = this.selectTemplate(userPost.body);

        // Validate body is non-empty and ≤ 160 characters
        if (!body || body.trim().length === 0) {
          throw new Error('Ghost reply generated empty body');
        }
        if (body.length > 160) {
          throw new Error(
            `Ghost reply exceeds 160 characters: ${body.length}`
          );
        }

        const reply: Ghost_Post = {
          id: `ghost_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          author: ghostAuthor,
          timestamp: new Date(),
          subject: `Re: ${userPost.subject}`,
          body: body,
          boardName: userPost.boardName,
          haunting: false,
        };

        resolve(reply);
      }, delay);
    });
  }

  /**
   * Validate reply is well-formed.
   * Property: Sysop reply generation (Requirement 8.5, 8.7)
   */
  static validateReply(reply: Ghost_Post): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!reply.body || reply.body.trim().length === 0) {
      errors.push('Reply body is empty');
    }

    if (reply.body.length > 160) {
      errors.push(`Reply exceeds 160 characters (${reply.body.length})`);
    }

    // Check for Hangul
    if (/[\uAC00-\uD7AF]/.test(reply.body)) {
      errors.push('Reply contains Hangul characters');
    }

    // Check for non-ASCII (except basic punctuation)
    if (!/^[\x20-\x7E\n]+$/.test(reply.body)) {
      // Allow whitespace and newlines
      const nonAscii = reply.body.match(/[^\x20-\x7E\n]/g);
      if (nonAscii && nonAscii.length > 0) {
        errors.push(`Reply contains non-ASCII: ${nonAscii.join(', ')}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get all available templates (for testing).
   */
  static getTemplates(): string[] {
    return [...REPLY_TEMPLATES];
  }

  /**
   * Get all available ghost users (for testing).
   */
  static getGhostUsers(): string[] {
    return [...GHOST_USER_NAMES];
  }
}
