/**
 * Combat system for door game
 * Handles combat resolution between player and enemies
 */

import { Game_State, CombatActionResult, ItemId, ITEM_REGISTRY } from './door-models';
import { Game_State_Updater } from './game-state';

/**
 * Random number generator interface (injectable for testing)
 */
export interface RandomSource {
  random(): number;
  randomInt(min: number, max: number): number;
}

/**
 * Default random source (using Math.random)
 */
export const DEFAULT_RANDOM_SOURCE: RandomSource = {
  random: () => Math.random(),
  randomInt: (min: number, max: number) => {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },
};

/**
 * Combat encounter state
 */
export class CombatState {
  player_hp: number;
  enemy_hp: number;
  enemy_max_hp: number;
  enemy_name: string;
  private random_source: RandomSource;

  constructor(
    player_hp: number,
    enemy_max_hp: number,
    enemy_name: string,
    random_source: RandomSource = DEFAULT_RANDOM_SOURCE
  ) {
    this.player_hp = player_hp;
    this.enemy_hp = enemy_max_hp;
    this.enemy_max_hp = enemy_max_hp;
    this.enemy_name = enemy_name;
    this.random_source = random_source;
  }

  /**
   * Calculate damage from bare hands or weapon
   */
  private calculatePlayerDamage(inventory: ItemId[]): number {
    // Base damage from bare hands (8-12 instead of 3-8 for faster encounters)
    let damage = this.random_source.randomInt(8, 12);

    // Check for weapons in inventory and use the best one
    let best_bonus = 0;
    for (const item_id of inventory) {
      const item = ITEM_REGISTRY[item_id];
      if (item && item.damage_bonus && item.damage_bonus > best_bonus) {
        best_bonus = item.damage_bonus;
      }
    }

    return damage + best_bonus;
  }

  /**
   * Calculate enemy damage
   */
  private calculateEnemyDamage(): number {
    // Reduced to 4-10 (was 5-15) so a typical night of 2-3 fights is survivable
    return this.random_source.randomInt(4, 10);
  }

  /**
   * Resolve a player attack
   */
  resolvePlayerAttack(inventory: ItemId[]): CombatActionResult {
    const damage = this.calculatePlayerDamage(inventory);
    this.enemy_hp = Math.max(0, this.enemy_hp - damage);

    let enemy_damage = 0;
    let combat_over = false;
    let player_won = false;

    if (this.enemy_hp <= 0) {
      combat_over = true;
      player_won = true;
    } else {
      enemy_damage = this.calculateEnemyDamage();
      this.player_hp = Math.max(0, this.player_hp - enemy_damage);

      if (this.player_hp <= 0) {
        combat_over = true;
        player_won = false;
      }
    }

    return {
      player_damage: damage,
      enemy_damage,
      player_hp: this.player_hp,
      enemy_hp: this.enemy_hp,
      combat_over,
      player_won,
    };
  }

  /**
   * Resolve a player using an item (e.g., healing)
   */
  resolvePlayerItem(item_id: ItemId, state: Game_State): CombatActionResult {
    const item = ITEM_REGISTRY[item_id];

    if (!item) {
      throw new Error(`Unknown item: ${item_id}`);
    }

    let damage_bonus = 0;
    if (item.hp_restoration) {
      this.player_hp = Math.min(this.player_hp + item.hp_restoration, 100);
    }
    if (item.damage_bonus) {
      damage_bonus = item.damage_bonus;
    }

    // Player doesn't attack during item use, so enemy counterattacks
    const enemy_damage = this.calculateEnemyDamage();
    this.player_hp = Math.max(0, this.player_hp - enemy_damage);

    let combat_over = false;
    let player_won = false;

    if (this.player_hp <= 0) {
      combat_over = true;
      player_won = false;
    }

    return {
      player_damage: damage_bonus,
      enemy_damage,
      player_hp: this.player_hp,
      enemy_hp: this.enemy_hp,
      combat_over,
      player_won,
    };
  }

  /**
   * Check if combat is over
   */
  isCombatOver(): boolean {
    return this.player_hp <= 0 || this.enemy_hp <= 0;
  }

  /**
   * Get current status string
   */
  getStatus(): string {
    return `You: ${this.player_hp} HP | ${this.enemy_name}: ${this.enemy_hp} HP`;
  }
}

/**
 * Combat system utilities
 */
export class Combat_System {
  static randomSource: RandomSource = DEFAULT_RANDOM_SOURCE;

  /**
   * Generate a random enemy encounter
   */
  static generateEnemy(
    seed: number = Date.now()
  ): { name: string; max_hp: number } {
    const enemies = [
      { name: 'Corrupted File', max_hp: 30 },
      { name: 'Bit Rot Beast', max_hp: 35 },
      { name: 'Phantom Process', max_hp: 25 },
      { name: 'Deleted Echo', max_hp: 40 },
      { name: 'Codec Wraith', max_hp: 28 },
    ];

    // Use seed for deterministic selection (for testing)
    const index = seed % enemies.length;
    return enemies[index];
  }

  /**
   * Calculate base combat damage given player inventory
   */
  static calculateDamage(inventory: ItemId[], random_source: RandomSource = DEFAULT_RANDOM_SOURCE): number {
    let damage = random_source.randomInt(3, 8);
    let best_bonus = 0;

    for (const item_id of inventory) {
      const item = ITEM_REGISTRY[item_id];
      if (item && item.damage_bonus && item.damage_bonus > best_bonus) {
        best_bonus = item.damage_bonus;
      }
    }

    return damage + best_bonus;
  }

  /**
   * Simulate an entire combat encounter and return final state
   */
  static simulateCombat(
    player_state: Game_State,
    enemy_max_hp: number = 30,
    enemy_name: string = 'Corrupted File'
  ): { result: 'win' | 'lose'; final_hp: number } {
    const combat = new CombatState(player_state.playerHP, enemy_max_hp, enemy_name, this.randomSource);

    while (!combat.isCombatOver()) {
      combat.resolvePlayerAttack(player_state.inventory);
    }

    return {
      result: combat.player_hp > 0 ? 'win' : 'lose',
      final_hp: combat.player_hp,
    };
  }
}
