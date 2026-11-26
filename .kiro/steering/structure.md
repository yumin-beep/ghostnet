---
inclusion: always
---

# GhostNet Repository Structure

## Directory layout

```
ghostnet/
├── src/
│   ├── terminal/          # Grid renderer, ANSI parser, throttle
│   ├── shell/             # Command router (go, menu, p, t, x, bye, h)
│   ├── boards/            # Post list, read, write; seed data
│   ├── chat/              # Sysop conversation engine (pattern-based)
│   ├── door/              # Door game state machine, endings, scores
│   ├── audio/             # Modem handshake synthesis (Web Audio)
│   └── content/           # ANSI screens, seed posts (JSON)
├── tests/                 # (Alternative: **/*.test.ts next to sources)
├── docs/
│   └── requirements/      # Product requirements, design specs, tasks
├── .kiro/
│   ├── steering/          # (This folder: 5 markdown files)
│   ├── hooks/             # (Optional: post-save validation)
│   └── settings/
└── package.json, vite.config.ts, tsconfig.json, etc.
```

## Test placement

Tests live as `*.test.ts` **next to source files** in `src/`:
- `src/terminal/parser.ts` → `src/terminal/parser.test.ts`
- `src/shell/router.ts` → `src/shell/router.test.ts`
- etc.

No separate `tests/` directory.

## .kiro/ commitment

The `.kiro/` folder is committed to Git at the repo root (never .gitignore'd). It contains:
- `steering/`: product, tech, structure, english-copy, ansi-style (this reference)
- `hooks/`: (optional) post-save hooks for validation
- `settings/`: (if used for MCP config)

This demonstrates Kiro-driven development in the final submission.
