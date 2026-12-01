# GhostNet

Dial in to a Korean-style online network that shut down in 2007, and find out who never logged off.

## What is GhostNet?

GhostNet is a playable resurrection of the Korean "PC tongsin" (1988–2007) — text-only dial-up networks that operated before the web reached Korea. Users experienced message boards, chat rooms, file transfer, and door games through a modem handshake and an 80×25 terminal.

This project is a Kiroween 2026 entry in the Resurrection category. It runs entirely in the browser as a static web app—no server, no paid APIs. The network is fictional, and all UI is in English. Korean setting and atmosphere are conveyed through story details in posts and historical references (1994–2007 dates, Seoul location names).

### Core experience

- **Dial in** with a synthesized modem handshake and a line-by-line connect log (optional CRT effects). The baud selector changes the connect speed shown in the status line; it does not slow down screen output yet.
- **Navigate boards** with DOS-style `go` commands (`go free`, `go humor`, `go game`).
- **Read posts** that grow by a few lines each night you visit — a frozen memory of the network's last operator.
- **Chat** with an idle sysop ghost (pattern-based, no AI service).
- **Play** "The Last Night Shift," a 5-minute turn-based door game with multiple endings and a Hall of Fame leaderboard.

### Try it now

1. Open the app (run locally or visit deployed version).
2. Press **Enter** or click **[CONNECT]**.
3. After dial-in, type `go free` to visit the Free Board.
4. Type `5` to enter the Chat Room.
5. Type `6` to start the door game.
6. Type `x` or `bye` to logoff.

For help, type `h` at any menu.

## Technical Stack

- **Build**: Vite + TypeScript (strict mode).
- **Runtime**: Static web app (HTML + JS + CSS). Deployed to GitHub Pages.
- **Audio**: Web Audio API modem synthesis only (no recorded audio).
- **Testing**: Vitest + fast-check property-based tests (100+ runs per property).
- **Terminal**: 80×25 ANSI character grid with SGR parser (colors, bold, reverse video).
- **Accessibility**: Plain text mode with aria-live screen reader support, respects prefers-reduced-motion.

## Run & Build

```bash
npm install
npm run dev      # Start dev server; open the printed localhost URL
npm test         # Run Vitest + property-based tests
npm run build    # Static build to dist/
npm run test:ui  # Vitest UI dashboard
```

## How Kiro Was Used

This project was developed with Kiro CLI, using steering files and specs to guide design and implementation. The process was iterative: prompts, run logs, and evidence are documented in the repo.

### Steering files (`.kiro/steering/`)

Five Markdown files define the project constraints and identity:

1. **product.md**: Core story, target users, tone (haunted but warm), boundaries (fictional network, English only, no gore).
2. **tech.md**: Technology stack, module structure, security constraints (no paid services, no external APIs).
3. **structure.md**: Directory layout, test placement (tests live next to sources), .kiro/ commitment.
4. **english-copy.md**: Vocabulary (1990s BBS phrasing), Hangul prohibition, fictional place names.
5. **ansi-style.md**: 80×25 grid, 16-color ANSI palette, CP437 box-drawing, accessibility (plain mode, prefers-reduced-motion).

### Specs and requirements

The project uses two design specs stored in the working directory (or docs/) to track requirements and design decisions:

- **Specification 1**: Core UX flow, terminal rendering, ANSI parser, command router.
- **Specification 2**: Door game state machine, combat balance, ending resolution, scoring.

Each spec includes:
- **Requirements**: What the system must do (user-facing and technical).
- **Design**: How it works (architecture, state diagrams, algorithms).
- **Tasks**: Incremental work items to implement the spec.

### Agent hooks (`.kiro/hooks/`)

Three validation hooks run automatically on file save:

1. **ansi-width**: Validates that all rendered screens and seed posts fit within 80 columns (stripping ANSI codes). Runs `node scripts/check-ansi-width.mjs` on saves to `src/content/` and `src/door/`.

2. **content-safety**: Scans seed posts for prohibited content: Hangul characters, real Korean telecom brand names (Hitel, Chollian, Nownuri, Unitel), and real phone number patterns. Runs `node scripts/check-content.mjs` on saves to `src/content/posts/*.json`.

3. **related-tests**: Runs `npx vitest related --run` after each TypeScript file save, executing related unit tests in real time.

These hooks prevent errors early and enforce the product identity and style guide continuously.

### Property-based testing

The codebase uses **fast-check** to validate invariants:

- **Parser round-trip** (`src/terminal/parser.test.ts`): For any ANSI-formatted text, parse → render → parse produces visually identical output (150+ runs).
- **Game state validity** (`src/door/door-game.test.ts`): After any action sequence, game state remains valid (HP in bounds, turn count valid, inventory items exist). Tests survive HP damage, item collection, and state transitions (100+ runs).
- **Screen width** (`src/terminal/text-converter.test.ts`): All content fits within 80 columns after ANSI stripping.

Each property has 100–200 runs with shrinking; if a property fails, fast-check shows the minimal failing input.

### Honest notes on development

- **Visual mock**: A static mock (`docs/design/mock.html`) was created before coding and used as a reference for the main menu and terminal layout. This design-first approach helped establish the aesthetic.
- **Fixes made outside Kiro**: these commits contain code or test changes made by hand, not by Kiro:
  - `207a626`: last four terminal tests (parser round-trip test helper, injectable clock in the throttle, throttle test timing)
  - `bce3c6e`: in-memory localStorage for Vitest on Node 25
  - `5affa12`: mixed commit; the remaining fast-check v4 test arbitraries in `board-manager.test.ts` were changed by hand (the commit message says which part)
  - `63f0b3c`: the screen did not refresh after Enter/CONNECT (old frame never cleared), layout and CRT styles, README stub
  - `a9c4b62`: mixed commit; one test expectation in `src/main.test.ts` was changed by hand
  - `ff8e52e`: post view that never reaches the command line, relative paths in hook logs, `.gitignore` so evidence logs are kept (its message says which part was Kiro)
  - `42f13f7`: mixed commit; one Kiro change (ghost replies marked as haunted) was reverted by hand before the next Kiro run fixed the types
  - `c287df5`: mixed commit; four new test files switched from `window` to `globalThis`, the storage date keeps its UTC marker, one mail-count test relaxed
  - `ccae7d4`: mixed commit; the Write Post screen is redrawn after each body line
- **Plain text mode** (this final pass): Added semantic HTML rendering and aria-live regions for screen reader accessibility. Fully keyboard-navigable in both CRT and plain text modes.

## Accessibility

GhostNet supports both graphical and accessible modes:

- **CRT mode** (default): Rounded glass terminal, scanlines, phosphor glow. Visual effects can be toggled. Respects `prefers-reduced-motion`.
- **Plain text mode**: Semantic HTML (headings, lists, paragraphs), no visual effects, aria-live announcements for screen reader users.
- **Input**: Command line is always keyboard-accessible; mobile devices get an on-screen key bar and touch-friendly input field.

Toggle plain text mode with the "Plain text" checkbox in the toolbar, or the browser will auto-enable it if `prefers-reduced-motion` is detected.

## Directory Structure

```
ghostnet/
├── src/
│   ├── terminal/          # Grid renderer, ANSI parser, throttle module (tested, not yet wired to screen output), text conversion
│   ├── shell/             # Command router (go, menu, p, t, x, bye, h)
│   ├── boards/            # Post list, read, write; seed data; haunting mechanics
│   ├── chat/              # Sysop conversation engine (pattern-based)
│   ├── door/              # Door game state machine, endings, scores
│   ├── audio/             # Modem handshake synthesis (Web Audio)
│   ├── content/           # ANSI screens, seed posts (JSON)
│   ├── main.ts            # App entry point
│   ├── styles.css         # Terminal and plain mode styling
│   └── index.html         # HTML template
├── .kiro/
│   ├── steering/          # Five product and technical guides
│   ├── hooks/             # Validation scripts (ansi-width, content-safety, related-tests)
│   └── settings/          # (MCP config if used)
├── docs/
│   ├── design/            # Mock and reference materials
│   └── kiro-evidence/     # (Kiro prompts and run logs, if archived)
├── scripts/               # Validation and build helpers
├── tests/                 # (Alternative: **/*.test.ts next to sources)
├── package.json, vite.config.ts, tsconfig.json
└── README.md
```

Tests live as `*.test.ts` next to source files in `src/`.

## License

MIT

---

## Credits

Built with **Kiro CLI** for Kiroween 2026 (Resurrection category).

Inspired by the history of Korean dial-up networks ("PC tongsin") and the preservation of digital culture. This project is entirely fictional—no real network, brand, or service is represented.

