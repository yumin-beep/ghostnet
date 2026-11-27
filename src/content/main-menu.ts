/**
 * GhostNet Main Menu Screen
 *
 * Displays the main menu after dial-in sequence completes.
 * All content fits within 80 columns × 25 rows as ANSI-formatted text.
 * English only, no Hangul, fictional GhostNet network name only.
 */

import { box } from './box-helper';

const style = `\x1b[0m\x1b[44m\x1b[37m`; // Reset, blue bg, white fg
const bold = `\x1b[1m`;
const reset = `\x1b[0m`;

export function getMainMenuANSI(): string {
  // Header box with welcome message
  const headerLines = [
    '                             Welcome to GhostNet                                 ',
    '                     Free Community Online Services (since \'94)                   ',
  ];

  // Menu box content
  const menuLines = [
    '',
    '  [1] Read Posts (Free Board)                                                   ',
    '  [2] Write Post (Compose New Message)                                          ',
    '  [3] Chat with Sysop                                                            ',
    '  [4] The Last Night Shift (Door Game)                                          ',
    '  [5] Hall of Fame (High Scores)                                                ',
    '  [H] Help                                                                       ',
    '  [X] Logoff                                                                     ',
    '',
  ];

  return (
    `${style}` +
    box('', headerLines, 80) +
    '\n' +
    box('MAIN MENU', menuLines, 80) +
    '\nCommand? '
  );
}
