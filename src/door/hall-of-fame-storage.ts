/**
 * Hall of Fame Storage - localStorage persistence for game scores
 * Handles loading, saving, and managing top scores
 */

import { HallOfFameEntry, SerializedHallOfFameEntry, Score_Calculator } from './score-calculator';
import { EndingCode } from './door-models';

const HALL_OF_FAME_KEY = 'ghostnet:halloffame';
const CURRENT_SCORE_KEY = 'ghostnet:currentscore';

/**
 * Save Hall of Fame to localStorage
 */
export function saveHallOfFame(entries: HallOfFameEntry[]): boolean {
  try {
    const serialized = Score_Calculator.serializeHallOfFame(entries);
    localStorage.setItem(HALL_OF_FAME_KEY, JSON.stringify(serialized));
    return true;
  } catch (error) {
    console.error('Failed to save Hall of Fame:', error);
    return false;
  }
}

/**
 * Load Hall of Fame from localStorage
 */
export function loadHallOfFame(): HallOfFameEntry[] {
  try {
    const stored = localStorage.getItem(HALL_OF_FAME_KEY);
    if (!stored) return [];

    const data = JSON.parse(stored) as unknown;
    const entries = Score_Calculator.deserializeHallOfFame(data);
    
    // Sort by score descending
    return entries.sort((a, b) => b.score - a.score);
  } catch (error) {
    console.error('Failed to load Hall of Fame:', error);
    return [];
  }
}

/**
 * Save current game score (for displaying on ending screen before saving)
 */
export function saveCurrentScore(score: number, ending: EndingCode): boolean {
  try {
    const data = {
      score,
      ending,
      timestamp: new Date().toISOString(),
    };
    localStorage.setItem(CURRENT_SCORE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Failed to save current score:', error);
    return false;
  }
}

/**
 * Load current game score
 */
export function loadCurrentScore(): { score: number; ending: EndingCode } | null {
  try {
    const stored = localStorage.getItem(CURRENT_SCORE_KEY);
    if (!stored) return null;

    const data = JSON.parse(stored) as Record<string, unknown>;
    return {
      score: Number(data.score) || 0,
      ending: (data.ending as EndingCode) || 'defeat',
    };
  } catch (error) {
    console.error('Failed to load current score:', error);
    return null;
  }
}

/**
 * Clear current score
 */
export function clearCurrentScore(): boolean {
  try {
    localStorage.removeItem(CURRENT_SCORE_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear current score:', error);
    return false;
  }
}

/**
 * Add score to Hall of Fame and persist
 */
export function submitScoreToHallOfFame(
  playerName: string,
  score: number,
  ending: EndingCode
): HallOfFameEntry[] {
  const hof = loadHallOfFame();
  
  if (Score_Calculator.qualifiesForHallOfFame(score, hof)) {
    const updated = Score_Calculator.addToHallOfFame(hof, playerName, score, ending);
    saveHallOfFame(updated);
    return updated;
  }
  
  return hof;
}

/**
 * Clear Hall of Fame (for testing/reset)
 */
export function clearHallOfFame(): boolean {
  try {
    localStorage.removeItem(HALL_OF_FAME_KEY);
    return true;
  } catch (error) {
    console.error('Failed to clear Hall of Fame:', error);
    return false;
  }
}
