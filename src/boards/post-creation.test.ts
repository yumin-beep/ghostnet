/**
 * Tests for Post Creation
 */

import { describe, it, expect } from 'vitest';
import { createUserPost, getInWorldDate, formatDateForStorage } from './post-creation';

describe('post-creation', () => {
  describe('createUserPost', () => {
    it('should create a valid user post', () => {
      const post = createUserPost('Test Subject', 'Test body', 'Free');

      expect(post.author).toBe('You');
      expect(post.subject).toBe('Test Subject');
      expect(post.body).toBe('Test body');
      expect(post.boardName).toBe('Free');
      expect(post.haunting).toBe(false);
      expect(post.id).toBeDefined();
      expect(post.id).toMatch(/^user-/);
      expect(post.timestamp).toBeInstanceOf(Date);
    });

    it('should trim whitespace from subject and body', () => {
      const post = createUserPost('  Subject  ', '  Body  ', 'Humor');

      expect(post.subject).toBe('Subject');
      expect(post.body).toBe('Body');
    });

    it('should preserve newlines in body', () => {
      const body = 'Line 1\nLine 2\nLine 3';
      const post = createUserPost('Subject', body, 'Game Club');

      expect(post.body).toBe(body);
    });

    it('should generate unique IDs', () => {
      const post1 = createUserPost('S1', 'B1', 'Free');
      const post2 = createUserPost('S2', 'B2', 'Free');

      expect(post1.id).not.toBe(post2.id);
    });

    it('should work with all board names', () => {
      const boards: Array<"Free" | "Humor" | "Game Club"> = ['Free', 'Humor', 'Game Club'];

      for (const board of boards) {
        const post = createUserPost('Subject', 'Body', board);
        expect(post.boardName).toBe(board);
      }
    });
  });

  describe('getInWorldDate', () => {
    it('should return a Date instance', () => {
      const date = getInWorldDate();
      expect(date).toBeInstanceOf(Date);
    });

    it('should return a valid date', () => {
      const date = getInWorldDate();
      expect(!isNaN(date.getTime())).toBe(true);
    });
  });

  describe('formatDateForStorage', () => {
    it('should format date as ISO string without milliseconds', () => {
      const date = new Date('2024-01-15T14:30:45.123Z');
      const formatted = formatDateForStorage(date);

      expect(formatted).toBe('2024-01-15T14:30:45Z');
    });

    it('should not include milliseconds', () => {
      const date = new Date('2024-06-20T23:59:59.999Z');
      const formatted = formatDateForStorage(date);

      expect(formatted).not.toContain('.');
    });
  });
});
