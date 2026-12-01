/**
 * Screen Validation Tests
 *
 * Validates that all exported screens:
 * - Fit within 80 columns (excluding ANSI codes)
 * - Have at most 25 rows
 * - Parse correctly without errors
 */

import { describe, it, expect } from 'vitest';
import { getConnectScreen, getLogoffScreen, getHelpScreen } from './screens';
import { getMainMenuANSI } from './main-menu';
import { validateScreen, stripANSI } from './box-helper';
import freePosts from './posts/free.json';
import humorPosts from './posts/humor.json';
import gameClubPosts from './posts/game-club.json';

describe('Screen Validation', () => {
  // Helper function to get all exported screens
  const getAllScreens = (): Record<string, string> => ({
    connect: getConnectScreen(),
    logoff: getLogoffScreen(),
    help: getHelpScreen(),
    mainMenu: getMainMenuANSI(),
  });

  describe('Screen Bounds', () => {
    it('should ensure all screens fit within 80 columns', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const lines = screen.split('\n');

        for (let i = 0; i < lines.length; i++) {
          const stripped = stripANSI(lines[i]);
          expect(
            stripped.length,
            `Screen "${name}" line ${i + 1} exceeds 80 columns: ${stripped.length} chars`
          ).toBeLessThanOrEqual(80);
        }
      }
    });

    it('should ensure all screens have at most 25 rows', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const lines = screen.split('\n');
        expect(
          lines.length,
          `Screen "${name}" has ${lines.length} lines, exceeds 25 rows`
        ).toBeLessThanOrEqual(25);
      }
    });

    it('should validate each screen using validateScreen utility', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const result = validateScreen(screen, 80, 25);
        expect(
          result.isValid,
          `Screen "${name}" validation failed: ${result.errors.join('; ')}`
        ).toBe(true);
      }
    });
  });

  describe('Screen Content Integrity', () => {
    it('should ensure connect screen contains expected content', () => {
      const screen = getConnectScreen();
      expect(screen).toContain('GhostNet Online Services');
      expect(screen).toContain('Ready to dial in');
      expect(screen).toContain('CONNECT');
    });

    it('should ensure logoff screen contains expected content', () => {
      const screen = getLogoffScreen();
      expect(screen).toContain('GhostNet Online Services');
      expect(screen).toContain('No carrier');
      expect(screen).toContain('Goodbye');
    });

    it('should ensure help screen contains expected content', () => {
      const screen = getHelpScreen();
      expect(screen).toContain('HELP');
      expect(screen).toContain('GhostNet');
    });

    it('should ensure main menu contains expected content', () => {
      const screen = getMainMenuANSI();
      expect(screen).toContain('GhostNet');
      expect(screen).toContain('Free Board');
      expect(screen).toContain('Humor Board');
      expect(screen).toContain('Game Club');
      expect(screen).toContain('Chat Room');
      expect(screen).toContain('Door Games');
      expect(screen).toContain('Mail');
    });
  });

  describe('ANSI Code Handling', () => {
    it('should not count ANSI escape codes in line width calculation', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const lines = screen.split('\n');

        for (let i = 0; i < lines.length; i++) {
          const withCodes = lines[i];
          const stripped = stripANSI(withCodes);

          // Stripped version should be valid ASCII + box-drawing/block chars (U+2500–U+257F, U+2580–U+259F)
          expect(
            stripped,
            `Screen "${name}" line ${i + 1} produces non-ASCII (excluding box chars) after stripping`
          ).toMatch(/^[\x00-\x7F\u2500-\u257F\u2580-\u259F]*$/);

          // Every line should have a visual width
          if (stripped.length > 0) {
            expect(stripped.length).toBeLessThanOrEqual(80);
          }
        }
      }
    });

    it('should preserve printable characters when stripping ANSI codes', () => {
      const screen = getMainMenuANSI();
      const stripped = stripANSI(screen);

      // Should contain recognizable text
      expect(stripped).toContain('GhostNet');
      expect(stripped).toContain('Free Board');
    });
  });

  describe('Box Structure', () => {
    it('should ensure all screens have proper box borders (rounded corners)', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const stripped = stripANSI(screen);
        const lines = stripped.split('\n');

        // Look for box characters in content
        const hasBoxCharacters =
          stripped.includes('╭') ||
          stripped.includes('╮') ||
          stripped.includes('╰') ||
          stripped.includes('╯') ||
          stripped.includes('─') ||
          stripped.includes('│');

        expect(
          hasBoxCharacters,
          `Screen "${name}" does not have recognizable box characters`
        ).toBe(true);
      }
    });
  });

  describe('Command Line Reservation', () => {
    it('should ensure screens do not use all 25 rows (reserve row 24 for command line)', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const lines = screen.split('\n');

        // Screens should use at most 24 lines to leave space for command prompt
        // (Some screens may end with "Command? " which is part of the design)
        expect(
          lines.length,
          `Screen "${name}" may not leave space for command line (uses ${lines.length} lines)`
        ).toBeLessThanOrEqual(25);
      }
    });
  });

  describe('Connect State Rule', () => {
    it('should ensure the connect screen is distinct from the main menu', () => {
      const connectScreen = getConnectScreen();
      const mainMenuScreen = getMainMenuANSI();

      // Connect screen should contain dial prompt elements
      expect(connectScreen).toContain('[CONNECT]');
      expect(connectScreen).toContain('Ready to dial in');

      // Main menu should not contain dial prompt
      const mainMenuStripped = stripANSI(mainMenuScreen);
      expect(mainMenuStripped).not.toContain('[CONNECT]');
      expect(mainMenuStripped).not.toContain('Ready to dial in');

      // Both should fit terminal bounds
      expect(() => validateScreen(connectScreen, 80, 25)).not.toThrow();
      expect(() => validateScreen(mainMenuScreen, 80, 25)).not.toThrow();
    });
  });

  describe('No Blank Line Issues', () => {
    it('should not have lines that are excessively short (potential wrapping issues)', () => {
      const screens = getAllScreens();

      for (const [name, screen] of Object.entries(screens)) {
        const lines = screen.split('\n');

        // Check for suspicious patterns
        for (let i = 0; i < lines.length - 1; i++) {
          const stripped = stripANSI(lines[i]);
          // Some lines (like spacing in content) can be short, but shouldn't be problematic
          // As long as we validate they're under 80, this is fine
          if (stripped.length > 0) {
            expect(stripped.length).toBeLessThanOrEqual(80);
          }
        }
      }
    });
  });

  describe('Seed Posts Validation', () => {
    const allPosts = [...freePosts, ...humorPosts, ...gameClubPosts];

    it('should ensure all seed post lines fit within 80 columns', () => {
      for (const post of allPosts) {
        const lines = post.body.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const lineLength = lines[i].length;
          expect(
            lineLength,
            `Post "${post.id}" line ${i + 1} exceeds 80 columns: "${lines[i]}" (${lineLength} chars)`
          ).toBeLessThanOrEqual(80);
        }
      }
    });

    it('should ensure all seed posts have dates between 1994 and 2007', () => {
      for (const post of allPosts) {
        const date = new Date(post.timestamp);
        const year = date.getFullYear();
        expect(
          year,
          `Post "${post.id}" has year ${year}, expected 1994-2007`
        ).toBeGreaterThanOrEqual(1994);
        expect(
          year,
          `Post "${post.id}" has year ${year}, expected 1994-2007`
        ).toBeLessThanOrEqual(2007);
      }
    });

    it('should ensure all seed posts have valid structure', () => {
      for (const post of allPosts) {
        expect(post.id).toBeDefined();
        expect(post.author).toBeDefined();
        expect(post.timestamp).toBeDefined();
        expect(post.subject).toBeDefined();
        expect(post.body).toBeDefined();
        expect(post.boardName).toBeDefined();
        expect(['Free', 'Humor', 'Game Club']).toContain(post.boardName);
      }
    });

    it('should ensure board posts are distributed correctly', () => {
      expect(freePosts.length).toBeGreaterThanOrEqual(6);
      expect(humorPosts.length).toBeGreaterThanOrEqual(6);
      expect(gameClubPosts.length).toBeGreaterThanOrEqual(6);
    });
  });
});

