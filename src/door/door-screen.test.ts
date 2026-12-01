/**
 * Tests for door game screen rendering
 */

import { describe, it, expect } from 'vitest';
import { Game_State_Factory } from './game-state';
import { Score_Calculator } from './score-calculator';
import { renderGamePlayScreen, renderEndingScreen, renderHallOfFameScreen } from './door-screen';

describe('Door Game Screen Rendering', () => {
  it('should render gameplay screen with 25 lines', () => {
    const state = Game_State_Factory.createNewGame();
    const screen = renderGamePlayScreen(state);
    const lines = screen.split('\n');

    expect(lines.length).toBe(25);
  });

  it('should render gameplay screen with lines ≤ 80 columns', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = 50;
    state.inventory = ['rope', 'circuit_board'];

    const screen = renderGamePlayScreen(state);
    const lines = screen.split('\n');

    for (const line of lines) {
      // Strip ANSI codes to get actual visible length
      const cleanLine = line.replace(/\x1b\[[\d;]*m/g, '');
      expect(cleanLine.length).toBeLessThanOrEqual(80);
    }
  });

  it('should render ending screen with 25 lines', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = 10;
    state.playerHP = 75;

    const score = Score_Calculator.calculateScore(state, 'shutdown');
    const screen = renderEndingScreen(state, 'shutdown', score);
    const lines = screen.split('\n');

    expect(lines.length).toBe(25);
  });

  it('should render ending screen with lines ≤ 80 columns', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = 10;
    state.playerHP = 100;

    const score = Score_Calculator.calculateScore(state, 'let_them_go');
    const screen = renderEndingScreen(state, 'let_them_go', score);
    const lines = screen.split('\n');

    for (const line of lines) {
      const cleanLine = line.replace(/\x1b\[[\d;]*m/g, '');
      expect(cleanLine.length).toBeLessThanOrEqual(80);
    }
  });

  it('should render hall of fame screen with 25 lines', () => {
    const entries = [
      {
        playerName: 'Echo',
        score: 450,
        timestamp: new Date(),
        ending: 'shutdown' as const,
      },
      {
        playerName: 'Phantom',
        score: 400,
        timestamp: new Date(),
        ending: 'stay' as const,
      },
    ];

    const screen = renderHallOfFameScreen(entries);
    const lines = screen.split('\n');

    expect(lines.length).toBe(25);
  });

  it('should render hall of fame screen with lines ≤ 80 columns', () => {
    const entries = [
      {
        playerName: 'Echo',
        score: 450,
        timestamp: new Date(),
        ending: 'shutdown' as const,
      },
      {
        playerName: 'VeryLongPlayerNameThatExceedsSixteen',
        score: 350,
        timestamp: new Date(),
        ending: 'defeat' as const,
      },
    ];

    const screen = renderHallOfFameScreen(entries);
    const lines = screen.split('\n');

    for (const line of lines) {
      const cleanLine = line.replace(/\x1b\[[\d;]*m/g, '');
      expect(cleanLine.length).toBeLessThanOrEqual(80);
    }
  });

  it('should render empty hall of fame', () => {
    const screen = renderHallOfFameScreen([]);
    const lines = screen.split('\n');

    expect(lines.length).toBe(25);
    expect(screen).toContain('No scores recorded yet');
  });

  it('should handle all 4 ending types', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = 5;
    state.playerHP = 50;

    const endings: Array<'defeat' | 'shutdown' | 'stay' | 'let_them_go'> = [
      'defeat',
      'shutdown',
      'stay',
      'let_them_go',
    ];

    for (const ending of endings) {
      const score = Score_Calculator.calculateScore(state, ending);
      const screen = renderEndingScreen(state, ending, score);
      const lines = screen.split('\n');

      expect(lines.length).toBe(25);
      for (const line of lines) {
        const cleanLine = line.replace(/\x1b\[[\d;]*m/g, '');
        expect(cleanLine.length).toBeLessThanOrEqual(80);
      }
    }
  });

  it('should show inventory items in gameplay screen', () => {
    const state = Game_State_Factory.createNewGame();
    state.inventory = ['rope', 'memory_shard'];

    const screen = renderGamePlayScreen(state);
    expect(screen).toContain('Rope');
    expect(screen).toContain('Memory Shard');
  });

  it('should show HP in gameplay screen', () => {
    const state = Game_State_Factory.createNewGame();
    state.playerHP = 75;

    const screen = renderGamePlayScreen(state);
    expect(screen).toContain('75');
    expect(screen).toContain('HP');
  });

  it('should show turn count in gameplay screen', () => {
    const state = Game_State_Factory.createNewGame();
    state.turnCount = 5;

    const screen = renderGamePlayScreen(state);
    expect(screen).toContain('Turn 5/10');
  });
});
