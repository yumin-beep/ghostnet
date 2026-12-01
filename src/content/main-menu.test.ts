/**
 * Tests for Main Menu
 */

import { describe, it, expect } from 'vitest';
import { getMainMenuANSI } from './main-menu';

describe('main-menu', () => {
  describe('getMainMenuANSI', () => {
    it('should return a string', () => {
      const menu = getMainMenuANSI();
      expect(typeof menu).toBe('string');
    });

    it('should include baud rate in output', () => {
      const menu = getMainMenuANSI('14400');
      expect(menu).toContain('14400');
    });

    it('should include menu items', () => {
      const menu = getMainMenuANSI();
      expect(menu).toContain('Free Board');
      expect(menu).toContain('Humor Board');
      expect(menu).toContain('Game Club');
    });

    it('should include GHOSTNET title', () => {
      const menu = getMainMenuANSI();
      expect(menu).toContain('GhostNet');
    });

    it('should show mail unread count', () => {
      const menu = getMainMenuANSI();
      expect(menu).toMatch(/\[\d+ unread\]/); // count depends on whether the letter was read
    });

    it('should show night shift for door games instead of waiting', () => {
      const menu = getMainMenuANSI();
      expect(menu).toContain('[night shift]');
      expect(menu).not.toContain('[1 waiting]');
    });

    it('should include sysop message', () => {
      const menu = getMainMenuANSI();
      expect(menu).toContain('[SYSOP]');
      expect(menu).toContain('never logged off');
    });

    it('should fit within 80 columns per line', () => {
      const menu = getMainMenuANSI();
      const lines = menu.split('\n');
      
      for (const line of lines) {
        // Strip ANSI codes to get actual visible length
        const stripped = line.replace(/\x1b\[[0-9;]*m/g, '');
        // Some flexibility for ANSI-rendered lines
        expect(stripped.length).toBeLessThanOrEqual(80);
      }
    });

    it('should use correct baud rates', () => {
      for (const baud of ['2400', '9600', '14400', 'unlimited']) {
        const menu = getMainMenuANSI(baud);
        expect(menu).toContain(baud);
      }
    });
  });
});
