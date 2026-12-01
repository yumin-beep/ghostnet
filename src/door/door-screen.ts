/**
 * Door Game Screen Renderer
 * Renders game state and endings as 80×25 ANSI screens
 */

import { Game_State, EndingCode, ITEM_REGISTRY, MAX_TURNS } from './door-models';
import { Ending_Resolver } from './ending-resolver';
import { Score_Calculator, HallOfFameEntry } from './score-calculator';

/**
 * Render the current game state as an 80×25 ANSI screen
 * Shows: title, turn counter, HP bar, inventory, scene, and numbered choices
 */
export function renderGamePlayScreen(state: Game_State): string {
  const lines: string[] = [];

  // Title (centered in 80 columns)
  lines.push('');
  lines.push('═══════════════════════ THE LAST NIGHT SHIFT ═══════════════════════');
  lines.push('');

  // Turn counter
  const turnStr = `Turn ${state.turnCount}/${MAX_TURNS}`;
  lines.push(turnStr);
  lines.push('');

  // HP Bar (visual representation)
  const hpPercent = Math.max(0, Math.min(100, (state.playerHP / 100) * 100));
  const barLength = 40;
  const filledLength = Math.floor((hpPercent / 100) * barLength);
  const hpBar = `[${('█'.repeat(filledLength) + '░'.repeat(barLength - filledLength)).substring(0, barLength)}] HP: ${state.playerHP}/100`;
  lines.push(hpBar);
  lines.push('');

  // Items / Inventory
  if (state.inventory.length > 0) {
    lines.push('Items:');
    for (const itemId of state.inventory) {
      const item = ITEM_REGISTRY[itemId];
      if (item) {
        lines.push(`  - ${item.name}`);
      }
    }
  } else {
    lines.push('Items: (none)');
  }
  lines.push('');

  // Scene text (placeholder narrative)
  lines.push('Scene:');
  lines.push('  The network hums around you. Data flows like water.');
  lines.push('  You sense the presence of ghosts, waiting...');
  lines.push('');

  // Actions / Choices
  lines.push('What do you do?');
  lines.push('');
  lines.push('  [1] Patrol   - Explore the network');
  lines.push('  [2] Fix      - Repair network systems');
  lines.push('  [3] Talk     - Speak with the ghosts');
  lines.push('  [4] Fight    - Combat corruption');
  lines.push('');
  lines.push('  [H] Hall of Fame  [X] Quit');
  lines.push('');

  // Pad to 25 lines
  while (lines.length < 25) {
    lines.push('');
  }

  return formatScreenBuffer(lines);
}

/**
 * Render the ending screen (game over)
 * Shows ending title, narrative, final score, and options
 */
export function renderEndingScreen(
  state: Game_State,
  ending: EndingCode,
  score: number
): string {
  const endingData = Ending_Resolver.getEnding(ending);
  const lines: string[] = [];

  // Title
  lines.push('');
  lines.push('═════════════════════════════════════════════════════════════════════');
  lines.push('');

  // Ending Title
  const titlePadding = Math.floor((69 - endingData.title.length) / 2);
  const titleLine = ' '.repeat(titlePadding) + endingData.title;
  lines.push(titleLine);
  lines.push('');

  // Narrative (wrap at 70 chars)
  const narrativeLines = wrapText(endingData.narrative, 70);
  for (const line of narrativeLines) {
    lines.push('  ' + line);
  }
  lines.push('');

  // Score
  lines.push(`Final Score: ${score}`);
  lines.push('');
  lines.push('Press [P] to submit score, [X] to return to menu.');
  lines.push('');

  // Pad to 25 lines
  while (lines.length < 25) {
    lines.push('');
  }

  return formatScreenBuffer(lines);
}

/**
 * Render the Hall of Fame screen
 * Shows top 5 scores from localStorage
 */
export function renderHallOfFameScreen(entries: HallOfFameEntry[]): string {
  const lines: string[] = [];

  // Title
  lines.push('');
  lines.push('═════════════════════════ HALL OF FAME ═════════════════════════════');
  lines.push('');

  if (entries.length === 0) {
    lines.push('No scores recorded yet.');
    lines.push('');
  } else {
    // Show top 5
    const topFive = entries.slice(0, 5);
    lines.push('  Rank  Name           Score  Ending');
    lines.push('  ────  ─────────────  ─────  ──────────────');

    for (let i = 0; i < topFive.length; i++) {
      const entry = topFive[i];
      const rank = String(i + 1).padStart(2, ' ');
      const name = entry.playerName.padEnd(13, ' ');
      const score = String(entry.score).padStart(5, ' ');
      const ending = entry.ending.substring(0, 13).padEnd(13, ' ');

      const line = `  ${rank}    ${name} ${score}  ${ending}`;
      lines.push(line);
    }
    lines.push('');
  }

  lines.push('Press [X] to return to menu.');
  lines.push('');

  // Pad to 25 lines
  while (lines.length < 25) {
    lines.push('');
  }

  return formatScreenBuffer(lines);
}

/**
 * Format screen buffer as ANSI string with proper styling
 * All lines are constrained to 80 columns with blue background, white text
 */
function formatScreenBuffer(lines: string[]): string {
  const formatted: string[] = [];

  for (let i = 0; i < 25; i++) {
    let line = lines[i] || '';

    // Ensure line is exactly 80 characters (pad with spaces, truncate if needed)
    if (line.length > 80) {
      line = line.substring(0, 80);
    } else if (line.length < 80) {
      line = line + ' '.repeat(80 - line.length);
    }

    formatted.push(line);
  }

  // Build ANSI string with color codes
  const ansiLines = formatted.map(
    (line) => `\x1b[44m\x1b[37m${line}\x1b[0m`
  );

  return ansiLines.join('\n');
}

/**
 * Utility: wrap text to a given column width
 */
function wrapText(text: string, width: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if (currentLine.length + word.length + 1 <= width) {
      if (currentLine.length > 0) {
        currentLine += ' ';
      }
      currentLine += word;
    } else {
      if (currentLine.length > 0) {
        lines.push(currentLine);
      }
      currentLine = word;
    }
  }

  if (currentLine.length > 0) {
    lines.push(currentLine);
  }

  return lines;
}
