/**
 * Tests for Hall of Fame Storage
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  saveHallOfFame,
  loadHallOfFame,
  saveCurrentScore,
  loadCurrentScore,
  clearCurrentScore,
  clearHallOfFame,
  submitScoreToHallOfFame,
} from './hall-of-fame-storage';
import { HallOfFameEntry } from './score-calculator';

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

describe('hall-of-fame-storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('saveHallOfFame and loadHallOfFame', () => {
    it('should save and load Hall of Fame', () => {
      const entries: HallOfFameEntry[] = [
        {
          playerName: 'Hero',
          score: 1000,
          timestamp: new Date('2024-01-01'),
          ending: 'victory',
        },
        {
          playerName: 'Brave',
          score: 500,
          timestamp: new Date('2024-01-02'),
          ending: 'escape',
        },
      ];

      const saved = saveHallOfFame(entries);
      expect(saved).toBe(true);

      const loaded = loadHallOfFame();
      expect(loaded).toHaveLength(2);
      expect(loaded[0].playerName).toBe('Hero');
      expect(loaded[0].score).toBe(1000);
      expect(loaded[1].playerName).toBe('Brave');
    });

    it('should sort by score descending on load', () => {
      const entries: HallOfFameEntry[] = [
        {
          playerName: 'Low',
          score: 100,
          timestamp: new Date(),
          ending: 'defeat',
        },
        {
          playerName: 'High',
          score: 1000,
          timestamp: new Date(),
          ending: 'victory',
        },
      ];

      saveHallOfFame(entries);
      const loaded = loadHallOfFame();

      expect(loaded[0].score).toBe(1000);
      expect(loaded[1].score).toBe(100);
    });

    it('should return empty array if nothing stored', () => {
      const loaded = loadHallOfFame();
      expect(loaded).toEqual([]);
    });

    it('should return empty array on corrupted data', () => {
      localStorage.setItem('ghostnet:halloffame', 'invalid json {');
      const loaded = loadHallOfFame();
      expect(loaded).toEqual([]);
    });
  });

  describe('saveCurrentScore and loadCurrentScore', () => {
    it('should save and load current score', () => {
      const saved = saveCurrentScore(1500, 'victory');
      expect(saved).toBe(true);

      const loaded = loadCurrentScore();
      expect(loaded).not.toBeNull();
      expect(loaded?.score).toBe(1500);
      expect(loaded?.ending).toBe('victory');
    });

    it('should return null if no current score', () => {
      const loaded = loadCurrentScore();
      expect(loaded).toBeNull();
    });

    it('should overwrite previous current score', () => {
      saveCurrentScore(1000, 'escape');
      saveCurrentScore(2000, 'victory');

      const loaded = loadCurrentScore();
      expect(loaded?.score).toBe(2000);
      expect(loaded?.ending).toBe('victory');
    });
  });

  describe('clearCurrentScore', () => {
    it('should clear current score', () => {
      saveCurrentScore(1000, 'victory');
      const cleared = clearCurrentScore();
      expect(cleared).toBe(true);

      const loaded = loadCurrentScore();
      expect(loaded).toBeNull();
    });
  });

  describe('clearHallOfFame', () => {
    it('should clear all Hall of Fame entries', () => {
      const entries: HallOfFameEntry[] = [
        {
          playerName: 'Test',
          score: 1000,
          timestamp: new Date(),
          ending: 'victory',
        },
      ];

      saveHallOfFame(entries);
      const cleared = clearHallOfFame();
      expect(cleared).toBe(true);

      const loaded = loadHallOfFame();
      expect(loaded).toEqual([]);
    });
  });

  describe('submitScoreToHallOfFame', () => {
    it('should add score to empty Hall of Fame', () => {
      const result = submitScoreToHallOfFame('Player1', 1000, 'victory');

      expect(result).toHaveLength(1);
      expect(result[0].playerName).toBe('Player1');
      expect(result[0].score).toBe(1000);

      const loaded = loadHallOfFame();
      expect(loaded).toHaveLength(1);
    });

    it('should add score higher than existing', () => {
      submitScoreToHallOfFame('Player1', 1000, 'victory');
      const result = submitScoreToHallOfFame('Player2', 2000, 'victory');

      expect(result).toHaveLength(2);
      expect(result[0].score).toBe(2000); // Sorted descending
      expect(result[1].score).toBe(1000);
    });

    it('should not add score lower than lowest in top 10', () => {
      // Fill with 10 scores
      for (let i = 0; i < 10; i++) {
        submitScoreToHallOfFame(`Player${i}`, 1000 + i * 100, 'victory');
      }

      // Try to add score lower than the 10th
      const result = submitScoreToHallOfFame('LowPlayer', 500, 'defeat');

      // Should still have 10, and not contain the low score
      expect(result).toHaveLength(10);
      expect(result.every((e) => e.playerName !== 'LowPlayer')).toBe(true);
    });

    it('should persist to localStorage', () => {
      submitScoreToHallOfFame('Player1', 1000, 'victory');

      const loaded = loadHallOfFame();
      expect(loaded).toHaveLength(1);
      expect(loaded[0].playerName).toBe('Player1');
    });
  });
});
