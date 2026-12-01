/**
 * Tests for pure routing decision functions
 *
 * These are pure functions that determine screen state transitions
 * and input routing without any DOM interaction or side effects.
 * They are testable via fast-check property-based testing.
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  getAppMode,
  shouldExitChat,
  shouldExitDoor,
  shouldExitBoardList,
  isBoardPostDigit,
  getBoardPostNumber,
  shouldReturnToBoard,
  AppMode,
  ScreenContext,
} from './routing-decisions';

describe('Routing Decisions - Pure Functions', () => {
  describe('getAppMode', () => {
    it('returns "chat" for chat_room context', () => {
      expect(getAppMode('chat_room')).toBe('chat');
    });

    it('returns "post" for writing_post context', () => {
      expect(getAppMode('writing_post')).toBe('post');
    });

    it('returns "door" for door_game context', () => {
      expect(getAppMode('door_game')).toBe('door');
    });

    it('returns "board_list" for board_list context', () => {
      expect(getAppMode('board_list')).toBe('board_list');
    });

    it('returns "command" for main_menu context', () => {
      expect(getAppMode('main_menu')).toBe('command');
    });

    it('returns "command" for other context', () => {
      expect(getAppMode('other')).toBe('command');
    });
  });

  describe('shouldExitChat', () => {
    it('exits on lowercase x', () => {
      expect(shouldExitChat('x')).toBe(true);
    });

    it('exits on uppercase X', () => {
      expect(shouldExitChat('X')).toBe(true);
    });

    it('exits on lowercase /q', () => {
      expect(shouldExitChat('/q')).toBe(true);
    });

    it('exits on uppercase /Q', () => {
      expect(shouldExitChat('/Q')).toBe(true);
    });

    it('exits on lowercase t', () => {
      expect(shouldExitChat('t')).toBe(true);
    });

    it('exits on uppercase T', () => {
      expect(shouldExitChat('T')).toBe(true);
    });

    it('exits with leading/trailing whitespace', () => {
      expect(shouldExitChat('  x  ')).toBe(true);
      expect(shouldExitChat('\tx\n')).toBe(true);
      expect(shouldExitChat('  /q  ')).toBe(true);
      expect(shouldExitChat('  t  ')).toBe(true);
    });

    it('does not exit on other commands', () => {
      expect(shouldExitChat('p')).toBe(false);
      expect(shouldExitChat('h')).toBe(false);
      expect(shouldExitChat('hello')).toBe(false);
      expect(shouldExitChat('exit')).toBe(false);
      expect(shouldExitChat('quit')).toBe(false);
    });

    it('does not exit on partial matches', () => {
      expect(shouldExitChat('xi')).toBe(false);
      expect(shouldExitChat('/qq')).toBe(false);
      expect(shouldExitChat('tx')).toBe(false);
    });

    it('property: case-insensitive matching never crashes', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          expect(() => shouldExitChat(input)).not.toThrow();
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('shouldExitDoor', () => {
    it('exits on lowercase x', () => {
      expect(shouldExitDoor('x')).toBe(true);
    });

    it('exits on uppercase X', () => {
      expect(shouldExitDoor('X')).toBe(true);
    });

    it('exits with whitespace', () => {
      expect(shouldExitDoor('  x  ')).toBe(true);
    });

    it('does not exit on other commands', () => {
      expect(shouldExitDoor('t')).toBe(false);
      expect(shouldExitDoor('p')).toBe(false);
      expect(shouldExitDoor('h')).toBe(false);
      expect(shouldExitDoor('1')).toBe(false);
      expect(shouldExitDoor('exit')).toBe(false);
    });

    it('property: handles all string inputs safely', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          expect(() => shouldExitDoor(input)).not.toThrow();
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('shouldExitBoardList', () => {
    it('exits on lowercase t', () => {
      expect(shouldExitBoardList('t')).toBe(true);
    });

    it('exits on uppercase T', () => {
      expect(shouldExitBoardList('T')).toBe(true);
    });

    it('exits with whitespace', () => {
      expect(shouldExitBoardList('  t  ')).toBe(true);
    });

    it('does not exit on p', () => {
      expect(shouldExitBoardList('p')).toBe(false);
    });

    it('does not exit on other commands', () => {
      expect(shouldExitBoardList('x')).toBe(false);
      expect(shouldExitBoardList('1')).toBe(false);
      expect(shouldExitBoardList('h')).toBe(false);
    });
  });

  describe('isBoardPostDigit', () => {
    it('recognizes digits 1-9', () => {
      for (let i = 1; i <= 9; i++) {
        expect(isBoardPostDigit(String(i))).toBe(true);
      }
    });

    it('rejects 0', () => {
      expect(isBoardPostDigit('0')).toBe(false);
    });

    it('rejects digits 10+', () => {
      expect(isBoardPostDigit('10')).toBe(false);
      expect(isBoardPostDigit('99')).toBe(false);
    });

    it('recognizes digits with whitespace', () => {
      expect(isBoardPostDigit('  1  ')).toBe(true);
      expect(isBoardPostDigit('\t5\n')).toBe(true);
    });

    it('rejects non-digits', () => {
      expect(isBoardPostDigit('a')).toBe(false);
      expect(isBoardPostDigit('p')).toBe(false);
      expect(isBoardPostDigit('x')).toBe(false);
      expect(isBoardPostDigit('hello')).toBe(false);
    });

    it('property: handles all string inputs safely', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          expect(() => isBoardPostDigit(input)).not.toThrow();
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('getBoardPostNumber', () => {
    it('extracts digit 1-9', () => {
      for (let i = 1; i <= 9; i++) {
        expect(getBoardPostNumber(String(i))).toBe(i);
      }
    });

    it('extracts digit with whitespace', () => {
      expect(getBoardPostNumber('  5  ')).toBe(5);
      expect(getBoardPostNumber('\t3\n')).toBe(3);
    });

    it('returns null for 0', () => {
      expect(getBoardPostNumber('0')).toBeNull();
    });

    it('returns null for 10+', () => {
      expect(getBoardPostNumber('10')).toBeNull();
      expect(getBoardPostNumber('99')).toBeNull();
    });

    it('returns null for non-digits', () => {
      expect(getBoardPostNumber('a')).toBeNull();
      expect(getBoardPostNumber('x')).toBeNull();
      expect(getBoardPostNumber('hello')).toBeNull();
    });

    it('property: handles all string inputs safely', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          const result = getBoardPostNumber(input);
          expect(result === null || (typeof result === 'number' && result >= 1 && result <= 9)).toBe(true);
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('shouldReturnToBoard', () => {
    it('returns to board on lowercase p', () => {
      expect(shouldReturnToBoard('p')).toBe(true);
    });

    it('returns to board on uppercase P', () => {
      expect(shouldReturnToBoard('P')).toBe(true);
    });

    it('returns to board with whitespace', () => {
      expect(shouldReturnToBoard('  p  ')).toBe(true);
    });

    it('does not return on other commands', () => {
      expect(shouldReturnToBoard('t')).toBe(false);
      expect(shouldReturnToBoard('x')).toBe(false);
      expect(shouldReturnToBoard('1')).toBe(false);
      expect(shouldReturnToBoard('h')).toBe(false);
    });
  });

  describe('Integration: Screen context flow', () => {
    it('chat flow: enter on 5, exit on x/t, default to command mode', () => {
      expect(getAppMode('chat_room')).toBe('chat');
      expect(shouldExitChat('x')).toBe(true);
      expect(shouldExitChat('t')).toBe(true);
      expect(shouldExitChat('hello')).toBe(false);
    });

    it('door flow: enter on 6, exit on x, stays in door mode', () => {
      expect(getAppMode('door_game')).toBe('door');
      expect(shouldExitDoor('x')).toBe(true);
      expect(shouldExitDoor('t')).toBe(false);
    });

    it('board flow: enter on 1-3, digits open posts, t goes to menu, p in post view goes back', () => {
      expect(getAppMode('board_list')).toBe('board_list');
      expect(isBoardPostDigit('1')).toBe(true);
      expect(getBoardPostNumber('1')).toBe(1);
      expect(shouldExitBoardList('t')).toBe(true);
      expect(shouldReturnToBoard('p')).toBe(true);
    });
  });

  describe('Property: All functions handle adversarial input', () => {
    it('all routing functions never throw on arbitrary input', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          expect(() => {
            getAppMode(input as ScreenContext);
            shouldExitChat(input);
            shouldExitDoor(input);
            shouldExitBoardList(input);
            isBoardPostDigit(input);
            getBoardPostNumber(input);
            shouldReturnToBoard(input);
          }).not.toThrow();
        }),
        { numRuns: 200 }
      );
    });

    it('boolean results are consistent', () => {
      fc.assert(
        fc.property(fc.string(), (input) => {
          const r1 = shouldExitChat(input);
          const r2 = shouldExitChat(input); // Same input should give same result
          expect(r1).toBe(r2);

          const d1 = shouldExitDoor(input);
          const d2 = shouldExitDoor(input);
          expect(d1).toBe(d2);
        }),
        { numRuns: 100 }
      );
    });
  });
});
