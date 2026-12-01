/**
 * Chat Engine
 *
 * Manages chat room state: message history, ghost users, sysop responses.
 * Message history is ephemeral (20 messages max, cleared on session exit).
 * Ghost users join/leave periodically to simulate network presence.
 *
 * Requirements: 7, 8, 9, 15
 */

import { Chat_Message, Ghost_User, Session_Context, Chat_Room } from './chat-models';
import { Sysop_Generator } from './sysop-generator';

/**
 * Pool of ghost user names for presence simulation.
 */
const GHOST_USER_POOL = [
  'night_keeper',
  'echo_sys',
  'phantom',
  'dial_tone',
  'static_ghost',
];

/**
 * Chat_Engine manages the chat room.
 */
export class Chat_Engine {
  private chatRoom: Chat_Room;
  private ghostPresenceInterval: ReturnType<typeof setTimeout> | null = null;

  constructor(sessionContext: Session_Context) {
    this.chatRoom = {
      messages: [],
      ghostUsers: [],
      sessionContext,
      isOpen: false,
      lastActivityTime: new Date(),
    };
  }

  /**
   * Open the chat room.
   * Initialize ghost users and start presence simulation.
   */
  openChatRoom(): void {
    this.chatRoom.isOpen = true;
    this.chatRoom.lastActivityTime = new Date();

    // Initialize 2-4 ghost users
    const ghostCount = Math.floor(Math.random() * 3) + 2; // 2-4
    for (let i = 0; i < ghostCount; i++) {
      this.addRandomGhostUser();
    }

    // Start ghost presence simulation
    this.startGhostPresenceSimulation();
  }

  /**
   * Close the chat room.
   * Stop presence simulation and clear message history.
   */
  closeChatRoom(): void {
    this.chatRoom.isOpen = false;
    this.stopGhostPresenceSimulation();

    // Clear message history (ephemeral per session)
    this.chatRoom.messages = [];
    this.chatRoom.ghostUsers = [];
  }

  /**
   * Add a user message and generate sysop reply.
   */
  addUserMessage(userText: string): void {
    if (!this.chatRoom.isOpen) {
      throw new Error('Chat room is not open');
    }

    // Add user message
    const userMessage: Chat_Message = {
      author: 'You',
      text: userText,
      timestamp: new Date(),
    };
    this.addMessage(userMessage);

    // Generate sysop reply
    const sysopReply = Sysop_Generator.generateReply(
      userText,
      this.chatRoom.sessionContext
    );

    const sysopMessage: Chat_Message = {
      author: 'sysop',
      text: sysopReply,
      timestamp: new Date(),
    };
    this.addMessage(sysopMessage);

    this.chatRoom.lastActivityTime = new Date();
  }

  /**
   * Add a message to history (enforces 20-message limit).
   */
  private addMessage(msg: Chat_Message): void {
    this.chatRoom.messages.push(msg);

    // Enforce max 20 messages (FIFO)
    if (this.chatRoom.messages.length > 20) {
      this.chatRoom.messages.shift();
    }
  }

  /**
   * Get current message history.
   */
  getMessages(): Chat_Message[] {
    return [...this.chatRoom.messages];
  }

  /**
   * Get current ghost users.
   */
  getGhostUsers(): Ghost_User[] {
    return [...this.chatRoom.ghostUsers];
  }

  /**
   * Add a random ghost user to the chat room.
   */
  private addRandomGhostUser(): void {
    // Pick a user not already present
    const usedNames = this.chatRoom.ghostUsers.map((u) => u.name);
    const availableNames = GHOST_USER_POOL.filter((n) => !usedNames.includes(n));

    if (availableNames.length === 0) {
      return; // All users already present
    }

    const name = availableNames[Math.floor(Math.random() * availableNames.length)];
    const user: Ghost_User = {
      name,
      joinedAt: new Date(),
    };

    this.chatRoom.ghostUsers.push(user);

    // Add join message to chat
    this.addMessage({
      author: name,
      text: `[${name} has joined the chat]`,
      timestamp: new Date(),
    });
  }

  /**
   * Remove a random ghost user from the chat room.
   */
  private removeRandomGhostUser(): void {
    if (this.chatRoom.ghostUsers.length === 0) {
      return;
    }

    const index = Math.floor(Math.random() * this.chatRoom.ghostUsers.length);
    const user = this.chatRoom.ghostUsers[index];

    this.chatRoom.ghostUsers.splice(index, 1);

    // Add leave message to chat
    this.addMessage({
      author: user.name,
      text: `[${user.name} has left the chat]`,
      timestamp: new Date(),
    });
  }

  /**
   * Start ghost presence simulation.
   * - Every 30-60 seconds: add a random ghost user
   * - Every 60+ seconds of idle: remove a random ghost user
   */
  private startGhostPresenceSimulation(): void {
    this.ghostPresenceInterval = setInterval(() => {
      if (!this.chatRoom.isOpen) {
        return;
      }

      // Random action: join or leave
      const shouldJoin = Math.random() > 0.5;

      if (shouldJoin) {
        if (this.chatRoom.ghostUsers.length < GHOST_USER_POOL.length) {
          this.addRandomGhostUser();
        }
      } else {
        if (this.chatRoom.ghostUsers.length > 1) {
          this.removeRandomGhostUser();
        }
      }
    }, 45000); // 45 seconds (varies 30-60)
  }

  /**
   * Stop ghost presence simulation.
   */
  private stopGhostPresenceSimulation(): void {
    if (this.ghostPresenceInterval) {
      clearInterval(this.ghostPresenceInterval);
      this.ghostPresenceInterval = null;
    }
  }

  /**
   * Get chat room state (for rendering).
   */
  getChatRoom(): Chat_Room {
    return { ...this.chatRoom };
  }

  /**
   * Check if chat room is open.
   */
  isOpen(): boolean {
    return this.chatRoom.isOpen;
  }

  /**
   * Get session context.
   */
  getSessionContext(): Session_Context {
    return this.chatRoom.sessionContext;
  }
}
