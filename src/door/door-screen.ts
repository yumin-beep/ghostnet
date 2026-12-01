/**
 * Door Game Screen Renderer
 * Renders game state and endings as 80×25 ANSI screens
 */

import { Game_State, EndingCode, ITEM_REGISTRY, MAX_TURNS } from './door-models';
import { Ending_Resolver } from './ending-resolver';
import { Score_Calculator, HallOfFameEntry } from './score-calculator';

/**
 * Get narrative text for the last action based on game state
 */
function getLastActionNarrative(state: Game_State, lastChoiceIdx: number): string {
  if (lastChoiceIdx < 0 || lastChoiceIdx >= state.choices.length) {
    return '';
  }

  const lastChoice = state.choices[lastChoiceIdx];
  const dialogues: Record<string, string[]> = {
    patrol: [
      'You patrol the network. A ghost appears and whispers a secret: "Some data is still alive."',
      'You patrol the boards. Among corrupted files, you find something valuable.',
      'The digital corruption ripples across the network. You feel a sharp pain.',
      'You explore the system. Fragments of old memories drift by.',
    ],
    fix: [
      'You carefully repair a corrupted line. The network stabilizes. You recover something precious.',
      'The repair works. Something precious has been saved from the void.',
      'You attempt the repair, but the corruption lashes out. You are burned by digital electricity.',
      'The file resists. It lashes out at you with malicious code.',
    ],
    talk: [
      'The ghost speaks: "Some of us never left. We couldn\'t bear to disconnect."',
      'A faint voice: "You\'re the first visitor in so long. The network remembers."',
      'The ghost shares: "If you gather the pieces of the network\'s memory, you might understand."',
      'The ghost warns: "Be careful. Not all corruption is accidental."',
    ],
    fight: [
      'You confront a corrupted entity. The digital duel is fierce. Its form dissolves.',
      'You defeat the corrupted file. Its form dissolves into harmless data fragments.',
      'The corruption overwhelms you. Everything goes dark.',
      'You cannot fight it alone. The network claims you.',
    ],
  };

  const lines = dialogues[lastChoice] || [];
  if (lines.length === 0) return '';

  // Use turn number for deterministic selection
  const idx = state.turnCount % lines.length;
  return lines[idx];
}

/**
 * Get scene text based on turn number
 */
function getSceneText(turnCount: number): string {
  if (turnCount <= 2) {
    return '  The network hums around you, alive but fading.\n  You sense the presence of ghosts, waiting in the dark.';
  } else if (turnCount <= 5) {
    return '  Midnight approaches. The corrupted files pulse with strange energy.\n  Time is running out. The network grows colder.';
  } else {
    return '  Near dawn. The network feels like a tomb, beautiful and silent.\n  One last chance to find the truth before it fades forever.';
  }
}

/**
 * Render the current game state as an 80×25 ANSI screen
 * Shows: title, turn counter, HP bar, inventory, scene, turn result, and numbered choices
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

  // Last turn narrative (if any actions taken)
  if (state.choices.length > 0) {
    const narrative = getLastActionNarrative(state, state.choices.length - 1);
    if (narrative) {
      lines.push('Last Turn:');
      const narrativeLines = wrapText(narrative, 70);
      for (const line of narrativeLines) {
        lines.push(`  ${line}`);
      }
      lines.push('');
    }
  }

  // Scene text (changes with turn number)
  lines.push('Scene:');
  const sceneLines = getSceneText(state.turnCount).split('\n');
  for (const line of sceneLines) {
    lines.push(line);
  }
  lines.push('');

  // Actions / Choices
  lines.push('What do you do?');
  lines.push('');
  lines.push('  [1] Patrol   - Explore the network');
  lines.push('  [2] Fix      - Repair network systems');
  lines.push('  [3] Talk     - Speak with the ghosts');
  lines.push('  [4] Fight    - Combat corruption');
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
