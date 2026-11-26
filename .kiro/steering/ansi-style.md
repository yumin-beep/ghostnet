---
inclusion: always
---

# GhostNet ANSI Style Guide

## Grid and palette

- **Render area**: 80 columns × 25 rows (ANSI standard terminal).
- **Color palette**: 16-colour ANSI (0–15: black, red, green, yellow, blue, magenta, cyan, white, then bright variants).
- **Default theme**: blue background (`ESC[44m`), white text (`ESC[37m`).
- **SGR support**: bold (`1`), reverse video (`7`), colors (30–37 foreground, 40–47 background).

## Content rules

- **Every line of content must fit within 80 columns** (no horizontal scrolling).
- Seed posts, ANSI art screens, board headers, chat output — all validated to 80-column width.
- Use CP437 box-drawing characters for frames (e.g., `┌─┐│└┘` or simpler `+─+|+-+`).
- CRT effects (scanlines, phosphor glow, slight curvature) are pure CSS and optional (switchable off).

## Throttling and render

- Output throttles to selected baud rate (2400 / 9600 / 14400 / "unlimited").
- Cursor positioning via SGR codes is supported (e.g., `ESC[row;colH`).
- When audio is unavailable or muted, sequences complete with text only (no visual degradation).

## Accessibility

- **Plain mode**: renders same content as accessible HTML (no CRT effects, no throttling, screen-reader friendly).
- **prefers-reduced-motion**: disables flicker and throttling by default.
- Mobile: on-screen key bar for input (alternative to full keyboard).
