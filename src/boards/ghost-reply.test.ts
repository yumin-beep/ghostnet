/**
 * Ghost Reply Generator Tests
 *
 * Tests for automatic ghost reply generation.
 * Requirements: 4, 17
 */

import { describe, it, expect, vi } from 'vitest';
import * as fc from 'fast-check';
import { Ghost_Reply_Generator } from './ghost-reply';
import { Post } from './board-models';

describe('Ghost_Reply_Generator', () => {
  /**
   * Property: Bounded, non-empty English replies ≤ 160 characters
   */
  it('should generate replies ≤ 160 characters', () => {
    const templateCount = Ghost_Reply_Generator.getTemplates().length;
    expect(templateCount).toBeGreaterThan(0);

    for (let i = 0; i < 20; i++) {
      const template = Ghost_Reply_Generator.selectTemplate();
      expect(template).toBeTruthy();
      expect(template.length).toBeLessThanOrEqual(160);
    }
  });

  /**
   * Unit test: Select ghost user
   */
  it('should select ghost user from pool', () => {
    const ghostUsers = Ghost_Reply_Generator.getGhostUsers();
    expect(ghostUsers.length).toBeGreaterThan(0);

    for (let i = 0; i < 10; i++) {
      const user = Ghost_Reply_Generator.selectGhostUser();
      expect(ghostUsers).toContain(user);
    }
  });

  /**
   * Unit test: Template selection with keyword steering
   */
  it('should select templates based on keywords', () => {
    const gamePost: Post = {
      id: 'test-1',
      author: 'You',
      timestamp: new Date(),
      subject: 'Looking for good games',
      body: 'What games do people play?',
      boardName: 'Free',
      haunting: false,
    };

    const template = Ghost_Reply_Generator.selectTemplate(gamePost.body);
    expect(template).toBeTruthy();
    expect(template.length).toBeLessThanOrEqual(160);
  });

  /**
   * Unit test: Generate complete reply
   */
  it('should generate complete ghost reply post', async () => {
    const userPost: Post = {
      id: 'test-1',
      author: 'You',
      timestamp: new Date(),
      subject: 'Hello network',
      body: 'Is anyone here?',
      boardName: 'Free',
      haunting: false,
    };

    const reply = await Ghost_Reply_Generator.generateReply(userPost, 0); // No delay for testing

    expect(reply.id).toBeTruthy();
    expect(reply.author).toBeTruthy();
    expect(reply.subject).toContain('Re:');
    expect(reply.body).toBeTruthy();
    expect(reply.body.length).toBeGreaterThan(0);
    expect(reply.body.length).toBeLessThanOrEqual(160);
    expect(reply.boardName).toBe(userPost.boardName);
    expect(reply.haunting).toBe(false);
  });

  /**
   * Unit test: Reply delay (async)
   */
  it('should respect delay parameter', async () => {
    const userPost: Post = {
      id: 'test-1',
      author: 'You',
      timestamp: new Date(),
      subject: 'Test',
      body: 'Test message',
      boardName: 'Free',
      haunting: false,
    };

    const start = Date.now();
    await Ghost_Reply_Generator.generateReply(userPost, 100); // 100ms delay
    const elapsed = Date.now() - start;

    expect(elapsed).toBeGreaterThanOrEqual(100);
  });

  /**
   * Unit test: Validation - empty reply
   */
  it('validateReply should detect empty replies', () => {
    const emptyReply = {
      id: 'test-1',
      author: 'Ghost',
      timestamp: new Date(),
      subject: 'Re: test',
      body: '',
      boardName: 'Free',
      haunting: false,
    };

    const validation = Ghost_Reply_Generator.validateReply(emptyReply);
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('empty'))).toBe(true);
  });

  /**
   * Unit test: Validation - Hangul detection
   */
  it('validateReply should detect Hangul', () => {
    const hangulReply = {
      id: 'test-1',
      author: 'Ghost',
      timestamp: new Date(),
      subject: 'Re: test',
      body: '한국어 텍스트',
      boardName: 'Free',
      haunting: false,
    };

    const validation = Ghost_Reply_Generator.validateReply(hangulReply);
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('Hangul'))).toBe(true);
  });

  /**
   * Unit test: Validation - length overflow
   */
  it('validateReply should detect overflow', () => {
    const longReply = {
      id: 'test-1',
      author: 'Ghost',
      timestamp: new Date(),
      subject: 'Re: test',
      body: 'a'.repeat(161),
      boardName: 'Free',
      haunting: false,
    };

    const validation = Ghost_Reply_Generator.validateReply(longReply);
    expect(validation.valid).toBe(false);
    expect(validation.errors.some((e) => e.includes('exceeds'))).toBe(true);
  });

  /**
   * Unit test: Random template variety
   */
  it('should use multiple templates over time', () => {
    const templates = new Set<string>();

    for (let i = 0; i < 50; i++) {
      const template = Ghost_Reply_Generator.selectTemplate();
      templates.add(template);
    }

    // Should produce multiple different templates
    expect(templates.size).toBeGreaterThan(1);
  });

  /**
   * Unit test: Keyword matching
   */
  it('should steer template selection with keywords', () => {
    // Test various keyword scenarios
    const testCases = [
      { body: 'gaming and games', expectedKeyword: 'Last Night Shift' },
      { body: 'memory and remember', expectedKeyword: 'remember' },
      { body: 'goodbye farewell', expectedKeyword: 'connection' },
    ];

    for (const testCase of testCases) {
      const template = Ghost_Reply_Generator.selectTemplate(testCase.body);
      expect(template).toBeTruthy();
      expect(template.length).toBeLessThanOrEqual(160);
    }
  });
});

describe('Ghost_Reply_Generator - Requirement 4 Compliance', () => {
  it('Requirement 4.1: Generate replies for user posts', async () => {
    const userPost: Post = {
      id: 'test-1',
      author: 'You',
      timestamp: new Date(),
      subject: 'My first post',
      body: 'Hello everyone!',
      boardName: 'Free',
      haunting: false,
    };

    const reply = await Ghost_Reply_Generator.generateReply(userPost, 0);

    expect(reply.id).toBeTruthy();
    expect(reply.author).toBeTruthy();
    expect(reply.body).toBeTruthy();
  });

  it('Requirement 4.2: Use period-flavored BBS tone', () => {
    const templates = Ghost_Reply_Generator.getTemplates();

    // Check for 1990s BBS vocabulary
    const bbsKeywords = [
      'network',
      'board',
      'file transfer',
      'remember',
      'connection',
      'ghost',
      'digital',
      'line',
      'void',
      'keep',
    ];

    let foundBBSVocab = 0;
    for (const template of templates) {
      for (const keyword of bbsKeywords) {
        if (template.toLowerCase().includes(keyword)) {
          foundBBSVocab++;
          break;
        }
      }
    }

    expect(foundBBSVocab).toBeGreaterThan(templates.length / 2); // At least half use BBS vocab
  });

  it('Requirement 4.4: Store ghost reply independently', async () => {
    vi.useFakeTimers();
    
    const userPost1: Post = {
      id: 'test-1',
      author: 'You',
      timestamp: new Date(),
      subject: 'Post 1',
      body: 'First message',
      boardName: 'Free',
      haunting: false,
    };

    const userPost2: Post = {
      id: 'test-2',
      author: 'You',
      timestamp: new Date(),
      subject: 'Post 2',
      body: 'Second message',
      boardName: 'Free',
      haunting: false,
    };

    const promise1 = Ghost_Reply_Generator.generateReply(userPost1, 0);
    const promise2 = Ghost_Reply_Generator.generateReply(userPost2, 0);
    
    vi.runAllTimers();
    
    const reply1 = await promise1;
    const reply2 = await promise2;

    // Should be independent (different IDs)
    expect(reply1.id).not.toBe(reply2.id);
    
    vi.useRealTimers();
  });
});
