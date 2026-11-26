# GhostNet — Product Requirements (input for Kiro specs)

Status: planning draft v2, 2026-11-26 KST (v2: all in-app text is English — user decision 11/26, English-language contest). This document is the human-written input that will be pasted into Kiro to generate `requirements.md` / `design.md` / `tasks.md` specs. No project code exists yet; all code is to be written inside Kiro after this point.

Category: **Resurrection** — bring a dead technology back to life.
Working title: **GhostNet** (fictional network name; no real Korean telecom brand, logo or service name is used anywhere).

## 1. Dead technology being resurrected

Korean "PC tongsin" (1988–2007): text-only online services reached by dial-up modem, used by millions before the web. Users typed `go` commands into blue DOS terminals, posted in boards, met in chat rooms, and played door games. The last large service shut down in 2007; most of its culture survives only in screenshots.

Why it matters to judges: few people outside Korea have seen it. It is a real, specific dead platform, not generic "retro".

## 2. One-line pitch

"Dial in to a Korean online network that shut down in 2007 — and find out who never logged off."

## 3. Users and goals

| User | Goal |
|---|---|
| Curious visitor (judge) | Experience the dial-up ritual and the network in < 2 minutes without reading instructions |
| Retro / Korean-internet nostalgic | Explore boards and chat that feel authentic |
| Player | Finish one run of the door game in ~5 minutes |

## 4. Requirements (EARS style, to be refined in Kiro)

### R1 Dial-up connection
- WHEN the user presses CONNECT, the system SHALL play a modem handshake synthesized at runtime with the Web Audio API (no recorded or copyrighted audio).
- The system SHALL show the connect log line by line (`ATDT 555-0131`, `CONNECT 14400`, …) using a fictional number.
- WHEN audio is muted or autoplay is blocked, the system SHALL still complete the sequence with text only.
- The user SHALL be able to skip the sequence with any key after the first run.

### R2 Terminal emulator
- The system SHALL render an 80×25 character grid with the 16-color ANSI palette and a blue-background default theme.
- The system SHALL support ANSI SGR escape codes (colors, bold, reverse) and cursor positioning used by bundled screens.
- All in-app text SHALL be English (ASCII + CP437-style box/block characters). No Hangul is shown in the UI.
- Output SHALL be throttled to the selected baud rate (2400 / 9600 / 14400 / "unlimited").
- A CRT look (scanlines, slight curvature, phosphor glow) SHALL be pure CSS and SHALL be switchable off.

### R3 Command shell
- The system SHALL accept `go <keyword>` navigation, numeric menu choices, `p` (previous), `t` (top), `x` / `bye` (log off), `h` (help).
- Unknown commands SHALL get a period-style error line and a hint, never a crash.
- Every menu label, prompt, error and post SHALL be in English. Korean setting is conveyed through the story (place names, dates, period details described in English), not through Korean text.

### R4 Boards
- The system SHALL ship 3 boards (Free, Humor, Game Club) seeded with fictional posts dated 1994–2007, written for this project.
- The user SHALL be able to list, read and write posts. User posts persist in the browser (localStorage).
- Haunting mechanic: a post dated the night of the shutdown is "still being written"; each visit it grows by a few lines, revealing the story of the last sysop.
- Ghost replies: after the user posts, a ghost user replies within a few seconds using generated period-style text.

### R5 Chat room with the ghost sysop
- The system SHALL offer one chat room where idle ghost users appear and leave.
- The sysop ghost SHALL answer the user in English with a rule-based conversational engine (ELIZA-style pattern matching). No paid AI API is called.
- The sysop SHALL know which boards and game rooms the user has visited this session and refer to them.

### R6 Door game — "The Last Night Shift"
- Turn-based text RPG in the style of 1990s BBS door games: 10 turns per "night".
- The player is the night operator; each turn they choose: patrol a board, fix a line, talk to a ghost, or fight a corrupted file (simple combat with HP / items).
- The game SHALL end in one of at least 3 endings depending on choices (e.g. shut the server down, stay forever, let the ghosts log off).
- High scores SHALL be stored locally and shown on a "Hall of Fame" ANSI screen.

### R7 Accessibility and reach
- A "plain mode" SHALL render the same content as accessible HTML text (screen-reader friendly, no CRT effects, no throttling).
- `prefers-reduced-motion` SHALL disable flicker and throttling by default.
- The app SHALL work on desktop Chrome/Firefox/Safari; on mobile it SHALL show an on-screen key bar.

### R8 Delivery constraints (from the official rules)
- Free public URL that stays up until the end of judging (2027-01-29). Plan: static build on GitHub Pages; no server, no paid services.
- Public GitHub repo with an open-source license (MIT) and the `/.kiro` folder committed at the root (never gitignored).
- English-only UI, English README, English demo video (subtitles/narration).

## 5. Out of scope (MVP)
- Real multi-user networking (stretch: shared guestbook on a free backend if time allows).
- Real telnet/serial connections.
- Any real brand, logo, phone number or service name of historical Korean networks.

## 6. Technical direction (to be confirmed in Kiro design.md)
- Vite + TypeScript, no UI framework. Terminal as a DOM grid (one span per run of same-style cells) for crisp text.
- Modules: `terminal/` (grid, ANSI parser, throttle), `shell/` (command router), `boards/`, `chat/` (pattern engine), `door/` (game state machine), `audio/` (modem synth), `content/` (ANSI screens, seed posts as JSON).
- Tests: Vitest + fast-check property-based tests.
- CI: GitHub Actions build + test + deploy to Pages.

## 7. How Kiro will be used (so the write-up is true)

| Kiro feature | Planned use |
|---|---|
| Spec-driven development | One spec per module: terminal, shell, boards, chat, door game. Requirements from §4 → Kiro design → tasks executed task by task |
| Steering | `product.md` (tone: haunted but warm, no gore), `tech.md` (stack, no paid APIs), `structure.md`, `english-copy.md` (all UI text in plain English, period-flavoured; no Hangul), `ansi-style.md` (80 cols, 16 colors) |
| Agent hooks | On save of `content/**/*.ans` → check every line fits 80 columns; on save of `content/posts/*.json` → check no real brand names / phone numbers and no Hangul in UI content; on save of `src/**/*.ts` → run related tests |
| Property-based tests (fast-check tasks in the specs; not the IDE Correctness feature) | ANSI parser: parse(render(x)) round-trip; every screen fits 80×25; command parser never throws on any input; door game state stays valid for any choice sequence |
| Vibe sessions | ANSI art screens and seed post writing iterations |

Evidence to keep for the write-up: spec files, hook files, steering files, and screenshots of task runs in Kiro.

## 8. Judging criteria mapping

| Criterion (20% each) | How GhostNet scores |
|---|---|
| Potential Impact | Digital-heritage preservation of a platform with almost no playable record; reusable 80×25 terminal engine for other BBS revivals |
| Technological Implementation (Kiro) | 5 specs, 5 steering docs, 3+ hooks, property-based tests — all visible in `/.kiro` |
| Design | Authentic blue terminal + CRT, ANSI art, synthesized modem sound, plain mode |
| Innovation / Idea | A dead platform most judges never saw, with a story hidden inside its own boards |
| Presentation | 3-minute video that starts with the modem sound and ends with the last ghost logging off |

## 9. Bonus prizes in reach
- Best Student Project (Resurrection) $1,500 — user is an enrolled student (proof may be requested).
- Best Demo $1,000 — needs a top Presentation score.
- Blog / social prizes need a public post → user confirmation before posting.
