/**
 * Ending resolver for door game
 * Determines which ending is triggered based on game state and choices
 */

import { Game_State, EndingCode, Ending } from './door-models';

/**
 * Ending definitions with narrative text
 */
export const ENDINGS: Record<EndingCode, Ending> = {
  defeat: {
    code: 'defeat',
    title: 'Connection Lost',
    narrative: `The corruption overwhelms you. Your connection falters, then dies.
You realize too late—you were never meant to stay.
The network goes dark. Only the ghosts remain, waiting for the next visitor.`,
    score_multiplier: 0.5,
  },

  shutdown: {
    code: 'shutdown',
    title: 'Graceful Shutdown',
    narrative: `You gather the fragments of memory. You speak with the ghosts.
You understand what must be done.
With trembling hands, you execute the shutdown sequence.
One by one, the ghosts disconnect. Some thank you. Some cry.
The network goes quiet. You are the last to log off.`,
    score_multiplier: 1.0,
  },

  stay: {
    code: 'stay',
    title: 'Stay Forever',
    narrative: `You explore the boards. You find items of power. You grow stronger.
The network calls to you—soft, sweet, eternal.
You decide to never log off.
Year after year, you remain, watching new visitors arrive and leave.
Eventually, you become a ghost too, forever part of GhostNet.`,
    score_multiplier: 0.75,
  },

  let_them_go: {
    code: 'let_them_go',
    title: 'Let Them Go',
    narrative: `You reach out to the ghosts. You listen to their stories.
They tell you they are ready. They want to rest.
You help each one disconnect peacefully.
One by one, they fade.
The network is quiet now. Empty. At peace.
You log off and return to the world above, changed forever.`,
    score_multiplier: 0.9,
  },
};

/**
 * Ending resolver
 */
export class Ending_Resolver {
  /**
   * Determine the ending based on game state and choices
   * Uses a combination of:
   * - Player HP (defeat if <= 0)
   * - Action history (which actions were taken)
   * - Turn count (did we survive to end?)
   */
  static resolveEnding(state: Game_State): EndingCode {
    // If player is defeated (HP <= 0), always end with defeat
    if (state.playerHP <= 0) {
      return 'defeat';
    }

    // If ending is already set (shouldn't happen in normal flow), return it
    if (state.ending_flag) {
      return state.ending_flag;
    }

    // Analyze choices to determine best ending
    const talked = state.choices.includes('talk');
    const fixed = state.choices.includes('fix');
    const fought = state.choices.includes('fight');
    const patrolled = state.choices.filter((c) => c === 'patrol').length;

    const has_healing_items = state.inventory.some((item) =>
      ['memory_shard', 'backup_tape'].includes(item)
    );
    const has_weapons = state.inventory.some((item) =>
      ['rope', 'circuit_board', 'modem_cable'].includes(item)
    );

    // Ending logic (priority-based):
    // 1. If talked + fixed + not fought: Graceful Shutdown
    if (talked && fixed && !fought) {
      return 'shutdown';
    }

    // 2. If explored (3+ patrols) + has items + not talked: Stay Forever
    if (patrolled >= 3 && state.inventory.length >= 2 && !talked) {
      return 'stay';
    }

    // 3. If talked + patrolled + has healing items: Let Them Go
    if (talked && patrolled >= 2 && has_healing_items) {
      return 'let_them_go';
    }

    // 4. Default fallback
    if (talked) {
      return 'let_them_go';
    } else if (fixed) {
      return 'shutdown';
    } else if (patrolled >= 3) {
      return 'stay';
    }

    // 5. Ultimate fallback: Let Them Go
    return 'let_them_go';
  }

  /**
   * Get the ending narrative for a given code
   */
  static getEnding(code: EndingCode): Ending {
    return ENDINGS[code];
  }

  /**
   * Get all possible endings
   */
  static getAllEndings(): Ending[] {
    return Object.values(ENDINGS);
  }
}
