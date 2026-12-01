Last planned pass (no shell commands; I run npm test and the browser):
1. Plain mode (R7): when "Plain text" is checked or prefers-reduced-motion is set, show the same current screen as accessible HTML text (semantic headings and lists where it helps, no CRT effects, no throttling), and keep the command input usable with the keyboard. Add an aria-live region so screen readers hear new output. Test the pure text-conversion function.
2. Door game balance: one fight currently takes HP from 100 to 26. Tune damage so a typical night of 10 turns with 2-3 fights can be survived, and a reckless player can still lose. Keep the property test passing.
3. Replace README.md with a full English README for judges:
   - What GhostNet is (Resurrection category; Korean 1990s "PC tongsin" dial-up networks, fictional network name) and a 30-second "how to try it" (press Enter, `go free`, menu 5 chat, menu 6 door game).
   - "How Kiro was used": steering files (list the five), two specs with requirements/design/tasks, three agent hooks (what each checks), property-based tests with fast-check, and that the work was driven by the Kiro CLI with prompts and run logs kept in docs/kiro-evidence/.
   - Honest notes: a visual mock (docs/design/mock.html) was made before coding and used as a reference; a few fixes were made by hand outside Kiro and those commits are marked "manual fix (not Kiro)".
   - Run, test and build commands; tech stack; MIT license.
   Keep the existing "Kiro hooks" section content but merge it in. No marketing superlatives; plain, factual English.
