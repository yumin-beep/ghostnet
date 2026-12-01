/**
 * Pure routing decision functions for screen context and app mode
 *
 * These functions are testable pure functions (no DOM, no side effects)
 * that determine:
 * 1. What app mode to enter based on screen context
 * 2. How to interpret input based on context
 * 3. When to exit special modes (chat, door, board list)
 */

export type AppMode = 'command' | 'chat' | 'post' | 'door' | 'board_list';
export type ScreenContext = 'main_menu' | 'chat_room' | 'writing_post' | 'board_list' | 'door_game' | 'other';

/**
 * Determine the app mode based on screen context
 * This governs how keyboard input is interpreted
 */
export function getAppMode(screenContext: ScreenContext): AppMode {
  if (screenContext === 'chat_room') {
    return 'chat';
  }
  if (screenContext === 'writing_post') {
    return 'post';
  }
  if (screenContext === 'door_game') {
    return 'door';
  }
  if (screenContext === 'board_list') {
    return 'board_list';
  }
  return 'command';
}

/**
 * Check if a string input should exit chat mode
 * Valid exit commands: x, /q (exit chat), or t (go to main menu)
 * Case-insensitive, stripped of whitespace
 */
export function shouldExitChat(input: string): boolean {
  const trimmed = input.trim().toLowerCase();
  return trimmed === 'x' || trimmed === '/q' || trimmed === 't';
}

/**
 * Check if a string input should exit door game mode
 * Valid exit command: x (back to main menu)
 * Case-insensitive, stripped of whitespace
 */
export function shouldExitDoor(input: string): boolean {
  const trimmed = input.trim().toLowerCase();
  return trimmed === 'x';
}

/**
 * Check if a string input should exit board list (back to main menu)
 * Valid exit commands: t (top/main menu)
 * Also p (previous) goes back but that's already handled
 * Case-insensitive, stripped of whitespace
 */
export function shouldExitBoardList(input: string): boolean {
  const trimmed = input.trim().toLowerCase();
  return trimmed === 't';
}

/**
 * Check if a string is a digit 1-9 for board post selection
 */
export function isBoardPostDigit(input: string): boolean {
  const trimmed = input.trim();
  return /^[1-9]$/.test(trimmed);
}

/**
 * Extract the digit from a board post selection input
 * Returns 1-9 or null if invalid
 */
export function getBoardPostNumber(input: string): number | null {
  const trimmed = input.trim();
  if (/^[1-9]$/.test(trimmed)) {
    return parseInt(trimmed, 10);
  }
  return null;
}

/**
 * Check if a string should return to board list (from post view)
 * Valid command: p (previous)
 * Case-insensitive, stripped of whitespace
 */
export function shouldReturnToBoard(input: string): boolean {
  const trimmed = input.trim().toLowerCase();
  return trimmed === 'p';
}
