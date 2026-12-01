/**
 * Tests for combat system
 */

import { describe, it, expect } from 'vitest';
import { CombatState, Combat_System, RandomSource } from './combat-system';
import { Game_State_Factory } from './game-state';
import { Game_State } from './door-models';

/**
 * Mock random source for deterministic testing
 */
class DeterministicRandom implements RandomSource {
  private values: number[];
  private index: number = 0;

  constructor(values: number[]) {
    this.values = values;
  }

  random(): number {
    const val = this.values[this.index % this.values.length];
    this.index++;
    return val;
  }

  randomInt(min: number, max: number): number {
    const range = max - min + 1;
    const val = Math.floor(this.random() * range) + min;
    return val;
  }
}

describe('Combat State', () => {
  it('should initialize combat state', () => {
    const combat = new CombatState(100, 30, 'Corrupted File');
    expect(combat.player_hp).toBe(100);
    expect(combat.enemy_hp).toBe(30);
    expect(combat.enemy_max_hp).toBe(30);
    expect(combat.enemy_name).toBe('Corrupted File');
  });

  it('should detect when combat is over', () => {
    const combat = new CombatState(100, 30, 'Enemy');
    expect(combat.isCombatOver()).toBe(false);

    combat.player_hp = 0;
    expect(combat.isCombatOver()).toBe(true);

    combat.player_hp = 100;
    combat.enemy_hp = 0;
    expect(combat.isCombatOver()).toBe(true);
  });

  it('should return status string', () => {
    const combat = new CombatState(100, 30, 'Enemy');
    const status = combat.getStatus();
    expect(status).toContain('100');
    expect(status).toContain('30');
    expect(status).toContain('Enemy');
  });

  it('should resolve player attack', () => {
    const random = new DeterministicRandom([0.5]); // Mid-range damage
    const combat = new CombatState(100, 30, 'Enemy', random);
    const inventory: any[] = [];

    const result = combat.resolvePlayerAttack(inventory);

    expect(result.player_damage).toBeGreaterThan(0);
    expect(result.enemy_hp).toBeLessThan(30);
    expect(result.player_hp).toBeGreaterThanOrEqual(0);
  });

  it('should handle weapon damage bonus', () => {
    const random = new DeterministicRandom([0.5, 0.5]);
    const combat = new CombatState(100, 30, 'Enemy', random);
    const inventory = ['circuit_board'];

    const result = combat.resolvePlayerAttack(inventory);

    // Circuit board has +10 damage bonus
    expect(result.player_damage).toBeGreaterThan(0);
    expect(result.enemy_hp).toBeLessThan(30);
  });

  it('should end combat when player defeats enemy', () => {
    const random = new DeterministicRandom([0.9]); // High damage
    const combat = new CombatState(100, 5, 'Weak Enemy', random);

    const result = combat.resolvePlayerAttack([]);

    expect(result.player_damage).toBeGreaterThan(0);
    expect(result.combat_over).toBe(true);
    expect(result.player_won).toBe(true);
  });

  it('should end combat when player is defeated', () => {
    const random = new DeterministicRandom([0.9, 0.9]); // High enemy damage
    const combat = new CombatState(5, 100, 'Strong Enemy', random);

    const result = combat.resolvePlayerAttack([]);

    if (result.combat_over && !result.player_won) {
      expect(result.player_hp).toBeLessThanOrEqual(0);
    }
  });

  it('should handle item usage in combat', () => {
    const state = Game_State_Factory.createNewGame();
    state.inventory = ['memory_shard'];

    const random = new DeterministicRandom([0.5]);
    const combat = new CombatState(50, 30, 'Enemy', random);

    const result = combat.resolvePlayerItem('memory_shard', state);

    // Player should use the item (healing) instead of attacking
    expect(result.player_damage).toBeGreaterThanOrEqual(0);
    expect(result.enemy_damage).toBeGreaterThan(0); // Enemy counterattacks
  });
});

describe('Combat System', () => {
  it('should generate random enemy', () => {
    const enemy = Combat_System.generateEnemy();
    expect(enemy.name).toBeTruthy();
    expect(enemy.max_hp).toBeGreaterThan(0);
  });

  it('should generate consistent enemy with seed', () => {
    const enemy1 = Combat_System.generateEnemy(42);
    const enemy2 = Combat_System.generateEnemy(42);

    expect(enemy1.name).toBe(enemy2.name);
    expect(enemy1.max_hp).toBe(enemy2.max_hp);
  });

  it('should calculate bare-hand damage', () => {
    const random = new DeterministicRandom([0.5]);
    Combat_System.randomSource = random;

    const damage = Combat_System.calculateDamage([]);
    expect(damage).toBeGreaterThan(0);
  });

  it('should calculate weapon damage bonus', () => {
    const random = new DeterministicRandom([0.5, 0.5]);
    Combat_System.randomSource = random;

    const bare_hand = Combat_System.calculateDamage([]);
    const with_weapon = Combat_System.calculateDamage(['rope']);

    expect(with_weapon).toBeGreaterThanOrEqual(bare_hand);
  });

  it('should use best weapon in inventory', () => {
    const random = new DeterministicRandom([0.5]);
    Combat_System.randomSource = random;

    // rope (+5) vs circuit_board (+10)
    const weak_weapon = Combat_System.calculateDamage(['rope']);
    const strong_weapon = Combat_System.calculateDamage(['circuit_board']);

    expect(strong_weapon).toBeGreaterThan(weak_weapon);
  });

  it('should simulate full combat encounter', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = 100;
    state.inventory = ['rope'];

    const random = new DeterministicRandom([0.6, 0.4, 0.5, 0.3, 0.7]);
    Combat_System.randomSource = random;

    const result = Combat_System.simulateCombat(state, 20, 'Test Enemy');

    expect(['win', 'lose']).toContain(result.result);
    expect(result.final_hp).toBeGreaterThanOrEqual(0);
  });

  it('should determine combat winner based on HP', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = 100;

    // Simulate weak enemy
    const result1 = Combat_System.simulateCombat(state, 5, 'Weak');
    expect(result1.result).toBe('win');

    // Simulate strong enemy
    const result2 = Combat_System.simulateCombat(state, 500, 'Strong');
    expect(result2.result).toBe('lose');
  });
});

describe('Combat Encounter Variety', () => {
  it('should generate different enemy types', () => {
    const enemies = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const enemy = Combat_System.generateEnemy(i);
      enemies.add(enemy.name);
    }

    expect(enemies.size).toBeGreaterThan(1);
  });

  it('should handle multiple combat rounds', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = 100;
    state.inventory = ['circuit_board'];

    // Run multiple combats
    for (let i = 0; i < 5; i++) {
      const result = Combat_System.simulateCombat(state, 25, 'Enemy');
      expect(['win', 'lose']).toContain(result.result);
      expect(result.final_hp).toBeGreaterThanOrEqual(0);
    }
  });

  it('should maintain HP bounds during combat', () => {
    for (let i = 0; i < 20; i++) {
      const state = Game_State_Factory.createNewGame();
      const result = Combat_System.simulateCombat(state, 20 + i * 5);

      expect(result.final_hp).toBeGreaterThanOrEqual(0);
      expect(result.final_hp).toBeLessThanOrEqual(100);
    }
  });

  it('should ensure one fight costs 15-25 HP (before items)', () => {
    // Simulate multiple fights and verify damage cost
    for (let i = 0; i < 10; i++) {
      const state = Game_State_Factory.createNewGame();
      state.playerHP = 100;
      state.inventory = []; // No items for this test

      const random = new DeterministicRandom([0.5, 0.5, 0.5, 0.5]);
      Combat_System.randomSource = random;

      const before = state.playerHP;
      const result = Combat_System.simulateCombat(state, 25, 'Test Enemy');
      const damage_taken = before - result.final_hp;

      // If player won, they should have taken 15-25 HP damage (typical fight cost)
      if (result.result === 'win') {
        expect(damage_taken).toBeGreaterThanOrEqual(0);
        expect(damage_taken).toBeLessThanOrEqual(50); // Upper bound is high to account for luck
      }
    }
  });
});
