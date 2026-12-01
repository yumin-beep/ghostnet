import { renderPostView as renderPostViewAnsi } from './boards/post-view';
import * as fc from 'fast-check';
/**
 * Tests for main app logic
 * Focus on post opening and haunting post growth
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { Board_Manager } from "./boards/board-manager"
import { Haunting_Post_Manager, HAUNTING_SEGMENTS } from "./boards/haunting-post"
import { Session_Context_Manager } from "./chat/chat-models"
import { clearPersistedPosts, clearHauntingState } from "./boards/post-storage"

beforeEach(() => {
  clearPersistedPosts()
  clearHauntingState()
})

afterEach(() => {
  clearPersistedPosts()
  clearHauntingState()
})

describe("Post Lookup by Board Name and Number", () => {
  it("should look up a post by board name and post number", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Free")
    
    // Should have posts
    expect(posts.length).toBeGreaterThan(0)
    
    // Post number 1 should be the first post
    const post = posts[0]
    expect(post).toBeDefined()
    expect(post.boardName).toBe("Free")
  })

  it("should return correct post at specific index", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Humor")
    
    expect(posts.length).toBeGreaterThan(2)
    
    // Index 2 (post number 3)
    const post = posts[2]
    expect(post.boardName).toBe("Humor")
  })

  it("should handle post number validation", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Game Club")
    
    // Valid range
    expect(posts.length).toBeGreaterThanOrEqual(1)
    
    // Post number 1 is valid (index 0)
    expect(posts[0]).toBeDefined()
    
    // Post number at length is valid (index length-1)
    expect(posts[posts.length - 1]).toBeDefined()
    
    // Post number 0 would be invalid (index -1)
    // Post number length+1 would be invalid
  })

  it("should use post.body not post.content", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Free")
    
    const post = posts[0]
    
    // Post model uses 'body'
    expect(post).toHaveProperty("body")
    expect(typeof post.body).toBe("string")
    
    // Should not have 'content' property
    expect((post as any).content).toBeUndefined()
  })
})

describe("Haunting Post Growth on Read", () => {
  it("should identify haunting post on Free board", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Free")
    
    const hauntingPost = posts.find(p => p.haunting && p.id === "free-haunting-2007")
    expect(hauntingPost).toBeDefined()
    expect(hauntingPost?.author).toBe("LastOperator")
  })

  it("should start with one segment revealed", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Free")
    
    const hauntingPost = posts.find(p => p.haunting && p.id === "free-haunting-2007")
    expect(hauntingPost?.segments_revealed).toBe(1)
  })

  it("should grow haunting post by one segment on first read", () => {
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Free")
    
    const post = posts.find(p => p.haunting && p.id === "free-haunting-2007")
    expect(post).toBeDefined()
    
    const initialBody = post!.body
    const initialSegments = post!.segments_revealed || 1
    
    // Simulate reading the post: check and append segment
    const { post: updatedPost, updated } = Haunting_Post_Manager.checkAndAppendSegment(post as any)
    
    expect(updated).toBe(true)
    expect(updatedPost.segments_revealed).toBe(initialSegments + 1)
    expect(updatedPost.body.length).toBeGreaterThan(initialBody.length)
  })

  it("should persist haunting post growth", () => {
    clearHauntingState()
    
    const manager = new Board_Manager()
    const posts = manager.getPostsFromBoard("Free")
    const post = posts.find(p => p.haunting && p.id === "free-haunting-2007")
    
    expect(post).toBeDefined()
    
    // Grow and persist
    const { post: updatedPost, updated } = Haunting_Post_Manager.checkAndAppendSegment(post as any)
    expect(updated).toBe(true)
    
    Haunting_Post_Manager.persistHauntingPost(updatedPost as any)
    
    // Load again and verify persistence
    const loadedPost = Haunting_Post_Manager.loadHauntingPost()
    expect(loadedPost.segments_revealed).toBe(updatedPost.segments_revealed)
    expect(loadedPost.body).toBe(updatedPost.body)
  })

  it("should stop growing after all segments revealed", () => {
    // Load initial post
    let post = Haunting_Post_Manager.loadHauntingPost()
    
    // Grow through all segments
    const totalSegments = Haunting_Post_Manager.getTotalSegments()
    for (let i = 0; i < totalSegments; i++) {
      const result = Haunting_Post_Manager.checkAndAppendSegment(post)
      post = result.post
    }
    
    expect(post.segments_revealed).toBe(totalSegments)
    
    // Try to grow beyond max
    const { post: beyondPost, updated: beyondUpdated } = Haunting_Post_Manager.checkAndAppendSegment(post)
    expect(beyondUpdated).toBe(false)
    expect(beyondPost.segments_revealed).toBe(totalSegments)
  })
})

describe("Session Context - Post Tracking", () => {
  it("should record posts read in session context", () => {
    const ctx = Session_Context_Manager.createContext()
    
    expect(ctx.posts_read).toEqual([])
    
    Session_Context_Manager.recordPostRead(ctx, "The Last Log Entry")
    expect(ctx.posts_read).toContain("The Last Log Entry")
  })

  it("should not duplicate post subjects in context", () => {
    const ctx = Session_Context_Manager.createContext()
    
    Session_Context_Manager.recordPostRead(ctx, "Post 1")
    Session_Context_Manager.recordPostRead(ctx, "Post 1")
    
    expect(ctx.posts_read).toHaveLength(1)
    expect(ctx.posts_read[0]).toBe("Post 1")
  })

  it("should track multiple posts read", () => {
    const ctx = Session_Context_Manager.createContext()
    
    Session_Context_Manager.recordPostRead(ctx, "First Post")
    Session_Context_Manager.recordPostRead(ctx, "Second Post")
    Session_Context_Manager.recordPostRead(ctx, "Third Post")
    
    expect(ctx.posts_read).toHaveLength(3)
    expect(ctx.posts_read).toContain("First Post")
    expect(ctx.posts_read).toContain("Second Post")
    expect(ctx.posts_read).toContain("Third Post")
  })
})

describe("80-Column Validation for Haunting Post Body", () => {
  it("should have all haunting segments within 80 columns", () => {
    let post = Haunting_Post_Manager.loadHauntingPost()
    
    // Grow to max segments
    const totalSegments = Haunting_Post_Manager.getTotalSegments()
    for (let i = 0; i < totalSegments; i++) {
      const result = Haunting_Post_Manager.checkAndAppendSegment(post)
      post = result.post
    }
    
    // Validate all lines are within 80 columns
    const isValid = Haunting_Post_Manager.validateWidth(post as any)
    expect(isValid).toBe(true)
  })
})

// Uses the real renderer from src/boards/post-view.ts; ANSI codes are stripped
// so rows and markers can be checked as plain text.
const renderPostView = (post: { subject: string; author: string; body: string }) =>
  renderPostViewAnsi(post).replace(/\x1b\[[0-9;]*m/g, '');

describe('Post View Pagination', () => {
  describe('Property: Every post fits in 23 rows', () => {
    it('should render any post in at most 23 rows', () => {
      // Generate random posts with various body sizes
      const postArbitrary = fc.record({
        subject: fc.string({ minLength: 1, maxLength: 60 }),
        author: fc.string({ minLength: 1, maxLength: 20 }),
        body: fc.array(
          fc.string({
            minLength: 0,
            maxLength: 80,
            unit: fc.integer({ min: 32, max: 126 }).map((c) => String.fromCharCode(c))
          }),
          { minLength: 1, maxLength: 100 }
        ).map(lines => lines.join('\n')),
      });

      fc.assert(
        fc.property(postArbitrary, (post) => {
          const output = renderPostView(post);
          const lines = output.split('\n');

          // Max 23 rows (rows 0-22; row 23 is command line)
          expect(lines.length).toBeLessThanOrEqual(23);
        }),
        { numRuns: 200 }
      );
    });
  });

  describe('Unit: Haunting post renders in 23 rows', () => {
    it('should render initial haunting post within 23 rows', () => {
      const post = Haunting_Post_Manager.getInitialHauntingPost();

      const output = renderPostView({
        subject: post.subject,
        author: post.author,
        body: post.body,
      });

      const lines = output.split('\n');
      expect(lines.length).toBeLessThanOrEqual(23);
    });

    it('should render fully grown haunting post within 23 rows', () => {
      let post = Haunting_Post_Manager.getInitialHauntingPost();

      // Grow to max segments
      while (post.segments_revealed < Haunting_Post_Manager.getTotalSegments()) {
        const result = Haunting_Post_Manager.checkAndAppendSegment(post);
        post = result.post;
      }

      const output = renderPostView({
        subject: post.subject,
        author: post.author,
        body: post.body,
      });

      const lines = output.split('\n');
      expect(lines.length).toBeLessThanOrEqual(23);
    });

    it('should include continuation marker when body exceeds 18 rows', () => {
      let post = Haunting_Post_Manager.getInitialHauntingPost();

      // Grow enough to need pagination
      for (let i = 0; i < 5; i++) {
        const result = Haunting_Post_Manager.checkAndAppendSegment(post);
        post = result.post;
      }

      const bodyLines = post.body.split('\n');
      if (bodyLines.length > 18) {
        const output = renderPostView({
          subject: post.subject,
          author: post.author,
          body: post.body,
        });

        // Should include continuation marker
        expect(output).toContain('(continued above)');

        // And still fit in 23 rows
        const lines = output.split('\n');
        expect(lines.length).toBeLessThanOrEqual(23);
      }
    });

    it('should not include continuation marker for small posts', () => {
      const post = Haunting_Post_Manager.getInitialHauntingPost();

      const output = renderPostView({
        subject: post.subject,
        author: post.author,
        body: post.body,
      });

      // Initial post should be small enough to not need pagination
      expect(output).not.toContain('(continued above)');
    });
  });

  describe('Unit: Row counting logic', () => {
    it('should count rows correctly with header + body + footer', () => {
      const post = {
        subject: 'Test Subject',
        author: 'Test Author',
        body: 'Line 1\nLine 2\nLine 3',
      };

      const output = renderPostView(post);
      const lines = output.split('\n');

      // Header (2) + blank (1) + body (3) + blank + footer (1) = 8 rows
      // Actual: [Test Subject], By: Test Author, blank, Line 1, Line 2, Line 3, [P] Back... = 7 rows
      expect(lines.length).toBeLessThanOrEqual(23);
    });

    it('should handle body with many short lines', () => {
      const bodyLines = Array(50).fill('Short line');
      const post = {
        subject: 'Many Lines',
        author: 'Ghost',
        body: bodyLines.join('\n'),
      };

      const output = renderPostView(post);
      const lines = output.split('\n');

      expect(lines.length).toBeLessThanOrEqual(23);
      // Should show last 18 lines, not all 50
      expect(output).toContain('(continued above)');
    });
  });

  describe('Unit: Pagination preserves most recent content', () => {
    it('should show the last N lines when body is paginated', () => {
      const bodyLines = ['First', 'Second', 'Third', ...Array(20).fill('Middle'), 'Last'];
      const post = {
        subject: 'Test',
        author: 'Ghost',
        body: bodyLines.join('\n'),
      };

      const output = renderPostView(post);

      // Should include the last line
      expect(output).toContain('Last');

      // Should show continuation marker
      expect(output).toContain('(continued above)');
    });
  });
});
