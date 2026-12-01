/**
 * Score calculation and Hall of Fame management
 */

import { Game_State, EndingCode } from './door-models';
import { Ending_Resolver } from './ending-resolver';

/**
 * Represents a Hall of Fame entry
 */
export interface HallOfFameEntry {
  playerName: string;
  score: number;
  timestamp: Date;
  ending: EndingCode;
}

/**
 * Serializable Hall of Fame entry
 */
export interface SerializedHallOfFameEntry {
  playerName: string;
  score: number;
  timestamp: string;
  ending: EndingCode;
}

/**
 * Score calculator
 */
export class Score_Calculator {
  private static readonly HALL_OF_FAME_SIZE = 10;

  /**
   * Calculate score from game state and ending
   * Formula: Base = 100 × (turns_survived / 10) + HP_remaining
   * Total = Base × ending.score_multiplier
   */
  static calculateScore(state: Game_State, ending: EndingCode): number {
    const ending_obj = Ending_Resolver.getEnding(ending);

    const turns_survived = state.turnCount;
    const hp_remaining = Math.max(0, state.playerHP);

    const base_score = Math.floor((turns_survived / 10) * 100 + hp_remaining);
    const final_score = Math.floor(base_score * ending_obj.score_multiplier);

    return final_score;
  }

  /**
   * Check if a score qualifies for Hall of Fame
   */
  static qualifiesForHallOfFame(
    score: number,
    hallOfFame: HallOfFameEntry[]
  ): boolean {
    if (hallOfFame.length < this.HALL_OF_FAME_SIZE) {
      return true; // Always qualify if fewer than max entries
    }

    const minScore = hallOfFame[hallOfFame.length - 1]?.score ?? 0;
    return score > minScore;
  }

  /**
   * Add a score to Hall of Fame and maintain top 10
   */
  static addToHallOfFame(
    hallOfFame: HallOfFameEntry[],
    playerName: string,
    score: number,
    ending: EndingCode
  ): HallOfFameEntry[] {
    const entry: HallOfFameEntry = {
      playerName: playerName.substring(0, 16), // Max 16 chars
      score,
      timestamp: new Date(),
      ending,
    };

    const updated = [...hallOfFame, entry];

    // Sort by score descending
    updated.sort((a, b) => b.score - a.score);

    // Keep only top 10
    return updated.slice(0, this.HALL_OF_FAME_SIZE);
  }

  /**
   * Serialize Hall of Fame for localStorage
   */
  static serializeHallOfFame(entries: HallOfFameEntry[]): SerializedHallOfFameEntry[] {
    return entries.map((entry) => ({
      playerName: entry.playerName,
      score: entry.score,
      timestamp: entry.timestamp.toISOString(),
      ending: entry.ending,
    }));
  }

  /**
   * Deserialize Hall of Fame from localStorage
   */
  static deserializeHallOfFame(
    data: unknown
  ): HallOfFameEntry[] {
    try {
      if (!Array.isArray(data)) return [];

      return data
        .map((entry: unknown) => {
          if (typeof entry !== 'object' || entry === null) return null;

          const obj = entry as Record<string, unknown>;
          return {
            playerName: String(obj.playerName || 'Unknown'),
            score: Number(obj.score) || 0,
            timestamp: new Date(obj.timestamp as string),
            ending: (obj.ending as EndingCode) || 'defeat',
          };
        })
        .filter((e): e is HallOfFameEntry => e !== null);
    } catch {
      return [];
    }
  }

  /**
   * Format Hall of Fame as displayable string with ASCII formatting
   * Returns lines that fit within 80 characters
   */
  static formatHallOfFameDisplay(entries: HallOfFameEntry[]): string[] {
    const lines: string[] = [];

    // Title
    lines.push('');
    lines.push('┌──────────────────────────────────────────────┐');
    lines.push('│           HALL OF FAME - TOP SCORES          │');
    lines.push('├──────────────────────────────────────────────┤');
    lines.push('│ Rank  Name           Score  Date             │');
    lines.push('├──────────────────────────────────────────────┤');

    // Entries
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const rank = String(i + 1).padStart(2, ' ');
      const name = entry.playerName.padEnd(12, ' ');
      const score = String(entry.score).padStart(5, ' ');
      const date = entry.timestamp.toISOString().split('T')[0];

      const line = `│ ${rank}    ${name} ${score}  ${date} │`;
      lines.push(line);
    }

    // Footer
    lines.push('└──────────────────────────────────────────────┘');
    lines.push('');

    return lines;
  }

  /**
   * Validate hall of fame structure
   */
  static isValidHallOfFame(entries: unknown): boolean {
    if (!Array.isArray(entries)) return false;
    if (entries.length > this.HALL_OF_FAME_SIZE) return false;

    return entries.every((entry) => {
      if (typeof entry !== 'object' || entry === null) return false;
      const obj = entry as Record<string, unknown>;
      return (
        typeof obj.playerName === 'string' &&
        typeof obj.score === 'number' &&
        obj.timestamp instanceof Date &&
        typeof obj.ending === 'string'
      );
    });
  }
}
