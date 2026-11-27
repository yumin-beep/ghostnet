/**
 * Chat Engine Tests
 *
 * Tests for the chat room system.
 * Requirements: 7, 8, 9, 15
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { Chat_Engine } from './chat-engine';
import { Session_Context_Manager } from './chat-models';

describe('Chat_Engine', () => {
  let engine: Chat_Engine;
  let sessionContext = Session_Context_Manager.createContext();

  beforeEach(() => {
    sessionContext = Session_Context_Manager.createContext();
    engine = new Chat_Engine(sessionContext);
  });

  /**
   * Unit test: Open and close chat room
   */
  it('should open and close chat room', () => {
    expect(engine.isOpen()).toBe(false);

    engine.openChatRoom();
    expect(engine.isOpen()).toBe(true);

    engine.closeChatRoom();
    expect(engine.isOpen()).toBe(false);
  });

  /**
   * Unit test: Initialize ghost users on open
   */
  it('should initialize 2-4 ghost users on open', () => {
    engine.openChatRoom();

    const ghostUsers = engine.getGhostUsers();
    expect(ghostUsers.length).toBeGreaterThanOrEqual(2);
    expect(ghostUsers.length).toBeLessThanOrEqual(4);

    // All should be unique names
    const names = ghostUsers.map((u) => u.name);
    const uniqueNames = new Set(names);
    expect(uniqueNames.size).toBe(names.length);
  });

  /**
   * Unit test: Add user message and generate sysop reply
   */
  it('should add user message and generate sysop reply', () => {
    engine.openChatRoom();

    engine.addUserMessage('Hello network');

    const messages = engine.getMessages();
    expect(messages.length).toBeGreaterThanOrEqual(2); // User + sysop

    const userMsg = messages.find((m) => m.author === 'You');
    expect(userMsg).toBeTruthy();
    expect(userMsg?.text).toBe('Hello network');

    const sysopMsg = messages.find((m) => m.author === 'sysop');
    expect(sysopMsg).toBeTruthy();
    expect(sysopMsg?.text.length).toBeGreaterThan(0);
    expect(sysopMsg?.text.length).toBeLessThanOrEqual(160);
  });

  /**
   * Unit test: Message history max 20
   */
  it('should enforce message history max of 20', () => {
    engine.openChatRoom();

    // Add 50 message pairs
    for (let i = 0; i < 50; i++) {
      engine.addUserMessage(`Message ${i}`);
    }

    const messages = engine.getMessages();
    expect(messages.length).toBeLessThanOrEqual(20);
  });

  /**
   * Unit test: Message history cleared on close
   */
  it('should clear message history on close', () => {
    engine.openChatRoom();
    engine.addUserMessage('Test message');

    let messages = engine.getMessages();
    expect(messages.length).toBeGreaterThan(0);

    engine.closeChatRoom();

    messages = engine.getMessages();
    expect(messages.length).toBe(0);
  });

  /**
   * Unit test: Ghost users present in chat
   */
  it('should have ghost users present', () => {
    engine.openChatRoom();

    const ghostUsers = engine.getGhostUsers();
    expect(ghostUsers.length).toBeGreaterThan(0);

    for (const user of ghostUsers) {
      expect(user.name).toBeTruthy();
      expect(user.joinedAt).toBeInstanceOf(Date);
    }
  });

  /**
   * Unit test: Get chat room state
   */
  it('should provide chat room state', () => {
    engine.openChatRoom();

    const chatRoom = engine.getChatRoom();
    expect(chatRoom).toBeTruthy();
    expect(chatRoom.isOpen).toBe(true);
    expect(Array.isArray(chatRoom.messages)).toBe(true);
    expect(Array.isArray(chatRoom.ghostUsers)).toBe(true);
    expect(chatRoom.sessionContext).toBe(sessionContext);
  });

  /**
   * Unit test: Session context tracking
   */
  it('should track session context', () => {
    const ctx = engine.getSessionContext();
    expect(ctx.boards_visited).toEqual([]);
    expect(ctx.game_played).toBe(false);
  });

  /**
   * Unit test: Multiple messages build history
   */
  it('should build message history with multiple exchanges', () => {
    engine.openChatRoom();

    engine.addUserMessage('What is the network?');
    engine.addUserMessage('Who is the sysop?');
    engine.addUserMessage('When will it come back?');

    const messages = engine.getMessages();

    // Should have 6+ messages (3 user + 3 sysop + possible ghost messages)
    expect(messages.length).toBeGreaterThanOrEqual(6);

    // Should preserve chronological order
    const userMessages = messages.filter((m) => m.author === 'You');
    expect(userMessages.length).toBe(3);

    const sysopMessages = messages.filter((m) => m.author === 'sysop');
    expect(sysopMessages.length).toBe(3);

    // Timestamps should be in order
    for (let i = 1; i < messages.length; i++) {
      expect(messages[i].timestamp.getTime()).toBeGreaterThanOrEqual(
        messages[i - 1].timestamp.getTime()
      );
    }
  });

  /**
   * Unit test: Different users possible in chat
   */
  it('should support different user participation', () => {
    engine.openChatRoom();

    engine.addUserMessage('Hello');

    const messages = engine.getMessages();
    const authors = new Set(messages.map((m) => m.author));

    // Should have You, sysop, and possibly ghost users
    expect(authors.has('You')).toBe(true);
    expect(authors.has('sysop')).toBe(true);
  });
});

describe('Chat_Engine - Requirement Compliance', () => {
  it('Requirement 7.2: Display message log and ghost users', () => {
    const sessionContext = Session_Context_Manager.createContext();
    const engine = new Chat_Engine(sessionContext);
    engine.openChatRoom();

    engine.addUserMessage('Hello');

    const messages = engine.getMessages();
    const ghostUsers = engine.getGhostUsers();

    expect(messages.length).toBeGreaterThan(0);
    expect(ghostUsers.length).toBeGreaterThan(0);
  });

  it('Requirement 7.3: Initialize 2-4 ghost users', () => {
    const sessionContext = Session_Context_Manager.createContext();
    const engine = new Chat_Engine(sessionContext);
    engine.openChatRoom();

    const ghostUsers = engine.getGhostUsers();
    expect(ghostUsers.length).toBeGreaterThanOrEqual(2);
    expect(ghostUsers.length).toBeLessThanOrEqual(4);
  });

  it('Requirement 9.1: Maintain max 20 messages', () => {
    const sessionContext = Session_Context_Manager.createContext();
    const engine = new Chat_Engine(sessionContext);
    engine.openChatRoom();

    // Add more than 20 messages
    for (let i = 0; i < 100; i++) {
      engine.addUserMessage(`Message ${i}`);
    }

    const messages = engine.getMessages();
    expect(messages.length).toBeLessThanOrEqual(20);
  });

  it('Requirement 9.4: Clear history on exit', () => {
    const sessionContext = Session_Context_Manager.createContext();
    const engine = new Chat_Engine(sessionContext);
    engine.openChatRoom();

    engine.addUserMessage('Test');
    expect(engine.getMessages().length).toBeGreaterThan(0);

    engine.closeChatRoom();
    expect(engine.getMessages().length).toBe(0);
    expect(engine.getGhostUsers().length).toBe(0);
  });

  it('Requirement 15.1: Maintain session context', () => {
    const sessionContext = Session_Context_Manager.createContext();
    const engine = new Chat_Engine(sessionContext);

    Session_Context_Manager.recordBoardVisit(sessionContext, 'Free');
    expect(sessionContext.boards_visited).toContain('Free');
  });
});
