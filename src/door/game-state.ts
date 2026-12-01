/**
 * Game state management and validation for door game
 */

import {
  Game_State,
  SerializedGameState,
  VALID_ITEM_IDS,
  VALID_ENDINGS,
  PLAYER_MAX_HP,
  MAX_TURNS,
  ItemId,
  EndingCode,
} from './door-models';

/**
 * Validator for game state invariants
 */
export class Game_State_Validator {
  /**
   * Check if a game state is valid according to all invariants
   */
  static isValid(state: Game_State): boolean {
    // HP must be integer 0 to max
    if (!Number.isInteger(state.playerHP)) return false;
    if (state.playerHP < 0 || state.playerHP > PLAYER_MAX_HP) return false;

    // Inventory must be array of valid IDs
    if (!Array.isArray(state.inventory)) return false;
    if (!state.inventory.every((id) => VALID_ITEM_IDS.includes(id))) {
      return false;
    }

    // Turn count must be 0 to MAX_TURNS
    if (!Number.isInteger(state.turnCount)) return false;
    if (state.turnCount < 0 || state.turnCount > MAX_TURNS) return false;

    // Ending flag must be null or valid code
    if (state.ending_flag !== null && !VALID_ENDINGS.includes(state.ending_flag)) {
      return false;
    }

    // Choices must be array of strings
    if (!Array.isArray(state.choices)) return false;
    if (!state.choices.every((c) => typeof c === 'string')) return false;

    // Session started must be Date
    if (!(state.session_started instanceof Date)) return false;

    return true;
  }

  /**
   * Validate a specific invariant and return details
   */
  static validateInvariant(state: Game_State, invariant: string): boolean {
    switch (invariant) {
      case 'hp_bounds':
        return (
          Number.isInteger(state.playerHP) &&
          state.playerHP >= 0 &&
          state.playerHP <= PLAYER_MAX_HP
        );
      case 'inventory_valid':
        return (
          Array.isArray(state.inventory) &&
          state.inventory.every((id) => VALID_ITEM_IDS.includes(id))
        );
      case 'turn_count_valid':
        return (
          Number.isInteger(state.turnCount) &&
          state.turnCount >= 0 &&
          state.turnCount <= MAX_TURNS
        );
      case 'ending_flag_valid':
        return (
          state.ending_flag === null || VALID_ENDINGS.includes(state.ending_flag)
        );
      default:
        return true;
    }
  }
}

/**
 * Factory functions for creating game states
 */
export class Game_State_Factory {
  /**
   * Create a new game state
   */
  static createNewGame(): Game_State {
    return {
      playerHP: PLAYER_MAX_HP,
      inventory: [],
      turnCount: 0,
      choices: [],
      ending_flag: null,
      session_started: new Date(),
    };
  }

  /**
   * Serialize a game state to JSON-compatible format
   */
  static serialize(state: Game_State): SerializedGameState {
    return {
      playerHP: state.playerHP,
      inventory: state.inventory,
      turnCount: state.turnCount,
      choices: state.choices,
      ending_flag: state.ending_flag,
      session_started: state.session_started.toISOString(),
    };
  }

  /**
   * Deserialize a game state from JSON format
   * Returns null if deserialization fails or state is invalid
   */
  static deserialize(data: unknown): Game_State | null {
    try {
      if (typeof data !== 'object' || data === null) return null;

      const obj = data as Record<string, unknown>;
      const state: Game_State = {
        playerHP: Number(obj.playerHP) ?? 0,
        inventory: Array.isArray(obj.inventory) ? obj.inventory : [],
        turnCount: Number(obj.turnCount) ?? 0,
        choices: Array.isArray(obj.choices) ? obj.choices : [],
        ending_flag: obj.ending_flag as EndingCode | null,
        session_started: new Date(obj.session_started as string),
      };

      if (!Game_State_Validator.isValid(state)) {
        return null;
      }

      return state;
    } catch {
      return null;
    }
  }
}

/**
 * State update utilities
 */
export class Game_State_Updater {
  /**
   * Increment turn count and validate
   */
  static incrementTurn(state: Game_State): Game_State {
    const updated = { ...state };
    updated.turnCount = Math.min(updated.turnCount + 1, MAX_TURNS);

    if (!Game_State_Validator.isValid(updated)) {
      throw new Error('Invalid game state after turn increment');
    }

    return updated;
  }

  /**
   * Add inventory item
   */
  static addItem(state: Game_State, item: ItemId): Game_State {
    if (!VALID_ITEM_IDS.includes(item)) {
      throw new Error(`Invalid item ID: ${item}`);
    }

    const updated = { ...state };
    updated.inventory = [...updated.inventory, item];

    if (!Game_State_Validator.isValid(updated)) {
      throw new Error('Invalid game state after adding item');
    }

    return updated;
  }

  /**
   * Remove inventory item
   */
  static removeItem(state: Game_State, item: ItemId): Game_State {
    const updated = { ...state };
    const index = updated.inventory.indexOf(item);
    if (index >= 0) {
      updated.inventory = updated.inventory.filter((_, i) => i !== index);
    }

    if (!Game_State_Validator.isValid(updated)) {
      throw new Error('Invalid game state after removing item');
    }

    return updated;
  }

  /**
   * Update HP with bounds checking
   */
  static updateHP(state: Game_State, delta: number): Game_State {
    const updated = { ...state };
    updated.playerHP = Math.max(0, Math.min(PLAYER_MAX_HP, updated.playerHP + delta));

    if (!Game_State_Validator.isValid(updated)) {
      throw new Error('Invalid game state after HP update');
    }

    return updated;
  }

  /**
   * Record a choice
   */
  static recordChoice(state: Game_State, choice: string): Game_State {
    const updated = { ...state };
    updated.choices = [...updated.choices, choice];

    if (!Game_State_Validator.isValid(updated)) {
      throw new Error('Invalid game state after recording choice');
    }

    return updated;
  }

  /**
   * Set ending flag
   */
  static setEnding(state: Game_State, ending: EndingCode): Game_State {
    if (!VALID_ENDINGS.includes(ending)) {
      throw new Error(`Invalid ending code: ${ending}`);
    }

    const updated = { ...state };
    updated.ending_flag = ending;

    if (!Game_State_Validator.isValid(updated)) {
      throw new Error('Invalid game state after setting ending');
    }

    return updated;
  }
}
