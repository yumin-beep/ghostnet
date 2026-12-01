# Kiro usage summary (GhostNet)

Written 2026-12-01 from the repository history and the files in this folder. Counts are as of commit 541a917.

## Kiro features used, with evidence

| Feature | What was done | Evidence |
|---|---|---|
| Steering | 5 files generated with kiro-cli: product, tech, structure, english-copy, ansi-style | `.kiro/steering/`, `prompt-01-steering.txt`, `run-01-steering.log`, commit 94e597e |
| Specs (spec mode) | 2 feature specs created with `/spec new` (requirements → design → tasks): `terminal-shell`, `boards-chat-door` | `.kiro/specs/`, `run-02-spec-a.typescript`, `run-02-spec-a-resume.typescript`, commits d8d47f4, 61cfc77 |
| Task execution | Part of the terminal-shell tasks ran in spec mode (sub-agents); all later tasks were run as headless kiro-cli prompts that point at the spec tasks | `run-02-spec-a-resume.typescript`, `prompt-03` … `prompt-27`, `run-03` … `run-27` logs |
| Agent hooks | 3 PostFileSave hooks: ANSI 80-column check, content safety (no Hangul, real network brands, phone numbers), related tests | `.kiro/hooks/`, `scripts/`; listed as loaded by `/hooks` in kiro-cli; hook runs recorded in `hook-runs.log` (first entries 2026-12-01T01:06:40Z) |
| Property-based tests | fast-check properties written by Kiro: ANSI parse/render round-trip, screen bounds, command parser never throws, throttle timing (the throttle module is tested but not yet wired to screen output), post width, sysop reply, door game state validity | `src/**/*.test.ts` |

## Numbers

- Specs: 2. Top-level tasks: 8 (terminal-shell) + 8 (boards-chat-door); 52 checklist lines in total including sub-tasks.
- Commits: 39 in total.
  - 30 commits made from Kiro output: steering (94e597e), the two specs (d8d47f4, 61cfc77), the first task run (9e75ae8) and 26 commits starting with "Kiro". Two of them also contain small changes made by hand, and their messages say so: a9c4b62 (one test expectation) and 42f13f7 (one Kiro change reverted before the next Kiro run).
  - Fixes made outside Kiro: 207a626, bce3c6e, 63f0b3c. Mixed commits (part Kiro, part by hand; each message says which part): 5affa12, ff8e52e.
  - Documentation written outside Kiro: 6e108e8, 9942c8a, 541a917 (this summary and the README list). Initial commit: 6964e44 (license and the product requirements document).
- Tests: 386 passing (`npm test`, Vitest + fast-check); `tsc --noEmit` reports no errors. A rare failure (about 1 in 20 full runs) was seen twice and not reproduced in 40 later runs; fast-check now uses a fixed seed.
- Seed posts: 27 (Free 8, Humor 9, Game Club 10).
- Hook runs logged in `hook-runs.log`: 37 lines, all three hooks present.
- Kiro credits (free plan, 50 per month, no paid plan or add-on credits): November cycle 41.95 used; December cycle 35.12 used and 14.88 left as of 2026-12-01.
- Model: claude-haiku-4.5 for almost all runs; one run with `auto` (prompt-04).

## How the work was split

- Kiro (kiro-cli) wrote the steering, the specs and the application code and tests. Tool access in headless runs was limited to reading and writing files; tests were run outside Kiro and the results were passed back in the next prompt (see the `npm-test-*.txt` files).
- A visual mock (`docs/design/mock.html`) was made before coding and given to Kiro as a reference for the main menu.
- Manual fixes outside Kiro are listed above.
