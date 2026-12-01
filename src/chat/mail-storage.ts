/**
 * Mail Storage - localStorage persistence for mail read state
 * Tracks which sysop mail messages have been read
 */

const MAIL_READ_STATE_KEY = 'ghostnet:mail:read';

/**
 * Mark sysop mail as read
 */
export function markMailAsRead(): boolean {
  try {
    localStorage.setItem(MAIL_READ_STATE_KEY, 'true');
    return true;
  } catch (error) {
    console.error('Failed to mark mail as read:', error);
    return false;
  }
}

/**
 * Check if sysop mail has been read
 */
export function isMailRead(): boolean {
  try {
    const stored = localStorage.getItem(MAIL_READ_STATE_KEY);
    return stored === 'true';
  } catch (error) {
    console.error('Failed to check mail read state:', error);
    return false;
  }
}

/**
 * Get unread mail count (0 or 1, since there's only one sysop message)
 */
export function getUnreadMailCount(): number {
  return isMailRead() ? 0 : 1;
}

/**
 * Clear mail read state (for testing or new session)
 */
export function clearMailReadState(): boolean {
  try {
    localStorage.removeItem(MAIL_READ_STATE_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear mail read state:', error);
    return false;
  }
}
