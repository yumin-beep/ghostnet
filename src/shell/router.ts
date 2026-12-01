/**
 * Command Router for GhostNet shell
 * Parses user input and dispatches to command handlers
 */

export interface CommandToken {
  type: 'go' | 'digit' | 'nav' | 'special' | 'unknown';
  keyword?: string; // For 'go' commands
  digit?: number; // For menu selections
  code?: string; // For nav/special: 'p', 't', 'h', 'x', 'bye'
  full: string; // Original input
}

export interface CommandResult {
  type: string;
  output: string;
  error?: string;
}

export type CommandHandler = (
  token: CommandToken
) => Promise<string>;

export interface CommandHandlers {
  [key: string]: CommandHandler;
}

/**
 * Command_Router: Parse and dispatch shell commands
 */
export class Command_Router {
  private handlers: CommandHandlers;

  constructor(handlers: CommandHandlers = {}) {
    this.handlers = handlers;
  }

  /**
   * Tokenize raw input into a command token
   * Never throws; always returns a valid token (or 'unknown' type)
   */
  public tokenize(input: string): CommandToken {
    try {
      // Handle null/undefined
      if (input == null) {
        return { type: 'unknown', full: String(input) };
      }

      // Convert to string safely (preserve original casing)
      const str = String(input).trim();

      // Empty input
      if (str.length === 0) {
        return { type: 'unknown', full: input as string };
      }

      const upper = str.toUpperCase();

      // 'go <keyword>' command (case-insensitive matching, but preserve original)
      const goMatch = upper.match(/^GO\s+(\w+)$/);
      if (goMatch) {
        return { type: 'go', keyword: goMatch[1], full: input as string };
      }

      // Single digit 1-9 (menu selection)
      if (/^[1-9]$/.test(str)) {
        return { type: 'digit', digit: parseInt(str, 10), full: input as string };
      }

      // Navigation: p, t, h (case-insensitive)
      if (upper === 'P') {
        return { type: 'nav', code: 'p', full: input as string };
      }

      if (upper === 'T') {
        return { type: 'nav', code: 't', full: input as string };
      }

      if (upper === 'H') {
        return { type: 'nav', code: 'h', full: input as string };
      }

      // Special: x, bye (logoff)
      if (upper === 'X' || upper === 'BYE') {
        return { type: 'special', code: 'logoff', full: input as string };
      }

      // Unknown command
      return { type: 'unknown', full: input as string };
    } catch {
      // Absolutely fail-safe: even catastrophic errors return unknown token
      return { type: 'unknown', full: String(input) };
    }
  }

  /**
   * Dispatch a tokenized command
   * Never throws; always returns a CommandResult
   */
  public async dispatch(token: CommandToken): Promise<CommandResult> {
    try {
      const handler = this.handlers[token.type];

      if (handler) {
        const output = await handler(token);
        return {
          type: token.type,
          output,
        };
      }

      // No handler registered for this type
      if (token.type === 'unknown') {
        return {
          type: 'unknown',
          output: "Unknown command. Try 'h' for help.",
          error: 'unknown_command',
        };
      }

      return {
        type: token.type,
        output: "No handler registered for this command.",
        error: 'no_handler',
      };
    } catch (err) {
      // Even if a handler throws, catch it and return error result
      return {
        type: token.type,
        output: 'Internal error processing command.',
        error: String(err),
      };
    }
  }

  /**
   * Execute: tokenize and dispatch in a single call
   */
  public async execute(input: string): Promise<CommandResult> {
    const token = this.tokenize(input);
    return this.dispatch(token);
  }

  /**
   * Register a command handler
   */
  public registerHandler(type: string, handler: CommandHandler): void {
    this.handlers[type] = handler;
  }
}
