/**
 * GhostNet Main Menu Screen
 *
 * Displays the main menu after dial-in sequence completes.
 * All content fits within 80 columns × 25 rows as ANSI-formatted text.
 * English only, no Hangul, fictional GhostNet network name only.
 *
 * Visual design per mock.html: logo block, status line, menu with counts, sysop message.
 */

import { Board_Manager } from '../boards/board-manager';
import { getUnreadMailCount } from '../chat/mail-storage';

const style = `\x1b[0m\x1b[44m\x1b[37m`; // Reset, blue bg, white fg
const bold = `\x1b[1m`;
const cyan = `\x1b[36m`;
const bright_cyan = `\x1b[96m`;
const blue_bright = `\x1b[94m`;
const magenta_bright = `\x1b[95m`;
const reset = `\x1b[0m`;

/**
 * Get the current date/time formatted for the status line
 * Uses fixed time for now (can be enhanced to show actual time)
 */
function getStatusLine(baudRate: string = '14400'): string {
  // Fixed timestamp: 1996-10-31 23:58
  const timestamp = '1996-10-31 23:58';
  const onlineCount = '3,217';
  const ghostCount = '3,214';
  
  return `${bold}${cyan}GhostNet${reset}${style} │ ${bold}CONNECT ${baudRate} bps${reset}${style} │ ${timestamp} │ ${bold}Online: ${onlineCount} (ghosts: ${ghostCount})${reset}${style}`;
}

/**
 * Build GHOSTNET block-letter logo (ASCII art)
 * Fits within 80 columns, cyan/blue colorized
 */
function getLogoLines(): string[] {
  return [
    `${cyan}      ██████  ██   ██  ██████  ███████ ████████ ███    ██ ███████ ████████${reset}${style}`,
    `${cyan}     ██       ██   ██ ██    ██ ██         ██    ████   ██ ██         ██   ${reset}${style}`,
    `${bright_cyan}     ██   ███ ███████ ██    ██ ███████    ██    ██ ██  ██ █████      ██   ${reset}${style}`,
    `${bright_cyan}     ██    ██ ██   ██ ██    ██      ██    ██    ██  ██ ██ ██         ██   ${reset}${style}`,
    `${magenta_bright}      ██████  ██   ██  ██████  ███████    ██    ██   ████ ███████    ██   ${reset}${style}`,
    `${reset}${style}                  ── the last user never logged off ──${reset}${style}`,
    `${bright_cyan}                    Seoul, 1996. Lines open all night.${reset}${style}`,
  ];
}

export function getMainMenuANSI(baudRate: string = '14400', boardManager?: Board_Manager): string {
  const statusLine = getStatusLine(baudRate);
  const logoLines = getLogoLines();

  // Get real post counts from board manager
  let freeCount = 0;
  let humorCount = 0;
  let gameCount = 0;
  if (boardManager) {
    const stats = boardManager.getAllBoardStats();
    for (const stat of stats) {
      if (stat.name === 'Free') freeCount = stat.postCount;
      if (stat.name === 'Humor') humorCount = stat.postCount;
      if (stat.name === 'Game Club') gameCount = stat.postCount;
    }
  }

  // Get unread mail count
  const mailCount = getUnreadMailCount();
  const mailIndicator = mailCount > 0 ? `[${mailCount} unread]` : '[0 unread]';

  // Build menu lines with counts
  const menuLines = [
    `  ${bold}${cyan}1.${reset}${style} Free Board          ${bold}${bright_cyan}[${freeCount} posts]${reset}${style}     ${bold}${cyan}5.${reset}${style} Chat Room         ${bold}${bright_cyan}[3 inside]${reset}${style}`,
    `  ${bold}${cyan}2.${reset}${style} Humor Board         ${bold}${bright_cyan}[${humorCount} posts]${reset}${style}      ${bold}${cyan}6.${reset}${style} Door Games        ${bold}${bright_cyan}[night shift]${reset}${style}`,
    `  ${bold}${cyan}3.${reset}${style} Game Club           ${bold}${bright_cyan}[${gameCount} posts]${reset}${style}      ${bold}${cyan}7.${reset}${style} Mail              ${bold}${bright_cyan}${mailIndicator}${reset}${style}`,
    `  ${bold}${cyan}4.${reset}${style} Notices             ${bold}${bright_cyan}[NEW 1]${reset}${style}         ${bold}${cyan}8.${reset}${style} Help${reset}${style}`,
  ];

  const sysopLine = `  ${bold}${cyan}[SYSOP]${reset}${style} Funny. Nobody has logged off tonight.`;

  const footer = `  ${bold}${reset}${style}Type GO <menu>, a number, or X to log off.${reset}${style}`;

  // Build output with status line at top, logo, menu, sysop message, footer
  let output = `${style}${statusLine}\n`;
  output += '\n';
  
  // Add logo
  for (const line of logoLines) {
    output += line + '\n';
  }
  
  output += '\n';
  
  // Add menu items
  for (const line of menuLines) {
    output += line + '\n';
  }
  
  output += '\n';
  output += sysopLine + '\n';
  output += '\n';
  output += footer;

  return output;
}
