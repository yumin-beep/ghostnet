/**
 * GhostNet Main Menu Screen
 *
 * Displays the main menu after dial-in sequence completes.
 * All content fits within 80 columns × 25 rows as ANSI-formatted text.
 * English only, no Hangul, fictional GhostNet network name only.
 */

export function getMainMenuANSI(): string {
  return `\x1b[0m\x1b[44m\x1b[37m
\x1b[1m┌────────────────────────────────────────────────────────────────────────────────┐\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│                              Welcome to GhostNet                                 │\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│                      Free Community Online Services (since '94)                   │\x1b[0m\x1b[44m\x1b[37m
\x1b[1m└────────────────────────────────────────────────────────────────────────────────┘\x1b[0m\x1b[44m\x1b[37m

\x1b[1m╭─ MAIN MENU ─────────────────────────────────────────────────────────────────────╮\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [1] Read Posts (Free Board)                                                   \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [2] Write Post (Compose New Message)                                         \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [3] Chat with Sysop                                                           \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [4] The Last Night Shift (Door Game)                                         \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [5] Hall of Fame (High Scores)                                               \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [H] Help                                                                      \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [X] Logoff                                                                    \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m╰──────────────────────────────────────────────────────────────────────────────────╯\x1b[0m\x1b[44m\x1b[37m

Command? `;
}
