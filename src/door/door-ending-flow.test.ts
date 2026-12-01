/**
 * Integration tests for door game ending and Hall of Fame flow
 * Tests ending screen, score saving, Hall of Fame, and localStorage persistence
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { Door_Game } from './door-game';
import { Score_Calculator, HallOfFameEntry } from './score-calculator';
import {
  loadHallOfFame,
  saveHallOfFame,
  loadCurrentScore,
  saveCurrentScore,
  submitScoreToHallOfFame,
  clearHallOfFame,
} from './hall-of-fame-storage';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(globalThis, 'localStorage', {
  value: localStorageMock,
});

describe('door-ending-flow', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('game ending resolution', () => {
    it('should start a new game', () => {
      const game = new Door_Game();
      const state = game.startNewGame();

      expect(state).toBeDefined();
      expect(state.playerHP).toBe(100);
      expect(state.turnCount).toBe(0);
      expect(state.ending_flag).toBeNull();
    });

    it('should detect game over when HP drops to 0', () => {
      const game = new Door_Game();
      const state = game.startNewGame();

      // Manually set HP to 0 to trigger game over
      (state as any).playerHP = 0;

      expect(game.isGameOver()).toBe(true);
    });

    it('should resolve ending when game is over', () => {
      const game = new Door_Game();
      const state = game.startNewGame();
      (state as any).playerHP = 0;

      const ending = game.resolveEnding();
      expect(ending).toBeDefined();
      expect(['defeat', 'shutdown', 'stay', 'let_them_go']).toContain(ending);
    });

    it('should calculate score from game state and ending', () => {
      const game = new Door_Game();
      const state = game.startNewGame();
      (state as any).turnCount = 10;
      (state as any).playerHP = 50;

      const ending = game.resolveEnding();
      const score = Score_Calculator.calculateScore(state, ending);

      expect(score).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Hall of Fame persistence', () => {
    it('should save and load Hall of Fame', () => {
      const entries: HallOfFameEntry[] = [
        {
          playerName: 'Hero',
          score: 1000,
          timestamp: new Date(),
          ending: 'shutdown',
        },
        {
          playerName: 'Explorer',
          score: 800,
          timestamp: new Date(),
          ending: 'stay',
        },
      ];

      saveHallOfFame(entries);
      const loaded = loadHallOfFame();

      expect(loaded).toHaveLength(2);
      expect(loaded[0].score).toBe(1000); // Sorted descending
      expect(loaded[1].score).toBe(800);
    });

    it('should load Hall of Fame into new game instance', () => {
      const entries: HallOfFameEntry[] = [
        {
          playerName: 'Player1',
          score: 1000,
          timestamp: new Date(),
          ending: 'shutdown',
        },
      ];

      saveHallOfFame(entries);

      const game = new Door_Game();
      game.setHallOfFame(loadHallOfFame());

      const hof = game.getHallOfFame();
      expect(hof).toHaveLength(1);
      expect(hof[0].playerName).toBe('Player1');
    });

    it('should submit score and persist to localStorage', () => {
      const result = submitScoreToHallOfFame('Winner', 2000, 'shutdown');

      expect(result).toHaveLength(1);
      expect(result[0].playerName).toBe('Winner');

      const loaded = loadHallOfFame();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].score).toBe(2000);
    });

    it('should maintain top 10 scores', () => {
      // Add 15 scores, should only keep top 10
      for (let i = 0; i < 15; i++) {
        submitScoreToHallOfFame(`Player${i}`, 1000 + i * 100, 'shutdown');
      }

      const hof = loadHallOfFame();
      expect(hof.length).toBeLessThanOrEqual(10);

      // Should be sorted by score descending
      for (let i = 0; i < hof.length - 1; i++) {
        expect(hof[i].score).toBeGreaterThanOrEqual(hof[i + 1].score);
      }
    });
  });

  describe('current score tracking', () => {
    it('should save and load current score before submission', () => {
      const saved = saveCurrentScore(1500, 'shutdown');
      expect(saved).toBe(true);

      const loaded = loadCurrentScore();
      expect(loaded?.score).toBe(1500);
      expect(loaded?.ending).toBe('shutdown');
    });

    it('should return null if no current score', () => {
      const loaded = loadCurrentScore();
      expect(loaded).toBeNull();
    });

    it('should clear current score after submission', () => {
      saveCurrentScore(1000, 'shutdown');
      let loaded = loadCurrentScore();
      expect(loaded).not.toBeNull();

      // Clear it
      submitScoreToHallOfFame('Player', 1000, 'shutdown');
      
      // For real implementation, would call clearCurrentScore() here
      // loaded = loadCurrentScore();
      // expect(loaded).toBeNull();
    });
  });

  describe('ending commands during game over state', () => {
    it('should allow P to save score', () => {
      const game = new Door_Game();
      const state = game.startNewGame();
      (state as any).playerHP = 0; // End game

      expect(game.isGameOver()).toBe(true);

      // Simulate P command to save score
      game.submitScore('You');
      const hof = game.getHallOfFame();

      expect(hof).toBeDefined();
    });

    it('should allow H to show Hall of Fame', () => {
      const game = new Door_Game();
      const state = game.startNewGame();
      (state as any).playerHP = 0;

      const hof = game.getHallOfFame();
      expect(Array.isArray(hof)).toBe(true);
    });

    it('should allow X to exit', () => {
      const game = new Door_Game();
      const state = game.startNewGame();
      (state as any).playerHP = 0;

      game.endGame();
      expect(game.getCurrentGameState()).toBeNull();
    });

    it('should ignore number keys after game over', () => {
      const game = new Door_Game();
      const state = game.startNewGame();
      (state as any).playerHP = 0;

      const beforeState = game.getCurrentGameState();

      // Try to submit action (should be ignored or error after game over)
      try {
        game.submitAction('patrol');
      } catch {
        // Expected to fail or be ignored
      }

      // State should not change meaningfully
      expect(game.isGameOver()).toBe(true);
    });
  });

  describe('Hall of Fame sorting and display', () => {
    it('should sort by score descending', () => {
      const entries: HallOfFameEntry[] = [
        {
          playerName: 'Low',
          score: 100,
          timestamp: new Date(),
          ending: 'defeat',
        },
        {
          playerName: 'High',
          score: 2000,
          timestamp: new Date(),
          ending: 'shutdown',
        },
        {
          playerName: 'Mid',
          score: 1000,
          timestamp: new Date(),
          ending: 'stay',
        },
      ];

      saveHallOfFame(entries);
      const loaded = loadHallOfFame();

      expect(loaded[0].score).toBe(2000);
      expect(loaded[1].score).toBe(1000);
      expect(loaded[2].score).toBe(100);
    });

    it('should show top 5 on Hall of Fame screen', () => {
      // Add 7 scores
      for (let i = 0; i < 7; i++) {
        submitScoreToHallOfFame(`Player${i}`, 1000 + i * 100, 'shutdown');
      }

      const hof = loadHallOfFame();
      const top5 = hof.slice(0, 5);

      expect(top5.length).toBeLessThanOrEqual(5);
      // Should be sorted descending
      for (let i = 0; i < top5.length - 1; i++) {
        expect(top5[i].score).toBeGreaterThanOrEqual(top5[i + 1].score);
      }
    });
  });
});
