# GhostNet

Dial in to a Korean-style online network that shut down in 2007, and find out who never logged off.

GhostNet is a Kiroween 2026 entry in the Resurrection category. It brings back the text-only dial-up "PC tongsin" networks of 1990s Korea as a playable web app: a modem handshake, a blue 80x25 terminal, message boards, a chat room with a ghost sysop, and a door game. GhostNet is a fictional network; no real service names, logos or phone numbers are used.

> Work in progress. A full README (how Kiro was used, specs, steering, hooks) will replace this file before submission.

## Run it

```bash
npm install
npm run dev     # open the printed localhost URL, press Enter or click [CONNECT]
npm test        # Vitest + fast-check property tests
npm run build   # static build in dist/
```

## How it was made

- Built with Kiro: steering files in `.kiro/steering/`, specs in `.kiro/specs/` (requirements, design, tasks), run with the Kiro CLI. Prompts and run logs are in `docs/kiro-evidence/`.
- A visual mock was made before coding and used as a reference for the look of the main menu.
- A few fixes were made by hand outside Kiro; those commits say "manual fix (not Kiro)".

## License

MIT
