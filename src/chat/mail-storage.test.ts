/**
 * Tests for Mail Storage
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  markMailAsRead,
  isMailRead,
  getUnreadMailCount,
  clearMailReadState,
} from './mail-storage';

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

describe('mail-storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('markMailAsRead and isMailRead', () => {
    it('should mark mail as read', () => {
      const result = markMailAsRead();
      expect(result).toBe(true);

      const isRead = isMailRead();
      expect(isRead).toBe(true);
    });

    it('should start with mail unread', () => {
      const isRead = isMailRead();
      expect(isRead).toBe(false);
    });

    it('should persist read state across calls', () => {
      markMailAsRead();

      // Check multiple times
      expect(isMailRead()).toBe(true);
      expect(isMailRead()).toBe(true);
    });
  });

  describe('getUnreadMailCount', () => {
    it('should return 1 when mail is unread', () => {
      const count = getUnreadMailCount();
      expect(count).toBe(1);
    });

    it('should return 0 when mail is read', () => {
      markMailAsRead();
      const count = getUnreadMailCount();
      expect(count).toBe(0);
    });
  });

  describe('clearMailReadState', () => {
    it('should clear read state', () => {
      markMailAsRead();
      expect(isMailRead()).toBe(true);

      const result = clearMailReadState();
      expect(result).toBe(true);

      expect(isMailRead()).toBe(false);
    });

    it('should return true even if nothing to clear', () => {
      const result = clearMailReadState();
      expect(result).toBe(true);
    });
  });
});
