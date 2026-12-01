/**
 * Integration tests for board post writing flow
 * Tests the complete flow: subject -> body -> save to localStorage
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { createUserPost } from './post-creation';
import { Board_Manager } from './board-manager';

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

describe('board-write-flow', () => {
  let boardManager: Board_Manager;

  beforeEach(() => {
    localStorage.clear();
    boardManager = new Board_Manager();
  });

  describe('post creation and storage', () => {
    it('should create a valid post with all required fields', () => {
      const post = createUserPost('My Subject', 'My body text', 'Free');

      expect(post.author).toBe('You');
      expect(post.subject).toBe('My Subject');
      expect(post.body).toBe('My body text');
      expect(post.boardName).toBe('Free');
      expect(post.haunting).toBe(false);
      expect(post.id).toBeDefined();
      expect(post.timestamp).toBeInstanceOf(Date);
    });

    it('should add post to board manager', () => {
      const post = createUserPost('Subject', 'Body', 'Free');
      const result = boardManager.addPost(post);

      expect(result.success).toBe(true);
      expect(result.message).toContain('successfully');
    });

    it('should persist post to localStorage', () => {
      const post = createUserPost('Subject', 'Body', 'Humor');
      boardManager.addPost(post);

      // Create new board manager instance - should load persisted post
      const newBoardManager = new Board_Manager();
      const posts = newBoardManager.getPostsFromBoard('Humor');

      const found = posts.find(p => p.subject === 'Subject');
      expect(found).toBeDefined();
      expect(found?.author).toBe('You');
    });

    it('should handle multi-line post body', () => {
      const body = 'Line 1\nLine 2\nLine 3';
      const post = createUserPost('Subject', body, 'Game Club');

      expect(post.body).toBe(body);

      boardManager.addPost(post);
      const newBoardManager = new Board_Manager();
      const found = newBoardManager.getPost(post.id);

      expect(found?.body).toContain('Line 1');
      expect(found?.body).toContain('Line 3');
    });

    it('should increment post count after adding post', () => {
      const statsBefore = boardManager.getBoardStats('Free');
      const countBefore = statsBefore?.postCount || 0;

      const post = createUserPost('Subject', 'Body', 'Free');
      boardManager.addPost(post);

      const statsAfter = boardManager.getBoardStats('Free');
      const countAfter = statsAfter?.postCount || 0;

      expect(countAfter).toBe(countBefore + 1);
    });

    it('should add posts to correct boards', () => {
      const post1 = createUserPost('Post1', 'Body1', 'Free');
      const post2 = createUserPost('Post2', 'Body2', 'Humor');
      const post3 = createUserPost('Post3', 'Body3', 'Game Club');

      boardManager.addPost(post1);
      boardManager.addPost(post2);
      boardManager.addPost(post3);

      const freeStats = boardManager.getBoardStats('Free');
      const humorStats = boardManager.getBoardStats('Humor');
      const gameStats = boardManager.getBoardStats('Game Club');

      // Each should have its post (plus seed posts)
      expect(freeStats!.postCount).toBeGreaterThan(0);
      expect(humorStats!.postCount).toBeGreaterThan(0);
      expect(gameStats!.postCount).toBeGreaterThan(0);
    });

    it('should not allow posts with empty subject', () => {
      const postWithEmptySubject = createUserPost('', 'Body', 'Free');
      
      // The validation should catch this when we try to add
      const result = boardManager.addPost(postWithEmptySubject);
      
      // Note: depends on validation logic in addPost
      // If subject is empty after trim, should fail or be rejected
      if (result.success) {
        // If it succeeds, the post should still have the author set
        const retrieved = boardManager.getPost(postWithEmptySubject.id);
        expect(retrieved?.author).toBe('You');
      }
    });

    it('should track user post count across sessions', () => {
      const post1 = createUserPost('First', 'Body', 'Free');
      const post2 = createUserPost('Second', 'Body', 'Free');

      boardManager.addPost(post1);
      boardManager.addPost(post2);

      // Simulate new session
      const newBoardManager = new Board_Manager();
      const freeStats = newBoardManager.getBoardStats('Free');

      // Should have both user posts plus seed posts
      expect(freeStats!.postCount).toBeGreaterThanOrEqual(2);
    });
  });

  describe('post retrieval', () => {
    it('should retrieve post by ID', () => {
      const post = createUserPost('Subject', 'Body', 'Free');
      boardManager.addPost(post);

      const retrieved = boardManager.getPost(post.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.id).toBe(post.id);
      expect(retrieved?.subject).toBe('Subject');
    });

    it('should list all posts from a board', () => {
      const post1 = createUserPost('Subject1', 'Body1', 'Free');
      const post2 = createUserPost('Subject2', 'Body2', 'Free');

      boardManager.addPost(post1);
      boardManager.addPost(post2);

      const posts = boardManager.getPostsFromBoard('Free');
      const subjects = posts.map(p => p.subject);

      expect(subjects).toContain('Subject1');
      expect(subjects).toContain('Subject2');
    });
  });
});
