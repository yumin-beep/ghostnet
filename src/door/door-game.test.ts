/**
 * Tests for door game state machine, actions, combat, and endings
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';

import { Door_Game } from './door-game';
import { Game_State_Factory, Game_State_Validator, Game_State_Updater } from './game-state';
import { Action_Handler } from './action-handler';
import { Ending_Resolver } from './ending-resolver';
import { Score_Calculator } from './score-calculator';
import { Combat_System, DEFAULT_RANDOM_SOURCE, RandomSource } from './combat-system';
import {
  Game_State,
  PLAYER_MAX_HP,
  MAX_TURNS,
  VALID_ITEM_IDS,
} from './door-models';

describe('Door Game State Validation', () => {
  it('should create a valid new game state', () => {
    const state = Game_State_Factory.createNewGame();
    expect(Game_State_Validator.isValid(state)).toBe(true);
  });

  it('should validate HP bounds', () => {
    const state = Game_State_Factory.createNewGame();
    expect(state.playerHP).toBe(PLAYER_MAX_HP);
    expect(state.playerHP).toBeGreaterThanOrEqual(0);
    expect(state.playerHP).toBeLessThanOrEqual(PLAYER_MAX_HP);
  });

  it('should validate turn count bounds', () => {
    const state = Game_State_Factory.createNewGame();
    expect(state.turnCount).toBe(0);
    expect(state.turnCount).toBeLessThanOrEqual(MAX_TURNS);
  });

  it('should detect invalid HP', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = -1;
    expect(Game_State_Validator.isValid(state)).toBe(false);

    state.playerHP = PLAYER_MAX_HP + 1;
    expect(Game_State_Validator.isValid(state)).toBe(false);
  });

  it('should detect invalid turn count', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = -1;
    expect(Game_State_Validator.isValid(state)).toBe(false);

    state.turnCount = MAX_TURNS + 1;
    expect(Game_State_Validator.isValid(state)).toBe(false);
  });

  it('should detect invalid inventory items', () => {
    const state = Game_State_Factory.createNewGame();
    state.inventory = ['invalid_item' as any];
    expect(Game_State_Validator.isValid(state)).toBe(false);
  });

  it('should detect invalid ending flag', () => {
    const state = Game_State_Factory.createNewGame();
    state.ending_flag = 'invalid_ending' as any;
    expect(Game_State_Validator.isValid(state)).toBe(false);
  });

  it('should validate individual invariants', () => {
    const state = Game_State_Factory.createNewGame();

    expect(Game_State_Validator.validateInvariant(state, 'hp_bounds')).toBe(true);
    expect(Game_State_Validator.validateInvariant(state, 'inventory_valid')).toBe(true);
    expect(Game_State_Validator.validateInvariant(state, 'turn_count_valid')).toBe(true);
    expect(Game_State_Validator.validateInvariant(state, 'ending_flag_valid')).toBe(true);
  });
});

describe('Game State Updates', () => {
  it('should increment turn count', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Game_State_Updater.incrementTurn(state);

    expect(updated.turnCount).toBe(1);
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should cap turn count at MAX_TURNS', () => {
    let state = Game_State_Factory.createNewGame();
    state.turnCount = MAX_TURNS;

    const updated = Game_State_Updater.incrementTurn(state);
    expect(updated.turnCount).toBe(MAX_TURNS);
  });

  it('should add items to inventory', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Game_State_Updater.addItem(state, 'rope');

    expect(updated.inventory).toContain('rope');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should remove items from inventory', () => {
    let state = Game_State_Factory.createNewGame();
    state = Game_State_Updater.addItem(state, 'rope');
    const updated = Game_State_Updater.removeItem(state, 'rope');

    expect(updated.inventory).not.toContain('rope');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should update HP with bounds', () => {
    const state = Game_State_Factory.createNewGame();

    // Positive delta
    const healed = Game_State_Updater.updateHP(state, 10);
    expect(healed.playerHP).toBe(PLAYER_MAX_HP); // Already at max

    // Negative delta
    const damaged = Game_State_Updater.updateHP(state, -20);
    expect(damaged.playerHP).toBe(80);
    expect(Game_State_Validator.isValid(damaged)).toBe(true);

    // Clamp to 0
    const defeated = Game_State_Updater.updateHP(state, -200);
    expect(defeated.playerHP).toBe(0);
  });

  it('should record choices', () => {
    const state = Game_State_Factory.createNewGame();
    let updated = Game_State_Updater.recordChoice(state, 'patrol');
    updated = Game_State_Updater.recordChoice(updated, 'fix');

    expect(updated.choices).toEqual(['patrol', 'fix']);
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should set ending flag', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Game_State_Updater.setEnding(state, 'shutdown');

    expect(updated.ending_flag).toBe('shutdown');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should reject invalid ending code', () => {
    const state = Game_State_Factory.createNewGame();
    expect(() => {
      Game_State_Updater.setEnding(state, 'invalid_ending' as any);
    }).toThrow();
  });
});

describe('Action Handler', () => {
  it('should recognize valid actions', () => {
    expect(Action_Handler.isValidAction('patrol')).toBe(true);
    expect(Action_Handler.isValidAction('fix')).toBe(true);
    expect(Action_Handler.isValidAction('talk')).toBe(true);
    expect(Action_Handler.isValidAction('fight')).toBe(true);
    expect(Action_Handler.isValidAction('invalid')).toBe(false);
  });

  it('should handle patrol action', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Action_Handler.patrol(state);

    expect(updated.choices).toContain('patrol');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should handle fix action', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Action_Handler.fix(state);

    expect(updated.choices).toContain('fix');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should handle talk action', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Action_Handler.talk(state);

    expect(updated.choices).toContain('talk');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should handle fight action', () => {
    const state = Game_State_Factory.createNewGame();
    const updated = Action_Handler.fight(state);

    expect(updated.choices).toContain('fight');
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should get action handler by code', () => {
    const handler = Action_Handler.getHandler('patrol');
    const state = Game_State_Factory.createNewGame();
    const updated = handler(state);

    expect(updated.choices).toContain('patrol');
  });

  it('should throw on unknown action', () => {
    expect(() => {
      Action_Handler.getHandler('unknown_action');
    }).toThrow();
  });
});

describe('Ending Resolution', () => {
  it('should identify defeat ending', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = 0;

    const ending = Ending_Resolver.resolveEnding(state);
    expect(ending).toBe('defeat');
  });

  it('should identify shutdown ending', () => {
    let state = Game_State_Factory.createNewGame();
    state = Game_State_Updater.recordChoice(state, 'talk');
    state = Game_State_Updater.recordChoice(state, 'fix');

    const ending = Ending_Resolver.resolveEnding(state);
    expect(ending).toBe('shutdown');
  });

  it('should have all 4 ending definitions', () => {
    const endings = Ending_Resolver.getAllEndings();
    expect(endings.length).toBe(4);
    expect(endings.map((e) => e.code)).toContain('defeat');
    expect(endings.map((e) => e.code)).toContain('shutdown');
    expect(endings.map((e) => e.code)).toContain('stay');
    expect(endings.map((e) => e.code)).toContain('let_them_go');
  });

  it('should return ending with narrative', () => {
    const ending = Ending_Resolver.getEnding('shutdown');
    expect(ending.code).toBe('shutdown');
    expect(ending.title).toBeTruthy();
    expect(ending.narrative).toBeTruthy();
    expect(ending.score_multiplier).toBeGreaterThan(0);
  });
});

describe('Score Calculator', () => {
  it('should calculate score from game state', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = 5;
    state.playerHP = 80;

    const score = Score_Calculator.calculateScore(state, 'shutdown');
    expect(score).toBeGreaterThan(0);
    expect(Number.isInteger(score)).toBe(true);
  });

  it('should apply score multiplier', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = 10;
    state.playerHP = 100;

    const shutdown_score = Score_Calculator.calculateScore(state, 'shutdown');
    const defeat_score = Score_Calculator.calculateScore(state, 'defeat');

    expect(shutdown_score).toBeGreaterThan(defeat_score);
  });

  it('should qualify scores for hall of fame', () => {
    const empty_hof: any[] = [];
    expect(Score_Calculator.qualifiesForHallOfFame(100, empty_hof)).toBe(true);

    const full_hof = Array(10)
      .fill(null)
      .map((_, i) => ({
        playerName: `Player${i}`,
        score: 100 - i * 10,
        timestamp: new Date(),
        ending: 'shutdown' as const,
      }));

    expect(Score_Calculator.qualifiesForHallOfFame(50, full_hof)).toBe(true);
    expect(Score_Calculator.qualifiesForHallOfFame(5, full_hof)).toBe(false);
  });

  it('should add score to hall of fame', () => {
    const hof: any[] = [];
    const updated = Score_Calculator.addToHallOfFame(hof, 'Player1', 150, 'shutdown');

    expect(updated.length).toBe(1);
    expect(updated[0].playerName).toBe('Player1');
    expect(updated[0].score).toBe(150);
  });

  it('should maintain top 10 scores', () => {
    let hof: any[] = [];

    for (let i = 0; i < 15; i++) {
      hof = Score_Calculator.addToHallOfFame(
        hof,
        `Player${i}`,
        1000 - i * 10,
        'shutdown'
      );
    }

    expect(hof.length).toBe(10);
    expect(hof[0].score).toBe(1000);
    expect(hof[9].score).toBe(910);
  });

  it('should format hall of fame for display', () => {
    const entries = [
      {
        playerName: 'Echo',
        score: 450,
        timestamp: new Date('2024-01-15'),
        ending: 'shutdown' as const,
      },
      {
        playerName: 'Phantom',
        score: 400,
        timestamp: new Date('2024-01-14'),
        ending: 'stay' as const,
      },
    ];

    const display = Score_Calculator.formatHallOfFameDisplay(entries);
    const display_text = display.join('\n');

    expect(display_text).toContain('Echo');
    expect(display_text).toContain('Phantom');
    expect(display_text).toContain('450');
    expect(display_text).toContain('400');

    // Check that all lines fit in 80 columns
    display.forEach((line) => {
      expect(line.length).toBeLessThanOrEqual(80);
    });
  });
});

describe('Door Game Controller', () => {
  let game: Door_Game;

  beforeEach(() => {
    game = new Door_Game();
  });

  it('should start a new game', () => {
    const state = game.startNewGame();
    expect(state.playerHP).toBe(PLAYER_MAX_HP);
    expect(state.turnCount).toBe(0);
    expect(state.choices.length).toBe(0);
    expect(Game_State_Validator.isValid(state)).toBe(true);
  });

  it('should track if game is over', () => {
    const state = game.startNewGame();
    expect(game.isGameOver()).toBe(false);

    state.playerHP = 0;
    expect(game.isGameOver()).toBe(true);
  });

  it('should submit actions', () => {
    game.startNewGame();
    const updated = game.submitAction('patrol');

    expect(updated.choices).toContain('patrol');
    expect(updated.turnCount).toBe(1);
    expect(Game_State_Validator.isValid(updated)).toBe(true);
  });

  it('should resolve endings', () => {
    game.startNewGame();
    const ending = game.resolveEnding();

    expect(['defeat', 'shutdown', 'stay', 'let_them_go']).toContain(ending);
  });

  it('should calculate scores', () => {
    game.startNewGame();
    const score = game.getCurrentScore();

    expect(score).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(score)).toBe(true);
  });

  it('should submit scores to hall of fame', () => {
    game.startNewGame();
    const submitted = game.submitScore('TestPlayer');

    expect(typeof submitted).toBe('boolean');
    const hof = game.getHallOfFame();
    expect(hof.length).toBeGreaterThanOrEqual(0);
  });

  it('should track hall of fame', () => {
    game.startNewGame();
    game.submitScore('Player1');
    game.startNewGame();
    game.submitScore('Player2');

    const hof = game.getHallOfFame();
    expect(hof.length).toBeGreaterThanOrEqual(1);
  });

  it('should end games', () => {
    game.startNewGame();
    expect(game.hasGameInProgress()).toBe(true);

    game.endGame();
    expect(game.getCurrentGameState()).toBe(null);
    expect(game.hasGameInProgress()).toBe(false);
  });
});

describe('Property-Based Tests: Game State Validity', () => {
  it('should maintain valid game state after any action sequence', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(
            fc.constant('patrol'),
            fc.constant('fix'),
            fc.constant('talk'),
            fc.constant('fight')
          ),
          { minLength: 0, maxLength: 100 }
        ),
        (actions) => {
          let state = Game_State_Factory.createNewGame();

          for (const action of actions) {
            if (state.turnCount >= MAX_TURNS || state.playerHP <= 0) {
              break; // Stop if game is over
            }

            if (Action_Handler.isValidAction(action)) {
              try {
                const handler = Action_Handler.getHandler(action);
                state = handler(state);
                state = Game_State_Updater.incrementTurn(state);
              } catch {
                // If action fails, state should still be valid
              }
            }

            // After each action, state must be valid
            expect(Game_State_Validator.isValid(state)).toBe(true);
            expect(state.playerHP).toBeGreaterThanOrEqual(0);
            expect(state.playerHP).toBeLessThanOrEqual(PLAYER_MAX_HP);
            expect(state.turnCount).toBeGreaterThanOrEqual(0);
            expect(state.turnCount).toBeLessThanOrEqual(MAX_TURNS);
          }

          // Final state must be valid
          expect(Game_State_Validator.isValid(state)).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain valid HP bounds', () => {
    fc.assert(
      fc.property(fc.integer(-100, 100), (delta) => {
        const state = Game_State_Factory.createNewGame();
        const updated = Game_State_Updater.updateHP(state, delta);

        expect(updated.playerHP).toBeGreaterThanOrEqual(0);
        expect(updated.playerHP).toBeLessThanOrEqual(PLAYER_MAX_HP);
        expect(Game_State_Validator.isValid(updated)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should handle multiple items in inventory', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.oneof(...VALID_ITEM_IDS.map((id) => fc.constant(id))),
          { maxLength: 10 }
        ),
        (items) => {
          let state = Game_State_Factory.createNewGame();

          for (const item of items) {
            if (VALID_ITEM_IDS.includes(item)) {
              state = Game_State_Updater.addItem(state, item);
              expect(Game_State_Validator.isValid(state)).toBe(true);
            }
          }

          return state.inventory.length <= 10;
        }
      ),
      { numRuns: 50 }
    );
  });
});

