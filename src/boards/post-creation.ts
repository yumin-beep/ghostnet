/**
 * Post Creation Utilities
 * Handles creation of new user posts with proper formatting and storage
 */

import { Post } from './board-models';

/**
 * Get today's date in in-world format (YYYY-MM-DDTHH:MM:SS)
 * For now, uses current system date but could be customized to 1996-10-31
 */
export function getInWorldDate(): Date {
  // Use current date, but could be overridden for testing or story purposes
  return new Date();
}

/**
 * Format a date as ISO string for storage (YYYY-MM-DDTHH:MM:SS)
 */
export function formatDateForStorage(date: Date): string {
  return date.toISOString().split('.')[0] + 'Z'; // Remove milliseconds, keep UTC marker
}

/**
 * Generate a unique post ID
 */
function generatePostId(): string {
  return `user-${Date.now()}-${Math.random().toString(36).substring(7)}`;
}

/**
 * Create a new user post
 * @param subject - Post subject/title
 * @param body - Post body text (may contain newlines)
 * @param boardName - Name of the board to post to
 * @returns A new Post object ready for storage
 */
export function createUserPost(
  subject: string,
  body: string,
  boardName: "Free" | "Humor" | "Game Club"
): Post {
  return {
    id: generatePostId(),
    author: "You",
    timestamp: getInWorldDate(),
    subject: subject.trim(),
    body: body.trim(),
    boardName,
    haunting: false,
  };
}
