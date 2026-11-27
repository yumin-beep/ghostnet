/**
 * GhostNet Screen Functions
 *
 * All screens are built with the box() helper to ensure they fit exactly within
 * 80 columns × 25 rows. Each exported function returns an ANSI string safe for display.
 */

import { box } from './box-helper';

const style = `\x1b[0m\x1b[44m\x1b[37m`; // Reset, blue bg, white fg
const bold = `\x1b[1m`;
const reset = `\x1b[0m`;

/**
 * Connect/Dial-In Screen: shown before handshake
 * Prompts user to press Enter or click CONNECT
 */
export function getConnectScreen(): string {
  const lines = [
    '',
    '                     Ready to dial in? Press Enter or click CONNECT              ',
    '',
    '                     (Dial-in audio will play unless muted)                      ',
    '',
  ];

  return (
    `${style}` +
    box('GhostNet Online Services', lines, 80) +
    `${bold}[CONNECT]${reset}${style}\n`
  );
}

/**
 * Logoff Screen: shown when user exits with 'X', 'bye', or 'logoff'
 */
export function getLogoffScreen(): string {
  const lines = [
    '',
    '                           No carrier. Goodbye.                                 ',
    '',
  ];

  return `${style}` + box('GhostNet Online Services', lines, 80);
}

/**
 * Help Screen: shown with 'H' or 'help' command
 */
export function getHelpScreen(): string {
  const lines = [
    '  [1-5] Select menu option                                                      ',
    '  [H]   This help                                                               ',
    '  [T]   Return to main menu (Top)                                              ',
    '  [P]   Previous screen                                                        ',
    '  [X]   Logoff (same as [bye])                                                  ',
    '  [GO <name>] Visit a board (e.g., \'go free\', \'go humor\', \'go chat\')       ',
    '',
    '  Welcome to GhostNet. The network is preserved as it was the night             ',
    '  it shut down. Someone never logged off. The last post grows each             ',
    '  time you visit it.                                                           ',
  ];

  return `${style}` + box('HELP', lines, 80) + '\nCommand? ';
}
