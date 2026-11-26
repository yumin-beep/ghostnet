---
inclusion: always
---

# GhostNet Technical Stack

## Build & runtime

- **Vite** with TypeScript (strict mode).
- **No UI framework** — DOM manipulation and CSS only.
- Static HTML + JS + CSS build; deployed to GitHub Pages.
- No server, no paid APIs or services.

## Code structure

Modules live in `src/`:

- `terminal/`: 80×25 character grid, ANSI SGR parser (colors, bold, reverse, cursor), baud-rate throttling.
- `shell/`: command router (`go`, menu numbers, `p`, `t`, `x`, `bye`, `h`).
- `boards/`: post list / read / write; seed posts as JSON; localStorage persistence.
- `chat/`: ghost sysop conversation engine (rule-based pattern matching, ELIZA-style; no paid AI).
- `door/`: turn-based RPG state machine for "The Last Night Shift"; game endings; high-score storage.
- `audio/`: Web Audio API modem handshake synthesis only (no recorded audio).
- `content/`: ANSI screens and seed posts (all files must fit 80 columns).

Tests: Vitest with **fast-check property-based tests** (ANSI round-trip parsing, screen bounds, command safety, game state validity).

## Security & constraints

- No third-party APIs or authentication services.
- No paid services (Vercel, Netlify, etc.). Free GitHub Pages only.
- Fast-check for property-based testing; no other test libraries.
- Web Audio API for sound synthesis; never load external audio or copyrighted content.
