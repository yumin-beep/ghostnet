/**
 * Action handlers for door game turn-based actions
 * Implements patrol, fix, talk, and fight actions
 */

import { Game_State, ActionResult, ItemId, ITEM_REGISTRY } from './door-models';
import { Game_State_Updater } from './game-state';
import { Combat_System, CombatState, RandomSource, DEFAULT_RANDOM_SOURCE } from './combat-system';

/**
 * Action handler registry
 */
export class Action_Handler {
  private static random_source: RandomSource = DEFAULT_RANDOM_SOURCE;

  static setRandomSource(source: RandomSource): void {
    this.random_source = source;
  }

  /**
   * Patrol a board: encounter a ghost, find an item, or observe corruption
   */
  static patrol(state: Game_State): Game_State {
    const encounter_type = this.random_source.randomInt(0, 2);

    let updated = Game_State_Updater.recordChoice(state, 'patrol');

    switch (encounter_type) {
      case 0:
        // Encounter with ghost: gain a hint
        // No immediate HP or inventory change
        break;

      case 1:
        // Find an item
        const items: ItemId[] = ['rope', 'circuit_board', 'memory_shard', 'backup_tape', 'modem_cable'];
        const item = items[this.random_source.randomInt(0, items.length - 1)];
        updated = Game_State_Updater.addItem(updated, item);
        break;

      case 2:
        // Observe corruption: take minor damage
        updated = Game_State_Updater.updateHP(updated, -5);
        break;
    }

    return updated;
  }

  /**
   * Fix a line: attempt network repair with risk/reward
   */
  static fix(state: Game_State): Game_State {
    const success = this.random_source.random() > 0.5;
    let updated = Game_State_Updater.recordChoice(state, 'fix');

    if (success) {
      // Success: gain a helpful item
      const items: ItemId[] = ['memory_shard', 'backup_tape'];
      const item = items[this.random_source.randomInt(0, items.length - 1)];
      updated = Game_State_Updater.addItem(updated, item);
      updated = Game_State_Updater.updateHP(updated, 10);
    } else {
      // Failure: lose less HP (8 instead of 15) so it's not too punishing
      updated = Game_State_Updater.updateHP(updated, -8);
    }

    return updated;
  }

  /**
   * Talk to a ghost: dialog tree with hints
   */
  static talk(state: Game_State): Game_State {
    return Game_State_Updater.recordChoice(state, 'talk');
  }

  /**
   * Fight a corrupted file: combat
   */
  static fight(state: Game_State): Game_State {
    // Generate enemy
    const enemy = Combat_System.generateEnemy(state.turnCount);
    const combat = new CombatState(state.playerHP, enemy.max_hp, enemy.name, this.random_source);

    let updated = Game_State_Updater.recordChoice(state, 'fight');

    // Resolve combat
    while (!combat.isCombatOver()) {
      combat.resolvePlayerAttack(state.inventory);
    }

    // Update player HP
    updated = Game_State_Updater.updateHP(updated, combat.player_hp - state.playerHP);

    return updated;
  }

  /**
   * Get a handler function for an action code
   */
  static getHandler(actionCode: string): (state: Game_State) => Game_State {
    switch (actionCode) {
      case 'patrol':
        return this.patrol.bind(this);
      case 'fix':
        return this.fix.bind(this);
      case 'talk':
        return this.talk.bind(this);
      case 'fight':
        return this.fight.bind(this);
      default:
        throw new Error(`Unknown action: ${actionCode}`);
    }
  }

  /**
   * Validate if an action is valid
   */
  static isValidAction(actionCode: string): boolean {
    return ['patrol', 'fix', 'talk', 'fight'].includes(actionCode);
  }
}

/**
 * Action descriptions and narrative text
 */
export const ACTION_DESCRIPTIONS: Record<string, string> = {
  patrol: 'Patrol one of the boards and look for activity or items.',
  fix: 'Attempt to repair a line of corrupted network code.',
  talk: 'Seek out a ghost and ask questions about the network.',
  fight: 'Confront a corrupted file in direct combat.',
};

/**
 * Encounter outcomes (narrative text)
 */
export const PATROL_OUTCOMES = [
  'You encounter a ghost lingering in the shadows. It watches you, then fades.',
  'You find an old circuit board lying among the cables. It still hums faintly.',
  'The air crackles with corruption. Static fills your vision. You feel drained.',
  'A message flickers on screen: "Thank you for staying." Then it vanishes.',
  'You hear whispers of the last users, still connected somewhere beyond the network.',
];

export const FIX_OUTCOMES_SUCCESS = [
  'The line stabilizes. A fragment of old data cascades out—a memory from the network.',
  'You manage to restore a section of corrupted code. It feels almost alive.',
  'The repair works. Something precious has been saved.',
];

export const FIX_OUTCOMES_FAILURE = [
  'The corruption spreads. You pull your hands back, burned by digital electricity.',
  'You try to fix it, but something fights back. You take damage.',
  'The file resists. It lashes out at you with malicious code.',
];

export const TALK_OUTCOMES = [
  'The ghost speaks: "Some of us never left. We couldn\'t bear to disconnect."',
  'A faint voice: "You\'re the first visitor in so long. The network remembers."',
  'The ghost shares a secret: "If you gather enough pieces of the network\'s memory, you might understand what happened."',
  'The ghost warns: "Be careful. Not all corruption is accidental."',
];

export const FIGHT_OUTCOMES_WIN = [
  'You defeat the corrupted file. Its form dissolves into harmless data fragments.',
  'The digital entity shatters under your assault. You stand victorious.',
];

export const FIGHT_OUTCOMES_LOSE = [
  'The corruption overwhelms you. Everything goes dark.',
  'You cannot fight it alone. The network claims you.',
];
