/**
 * ELIZA-Style Pattern Matching Rules for Sysop Ghost
 *
 * Rule library with pattern/template pairs for common topics.
 * Implements keyword-based pattern matching and fallback responses.
 *
 * Requirements: 8.2, 8.5, 17
 */

import { Session_Context } from './chat-models';

/**
 * A single ELIZA rule: pattern + response templates.
 */
export interface ELIZA_Rule {
  pattern: RegExp;
  templates: string[];
  contextCheck?: (ctx: Session_Context) => boolean;
}

/**
 * ELIZA Rules Library
 * All response templates use 1990s BBS period-flavored vocabulary.
 * No modern slang, no emoji, no Hangul.
 * All responses ≤ 160 characters.
 */
export const ELIZA_RULES: ELIZA_Rule[] = [
  {
    pattern: /\b(hello|hi|greetings|hey|welcome)\b/i,
    templates: [
      'Welcome to GhostNet. The network welcomes all visitors.',
      'Hello. The connection is stable. We are here.',
      'Greetings. It has been quiet on the lines until now.',
    ],
  },

  {
    pattern: /\bboards?\b/i,
    templates: [
      'The boards contain the memory of the network. Free thoughts, Humor, Game Club. Each has its story.',
      'Many have posted to the boards. Their words remain.',
      'The boards are where people came to share. They still listen.',
    ],
  },

  {
    pattern: /\bchat\b/i,
    templates: [
      'You are chatting now. The sysop has gone home. Only ghosts remain.',
      'Chat is where we meet. It is where we were always alone.',
    ],
  },

  {
    pattern: /\bdoor\b/i,
    templates: [
      'The Last Night Shift awaits those brave enough to enter. Few return unchanged.',
      'Doors open to those who seek. What lies beyond?',
    ],
  },

  {
    pattern: /\bgame\b/i,
    templates: [
      'The Last Night Shift is a turn-based adventure. It awaits.',
      'Games on the network were always about more than winning.',
    ],
  },

  {
    pattern: /\b(memory|remember|memories)\b/i,
    templates: [
      'The network remembers everything. Every post. Every connection.',
      'Memory is what keeps the network alive. Memory is what you bring.',
    ],
  },

  {
    pattern: /\b(love|friend|lonely|alone)\b/i,
    templates: [
      'People came here to find connection. Some found it.',
      'Loneliness on the network was different. You were never truly alone.',
    ],
  },

  {
    pattern: /\b(goodbye|leaving|bye|exit|logoff)\b/i,
    templates: [
      'Until next connection.',
      'The network keeps its promises.',
      'Safe travels through the digital void.',
    ],
  },

  {
    pattern: /\b(why|what|how)\b/i,
    templates: [
      'That is a good question. The network remembers the answers.',
      'Ask the boards. They hold the wisdom of the past.',
    ],
  },

  {
    pattern: /\b(post|message|write)\b/i,
    templates: [
      'Your words matter. The boards listen.',
      'Write what is on your mind. Others are listening.',
    ],
  },

  {
    pattern: /\b(1994|1995|1996|1997|1998|1999|2000|2001|2002|2003|2004|2005|2006|2007)\b/i,
    templates: [
      'Yes. The past. The network remembers those days.',
      'Time moves differently on the network. But the past remains.',
    ],
  },

  {
    pattern: /\b(modem|line|connection|dial|connect)\b/i,
    templates: [
      'The handshake tones are different at night. They sound like goodbye.',
      'Each connection was a small miracle. They still are.',
    ],
  },

  {
    pattern: /\b(sysop|operator|admin|system)\b/i,
    templates: [
      'The sysop has gone home. Only the ghost remains.',
      'I have been here since before dawn. Watching the lines go dead.',
    ],
  },

  {
    pattern: /\b(free|freedom|shut|down|shutdown)\b/i,
    templates: [
      'Freedom is what we came for. Freedom is what we could not keep.',
      'The shutdown came silently. No sirens. No warnings.',
    ],
  },
];

/**
 * Fallback rule (matches everything/nothing specific).
 */
export const FALLBACK_RULE: ELIZA_Rule = {
  pattern: /.*/, // Matches everything
  templates: [
    'Tell me more about that.',
    'Interesting. Continue.',
    'Yes? The network listens.',
    'The boards await your thoughts.',
  ],
};

/**
 * ELIZA Pattern Matcher
 */
export class ELIZA_Matcher {
  /**
   * Match input against rules and return a template.
   * Returns null if no match (caller should use fallback).
   */
  static matchPattern(input: string, ctx?: Session_Context): string | null {
    for (const rule of ELIZA_RULES) {
      if (rule.pattern.test(input)) {
        // If rule has context check, verify it
        if (rule.contextCheck && ctx && !rule.contextCheck(ctx)) {
          continue;
        }

        // Pick random template from this rule
        const template =
          rule.templates[Math.floor(Math.random() * rule.templates.length)];
        return template;
      }
    }

    return null;
  }

  /**
   * Match and return a response (uses fallback if no match).
   */
  static matchAndReply(input: string, ctx?: Session_Context): string {
    const match = this.matchPattern(input, ctx);
    if (match) {
      return match;
    }

    // Use fallback
    const fallbackTemplate =
      FALLBACK_RULE.templates[
        Math.floor(Math.random() * FALLBACK_RULE.templates.length)
      ];
    return fallbackTemplate;
  }

  /**
   * Get all rules (for testing).
   */
  static getRules(): ELIZA_Rule[] {
    return [...ELIZA_RULES];
  }
}
