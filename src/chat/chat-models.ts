/**
 * Chat System Data Models
 *
 * Defines types for chat messages, ghost users, and session context.
 * Message history is ephemeral (cleared on session exit).
 *
 * Requirements: 7, 8, 9, 15
 */

/**
 * A single message in the chat room.
 * Author is "You" for user messages, "sysop" for sysop replies,
 * or a ghost user name for presence simulation.
 */
export interface Chat_Message {
  author: string; // "You", "sysop", or ghost user name
  text: string; // Message body (≤ 160 characters)
  timestamp: Date; // ISO 8601
}

/**
 * A ghost user present in the chat room.
 * Ghost users appear and disappear to simulate a living network.
 */
export interface Ghost_User {
  name: string; // e.g., "night_keeper", "echo_sys", "phantom"
  joinedAt: Date;
}

/**
 * Session context tracks what the user has done in this session.
 * Used by sysop to personalize responses.
 */
export interface Session_Context {
  boards_visited: string[]; // Board names (e.g., "Free", "Humor", "Game Club")
  posts_read: string[]; // Post subjects that were read
  game_played: boolean; // Did user enter door game?
  game_ending_reached: 'defeat' | 'shutdown' | 'stay' | 'let_them_go' | null;
  created_at: Date; // Session start time
}

/**
 * Chat Room state.
 * Encapsulates message history, ghost users, and session context.
 */
export interface Chat_Room {
  messages: Chat_Message[];
  ghostUsers: Ghost_User[];
  sessionContext: Session_Context;
  isOpen: boolean;
  lastActivityTime: Date;
}

/**
 * Screen output format for rendering to Terminal_Grid.
 */
export interface Screen_Output {
  renderableText: string; // ANSI SGR formatted, 80×25 max
  currentPage: number;
  totalPages: number;
}

/**
 * Result type for operations that may fail.
 */
export interface Result<T, E> {
  ok: boolean;
  value?: T;
  error?: E;
}

/**
 * Session Context Manager helpers
 */
export class Session_Context_Manager {
  /**
   * Create a new session context.
   */
  static createContext(): Session_Context {
    return {
      boards_visited: [],
      posts_read: [],
      game_played: false,
      game_ending_reached: null,
      created_at: new Date(),
    };
  }

  /**
   * Record a board visit in the session.
   */
  static recordBoardVisit(ctx: Session_Context, boardName: string): void {
    if (!ctx.boards_visited.includes(boardName)) {
      ctx.boards_visited.push(boardName);
    }
  }

  /**
   * Record a post read in the session.
   */
  static recordPostRead(ctx: Session_Context, postSubject: string): void {
    if (!ctx.posts_read.includes(postSubject)) {
      ctx.posts_read.push(postSubject);
    }
  }

  /**
   * Record that the user played the door game.
   */
  static recordGamePlayed(
    ctx: Session_Context,
    ending: 'defeat' | 'shutdown' | 'stay' | 'let_them_go'
  ): void {
    ctx.game_played = true;
    ctx.game_ending_reached = ending;
  }
}
