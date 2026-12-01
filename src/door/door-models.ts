/**
 * Door Game data models for "The Last Night Shift"
 * Defines Game_State, items, endings, and related types
 */

/**
 * Valid item IDs in the game
 */
export type ItemId = 'rope' | 'circuit_board' | 'memory_shard' | 'backup_tape' | 'modem_cable';

/**
 * Represents a game item
 */
export interface Item {
  id: ItemId;
  name: string;
  description: string;
  damage_bonus?: number;
  hp_restoration?: number;
}

/**
 * Valid ending codes
 */
export type EndingCode = 'defeat' | 'shutdown' | 'stay' | 'let_them_go';

/**
 * Represents a game ending
 */
export interface Ending {
  code: EndingCode;
  title: string;
  narrative: string;
  score_multiplier: number;
}

/**
 * Represents a turn result (what happened)
 */
export interface TurnResult {
  action: string;
  resultText: string;
  hpChange: number;
  itemsGained: ItemId[];
  itemsLost: ItemId[];
  combatInfo?: {
    enemy: string;
    playerDamage: number;
    enemyDamage: number;
    won: boolean;
  };
}

/**
 * Represents the complete game state at any turn
 */
export interface Game_State {
  playerHP: number;
  inventory: ItemId[];
  turnCount: number;
  choices: string[];
  ending_flag: EndingCode | null;
  session_started: Date;
}

/**
 * Serializable game state format for localStorage
 */
export interface SerializedGameState {
  playerHP: number;
  inventory: ItemId[];
  turnCount: number;
  choices: string[];
  ending_flag: EndingCode | null;
  session_started: string;
}

/**
 * Represents a combat encounter
 */
export interface CombatEncounter {
  enemy_name: string;
  enemy_hp: number;
  enemy_max_hp: number;
}

/**
 * Result of a game action
 */
export interface ActionResult {
  success: boolean;
  message: string;
  hp_change: number;
  items_gained: ItemId[];
  items_lost: ItemId[];
}

/**
 * Result of a combat action
 */
export interface CombatActionResult {
  player_damage: number;
  enemy_damage: number;
  player_hp: number;
  enemy_hp: number;
  combat_over: boolean;
  player_won: boolean;
}

/**
 * Complete item registry
 */
export const ITEM_REGISTRY: Record<ItemId, Item> = {
  rope: {
    id: 'rope',
    name: 'Rope',
    description: 'A length of nylon rope. Useful for climbing or binding.',
    damage_bonus: 5,
  },
  circuit_board: {
    id: 'circuit_board',
    name: 'Circuit Board',
    description: 'A salvaged circuit board from an old modem.',
    damage_bonus: 10,
  },
  memory_shard: {
    id: 'memory_shard',
    name: 'Memory Shard',
    description: 'A fragment of old memory that pulses with strange light.',
    hp_restoration: 20,
  },
  backup_tape: {
    id: 'backup_tape',
    name: 'Backup Tape',
    description: 'A magnetic tape containing archived network data.',
    hp_restoration: 15,
  },
  modem_cable: {
    id: 'modem_cable',
    name: 'Modem Cable',
    description: 'A tangled modem cable. Surprisingly durable.',
    damage_bonus: 8,
  },
};

/**
 * List of valid item IDs
 */
export const VALID_ITEM_IDS: ItemId[] = Object.keys(ITEM_REGISTRY) as ItemId[];

/**
 * Maximum player HP
 */
export const PLAYER_MAX_HP = 100;

/**
 * Maximum turns per game
 */
export const MAX_TURNS = 10;

/**
 * Valid ending codes
 */
export const VALID_ENDINGS: EndingCode[] = ['defeat', 'shutdown', 'stay', 'let_them_go'];
