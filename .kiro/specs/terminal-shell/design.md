# Terminal-Shell Feature Design

## Overview

The Terminal-Shell feature is the core user interface layer for GhostNet, providing an 80×25 character terminal emulator with ANSI color support, modem simulation, command routing, and accessibility modes. This design ensures that:

1. **Authenticity**: Users experience a faithful 1990s BBS dial-up interface with period-appropriate terminology and visual styling.
2. **Robustness**: The command parser and ANSI renderer never crash, even on malformed or unexpected input.
3. **Accessibility**: Plain mode and reduced-motion preferences disable effects and throttling, allowing equal access.
4. **Performance**: DOM updates are optimized through run-length encoding of styled text, and character output is throttled by baud rate.
5. **Portability**: Desktop and mobile browsers are supported with responsive layout and on-screen controls.

This design bridges the gap between user input (keyboard, touch) and the Terminal_Grid rendering engine, with optional audio feedback and comprehensive test coverage via property-based testing.

---

## Architecture

### System-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        GhostNet Terminal-Shell                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐    ┌──────────────────┐                   │
│  │  Keyboard Input  │    │   Touch Input    │                   │
│  │  (Desktop)       │    │   (Mobile)       │                   │
│  └────────┬─────────┘    └────────┬─────────┘                   │
│           │                       │                              │
│           └───────────┬───────────┘                              │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │   Command_Router     │                               │
│           │   - Parse input      │                               │
│           │   - Validate commands│                               │
│           │   - Dispatch         │                               │
│           └───────────┬──────────┘                               │
│                       │                                          │
│      ┌────────────────┼────────────────┐                         │
│      │                │                │                         │
│  ┌───▼────┐   ┌──────▼──────┐  ┌──────▼─────┐                   │
│  │  Boards│   │  Chat/Door  │  │   Shell    │                   │
│  │Handler │   │  Handlers   │  │  Commands  │                   │
│  └────────┘   └─────────────┘  └────────────┘                   │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │ Terminal_Grid Render │                               │
│           │ - Buffer management  │                               │
│           │ - Cursor tracking    │                               │
│           │ - Run-length encoding│                               │
│           └───────────┬──────────┘                               │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │   SGR_Parser Layer   │                               │
│           │ - ANSI escape decode │                               │
│           │ - Color/style apply  │                               │
│           │ - Cursor positioning │                               │
│           └───────────┬──────────┘                               │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │  Baud_Rate Throttle  │                               │
│           │  - RequestAnimFrame  │                               │
│           │  - Char delay timing │                               │
│           └───────────┬──────────┘                               │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │   Plain_Mode Layer   │                               │
│           │  - CSS class toggle  │                               │
│           │  - Throttle disable  │                               │
│           └───────────┬──────────┘                               │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │   DOM Rendering      │                               │
│           │   <div> spans/runs   │                               │
│           └──────────────────────┘                               │
│                       │                                          │
│           ┌───────────▼──────────┐                               │
│           │ Audio_Synthesizer    │                               │
│           │ (parallel, optional) │                               │
│           │ - Web Audio API      │                               │
│           │ - Dial/busy/connect  │                               │
│           └──────────────────────┘                               │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow Diagram

```
User Input (keyboard/touch)
         │
         ▼
   Input Handler (desktop or mobile)
         │
         ▼
   Command_Router
   • Tokenize input string
   • Match against keywords/digits/special
   • Build command token: {type, keyword?, digit?, full}
         │
         ├─────────────────────────────────┐
         │                                 │
         ▼                                 ▼
   Dispatch Handler              Audio_Synthesizer
   (Boards/Chat/Door)            (modem handshake)
         │                                 │
         ├─────────────────────────────────┤
         │
         ▼
   Handler Response
   (ANSI string with escape codes)
         │
         ▼
   Terminal_Grid.write(text)
   • Enqueue text into buffer
   • Start throttle timer
         │
         ▼
   Baud_Rate Throttle (RAF loop)
   • Dequeue N characters based on baud rate
   • For each character, build styled spans
         │
         ▼
   SGR_Parser.parse(chars)
   • Decode ANSI escape sequences
   • Extract color, bold, reverse, cursor
   • Return: {char, style: {fg, bg, bold, reverse}}
         │
         ▼
   Run-Length Encoding
   • Group consecutive chars with same style
   • Create one <span> per run
         │
         ▼
   Plain_Mode Layer
   • If plainMode: disable CRT, skip throttle
   • Otherwise: apply CSS classes (scanlines, glow, etc.)
         │
         ▼
   DOM Update
   • Insert/update <span> elements
   • Set inline styles or CSS classes
         │
         ▼
   Browser Rendering
```

### Module Organization

```
src/
├── terminal/
│   ├── grid.ts                 # Terminal_Grid class
│   ├── grid.test.ts
│   ├── parser.ts               # SGR_Parser class
│   ├── parser.test.ts
│   ├── throttle.ts             # Baud_Rate throttle
│   ├── throttle.test.ts
│   └── types.ts                # Shared types
│
├── shell/
│   ├── router.ts               # Command_Router class
│   ├── router.test.ts
│   ├── handlers.ts             # Dispatch table
│   └── handlers.test.ts
│
├── audio/
│   ├── synthesizer.ts          # Audio_Synthesizer class
│   ├── synthesizer.test.ts
│   └── types.ts
│
├── content/
│   ├── screens.json            # ANSI screen definitions
│   ├── ansi-art/               # Bundled .ans or .txt files
│   └── seed-posts.json         # Initial board posts
│
├── ui/
│   ├── plain-mode.ts           # Plain_Mode layer
│   ├── plain-mode.test.ts
│   ├── mobile-keybar.ts        # Mobile input UI
│   ├── mobile-keybar.test.ts
│   └── styles.css              # CRT effects, mobile layout
│
├── index.ts                    # Entry point
└── types.ts                    # Global types
```

---

## Components and Interfaces

### 1. Terminal_Grid (src/terminal/grid.ts)

**Purpose**: Manages the 80×25 character buffer, cursor position, and rendering to DOM.

**Public Interface**:

```typescript
class Terminal_Grid {
  // Constructor
  constructor(domElement: HTMLElement, options?: GridOptions);

  // Write text to grid (may contain ANSI codes)
  write(text: string): void;

  // Clear grid or specific area
  clear(row?: number, col?: number, width?: number, height?: number): void;

  // Set cursor position
  setCursor(row: number, col: number): void;

  // Get cursor position
  getCursor(): {row: number; col: number};

  // Set baud rate
  setBaudRate(rate: 'unlimited' | '14400' | '9600' | '2400'): void;

  // Enable/disable CRT effects
  setCRTEffects(enabled: boolean): void;

  // Enable/disable plain mode
  setPlainMode(enabled: boolean): void;

  // Get internal buffer state (for testing)
  getBuffer(): CharCell[][];

  // Flush any pending output
  flush(): Promise<void>;
}

interface GridOptions {
  throttleEnabled?: boolean;
  crtEffects?: boolean;
  plainMode?: boolean;
  baudRate?: 'unlimited' | '14400' | '9600' | '2400';
}

interface CharCell {
  char: string;
  fg: number;        // ANSI color 0-15 or -1 (default)
  bg: number;        // ANSI color 0-15 or -1 (default)
  bold: boolean;
  reverse: boolean;
}
```

**Data Structure**:

```typescript
class Terminal_Grid {
  private buffer: CharCell[][] = Array(25).fill(null).map(() =>
    Array(80).fill({ char: ' ', fg: -1, bg: -1, bold: false, reverse: false })
  );

  private cursor = { row: 0, col: 0 };

  private outputQueue: string[] = [];      // Pending text to render
  private throttleActive: boolean = false;
  private baudRate: BaudRate = '14400';
  private plainMode: boolean = false;
  private crtEffects: boolean = true;

  private domElement: HTMLElement;
  private domCache: Map<string, HTMLElement> = new Map(); // Per-cell spans
}
```

**Key Algorithms**:

1. **write(text)**: Enqueue text, start throttle timer if not active
2. **render loop (via RAF)**: Dequeue characters at baud rate, build spans
3. **buildRun(chars[], startStyle)**: Group consecutive same-styled characters into one `<span>`

### 2. SGR_Parser (src/terminal/parser.ts)

**Purpose**: Parse ANSI Select Graphic Rendition (`ESC[...m`) and cursor positioning (`ESC[...H`) codes.

**Public Interface**:

```typescript
class SGR_Parser {
  // Parse a text stream with ANSI codes
  // Returns: array of {char, style} tuples
  parse(text: string): ParsedChar[];

  // Reset parser state to defaults
  reset(): void;

  // Get current SGR state
  getState(): SGR_State;
}

interface ParsedChar {
  char: string;
  style: SGR_State;
}

interface SGR_State {
  fg: number;              // 0-15, or -1 for default (white)
  bg: number;              // 0-15, or -1 for default (blue)
  bold: boolean;
  reverse: boolean;
  cursor?: { row: number; col: number };  // If cursor positioning applied
}
```

**State Machine**:

```
Input stream: "Hello \x1b[1;31mRed Bold\x1b[0m"

Transitions:
  - 'H' (normal): {char: 'H', style: {fg: 7, bg: 4, bold: false, reverse: false}}
  - 'e' (normal): {char: 'e', style: {fg: 7, bg: 4, bold: false, reverse: false}}
  - 'l' (normal): {char: 'l', style: {fg: 7, bg: 4, bold: false, reverse: false}}
  - 'l' (normal): {char: 'l', style: {fg: 7, bg: 4, bold: false, reverse: false}}
  - 'o' (normal): {char: 'o', style: {fg: 7, bg: 4, bold: false, reverse: false}}
  - ' ' (normal): {char: ' ', style: {fg: 7, bg: 4, bold: false, reverse: false}}
  - ESC[ (escape): Enter sequence mode
  - '1' (param): Code 1 → bold = true
  - ';' (sep): Next parameter
  - '31' (param): Code 31 → fg = 1 (red)
  - 'm' (end): Apply styles
  - 'R' (normal): {char: 'R', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - 'e' (normal): {char: 'e', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - 'd' (normal): {char: 'd', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - ' ' (normal): {char: ' ', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - 'B' (normal): {char: 'B', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - 'o' (normal): {char: 'o', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - 'l' (normal): {char: 'l', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - 'd' (normal): {char: 'd', style: {fg: 1, bg: 4, bold: true, reverse: false}}
  - ESC[ (escape): Enter sequence mode
  - '0' (param): Code 0 → reset all
  - 'm' (end): Apply reset
  - (rest of text uses default style)
```

**Supported SGR Codes**:

| Code | Meaning |
|------|---------|
| 0    | Reset all attributes |
| 1    | Bold |
| 7    | Reverse video |
| 30-37 | Foreground color (black, red, green, yellow, blue, magenta, cyan, white) |
| 40-47 | Background color (same palette) |
| 90-97 | Bright foreground colors |
| 100-107 | Bright background colors |

**Cursor Positioning**:

| Code | Meaning |
|------|---------|
| ESC[row;colH | Move cursor to (row, col) [1-indexed] |

**Error Handling**:

- Malformed escape sequences (e.g., `ESC[99m`) are skipped; parsing continues.
- Invalid color codes default to white/blue.
- Out-of-bounds cursor positions are clamped to grid bounds.
- **Never throws an exception** on any input.

### 3. Command_Router (src/shell/router.ts)

**Purpose**: Parse user input and dispatch to command handlers.

**Public Interface**:

```typescript
class Command_Router {
  // Constructor
  constructor(handlers: CommandHandlers);

  // Parse input line and dispatch
  // Returns: Promise<{type: string; output: string; error?: string}>
  async dispatch(input: string): Promise<CommandResult>;

  // Register or update a command handler
  registerHandler(type: string, handler: CommandHandler): void;
}

type CommandHandler = (token: CommandToken) => Promise<string>;

interface CommandToken {
  type: 'go' | 'digit' | 'nav' | 'special' | 'unknown';
  keyword?: string;      // For 'go' commands
  digit?: number;        // For menu selections
  code?: string;         // For nav/special: 'p', 't', 'h', 'x', 'bye'
  full: string;          // Original input
}

interface CommandResult {
  type: string;
  output: string;
  error?: string;
}
```

**Dispatch Table**:

```typescript
const dispatchTable: Record<string, CommandHandler> = {
  'go': handleGo,           // `go boards`, `go chat`, etc.
  'digit': handleDigit,     // `1`, `2`, ... `9`
  'nav_prev': handlePrev,   // `p` or `P`
  'nav_top': handleTop,     // `t` or `T`
  'help': handleHelp,       // `h` or `H`
  'logoff': handleLogoff,   // `x`, `bye`
  'unknown': handleUnknown, // Any unrecognized input
};
```

**Parsing Logic**:

```typescript
function tokenizeInput(input: string): CommandToken {
  const trimmed = input.trim().toUpperCase();

  if (!trimmed) {
    return { type: 'unknown', full: input };
  }

  if (trimmed.match(/^GO\s+(\w+)$/)) {
    const keyword = trimmed.match(/^GO\s+(\w+)$/)[1];
    return { type: 'go', keyword, full: input };
  }

  if (trimmed.match(/^[1-9]$/)) {
    return { type: 'digit', digit: parseInt(trimmed), full: input };
  }

  if (trimmed === 'P') {
    return { type: 'nav', code: 'p', full: input };
  }

  if (trimmed === 'T') {
    return { type: 'nav', code: 't', full: input };
  }

  if (trimmed === 'H') {
    return { type: 'nav', code: 'h', full: input };
  }

  if (trimmed === 'X' || trimmed === 'BYE') {
    return { type: 'special', code: 'logoff', full: input };
  }

  return { type: 'unknown', full: input };
}
```

**Error Handling**:

- Unknown commands return an error message: `"Unknown command. Try 'h' for help."`
- **Never crashes** on any input, including empty strings, special characters, Unicode, or very long strings.
- Dispatch errors are caught and returned as error responses.

### 4. Audio_Synthesizer (src/audio/synthesizer.ts)

**Purpose**: Generate modem handshake sounds using Web Audio API.

**Public Interface**:

```typescript
class Audio_Synthesizer {
  // Constructor
  constructor(audioContext?: AudioContext);

  // Play modem handshake sequence
  async playHandshake(): Promise<void>;

  // Cancel ongoing playback
  stop(): void;

  // Check if audio is available/enabled
  isAvailable(): boolean;

  // Get current playback state
  getState(): 'idle' | 'playing' | 'stopped';
}
```

**Handshake Sequence**:

```
1. Dial tone (440 Hz, 2 seconds)
   - Represents: ATDT 555-0131
   - Terminal_Grid displays: "ATDT 555-0131"

2. Busy signal (480 Hz + 620 Hz, 1 second)
   - Represents: Dialing attempt
   - Terminal_Grid displays: "No carrier" (simulating connection delay)

3. Connect tones (various frequencies, 0.5 seconds each)
   - Represents: Handshake negotiation
   - Terminal_Grid displays: "CONNECT 14400"

4. End tone (silence, 0.5 seconds)
   - Terminal_Grid ready for input
   - Display: Main menu
```

**Fallback Behavior**:

- If `AudioContext` is unavailable or autoplay is blocked, play handshake is skipped (text-only).
- Terminal_Grid displays all messages regardless of audio state.
- No visual degradation; content renders identically.

### 5. Baud_Rate Throttle (src/terminal/throttle.ts)

**Purpose**: Throttle character output to simulate modem speeds.

**Public Interface**:

```typescript
class Throttle {
  // Constructor
  constructor(grid: Terminal_Grid);

  // Set baud rate
  setBaudRate(rate: 'unlimited' | '14400' | '9600' | '2400'): void;

  // Enqueue text for throttled output
  enqueue(text: string): void;

  // Start rendering loop (uses RAF)
  start(): void;

  // Stop rendering loop
  stop(): void;

  // Get current rate
  getRate(): 'unlimited' | '14400' | '9600' | '2400';
}
```

**Timing Calculations**:

```
Baud Rate Conversion:
- 1 baud = 1 symbol/second
- Assume 10 bits per character (8 data + 1 start + 1 stop)
- Characters per second (CPS) = baud_rate / 10

Delay per character (ms) = 1000 / CPS

Examples:
- 2400 baud   → 240 CPS   → ~4.17 ms per char
- 9600 baud   → 960 CPS   → ~1.04 ms per char
- 14400 baud  → 1440 CPS  → ~0.69 ms per char
- unlimited   → 0 ms per char (render all immediately)
```

**Implementation**:

```typescript
class Throttle {
  private queue: string = '';
  private lastRenderTime: number = 0;
  private rafHandle: number | null = null;
  private baudRate: BaudRate = '14400';

  private renderLoop = () => {
    const now = performance.now();
    const delay = this.getDelayPerChar();

    while (this.queue.length > 0 && (now - this.lastRenderTime) >= delay) {
      const char = this.queue.shift();
      this.grid.renderChar(char);
      this.lastRenderTime = now;
    }

    if (this.queue.length > 0) {
      this.rafHandle = requestAnimationFrame(this.renderLoop);
    }
  };

  private getDelayPerChar(): number {
    switch (this.baudRate) {
      case '2400': return 4.17;
      case '9600': return 1.04;
      case '14400': return 0.69;
      case 'unlimited': return 0;
    }
  }
}
```

### 6. Plain_Mode Layer (src/ui/plain-mode.ts)

**Purpose**: Toggle between CRT (visual effects) and plain (accessible) rendering modes.

**Public Interface**:

```typescript
class Plain_Mode {
  // Constructor
  constructor(grid: Terminal_Grid, domElement: HTMLElement);

  // Enable plain mode
  enable(): void;

  // Disable plain mode
  disable(): void;

  // Check if plain mode is active
  isEnabled(): boolean;

  // Auto-detect browser preferences
  detectPreferences(): void;
}
```

**Behavior**:

| Setting | CRT Mode | Plain Mode |
|---------|----------|-----------|
| CSS effects | Scanlines, glow, curvature | None |
| Throttling | Enabled (baud rate) | Disabled (immediate) |
| Semantic HTML | No (generic `<div>`) | Yes (`<pre>`, `<code>`) |
| Screen reader | Invisible | Fully accessible |
| prefers-reduced-motion | Throttling enabled | Throttling disabled |

**Implementation**:

```typescript
class Plain_Mode {
  enable() {
    this.grid.setPlainMode(true);
    this.grid.setBaudRate('unlimited');  // Disable throttling
    this.domElement.classList.add('plain-mode');
    this.domElement.classList.remove('crt-mode');
  }

  disable() {
    this.grid.setPlainMode(false);
    this.grid.setBaudRate(this.savedBaudRate);
    this.domElement.classList.remove('plain-mode');
    this.domElement.classList.add('crt-mode');
  }

  detectPreferences() {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      this.enable();
    }
  }
}
```

### 7. Mobile Key Bar (src/ui/mobile-keybar.ts)

**Purpose**: Provide on-screen buttons and input for mobile devices.

**Public Interface**:

```typescript
class MobileKeyBar {
  // Constructor
  constructor(domElement: HTMLElement, router: Command_Router);

  // Show key bar on mobile
  show(): void;

  // Hide key bar
  hide(): void;

  // Detect mobile device and show if applicable
  detectDevice(): void;
}
```

**Mobile Layout** (viewport < 640px):

```
┌────────────────────────────────────────────────────┐
│                   Terminal (80×25)                 │
│                                                    │
├────────────────────────────────────────────────────┤
│ [go] [P] [T] [H] [bye]  │ [text input...        ] │
└────────────────────────────────────────────────────┘
```

---

## Data Models

### Internal Terminal State

```typescript
interface TerminalState {
  buffer: CharCell[][];          // 80×25 grid
  cursor: { row: number; col: number };
  currentStyle: SGR_State;       // Current foreground/background/bold/reverse
  outputQueue: string[];         // Pending text to render
  baudRate: 'unlimited' | '14400' | '9600' | '2400';
  plainMode: boolean;
  crtEffects: boolean;
  throttleActive: boolean;
  lastRenderTime: number;
}
```

### Parsed Character

```typescript
interface ParsedChar {
  char: string;              // Single character (or empty if cursor move)
  style: {
    fg: number;              // ANSI foreground 0-15 or -1 (default white)
    bg: number;              // ANSI background 0-15 or -1 (default blue)
    bold: boolean;
    reverse: boolean;
    cursor?: { row: number; col: number };  // If cursor positioning
  };
}
```

### Styled Text Run

```typescript
interface TextRun {
  text: string;              // Consecutive characters with same style
  fg: number;
  bg: number;
  bold: boolean;
  reverse: boolean;
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: SGR Parse-Render Round-Trip

*For any* valid ANSI-formatted text string with color (30–37, 40–47), bold (1), and reverse-video (7) codes, calling `parse(render(x))` SHALL produce content visually identical to `x`.

**Validates: Requirements 3.4, 9.1**

**Rationale**: This is the cornerstone property for ANSI handling. It ensures that parsing and rendering are inverse operations (up to visual equivalence), so content displays faithfully regardless of internal representation changes.

### Property 2: SGR Parser Accepts All Valid Codes

*For any* valid SGR code (0, 1, 7, 30–37, 40–47, 90–97, 100–107), the parser SHALL extract the numeric parameters and apply the corresponding style (color, bold, reverse).

**Validates: Requirements 2.4, 3.2**

**Rationale**: This ensures that the parser correctly interprets every ANSI code the Terminal_Grid expects, covering all 16 colors and all text attributes.

### Property 3: SGR Parser Never Throws

*For any* input string (including empty, malformed, or unexpected sequences), the SGR_Parser SHALL not throw an unhandled exception and SHALL skip malformed sequences gracefully.

**Validates: Requirements 3.3, 3.6, 9.2**

**Rationale**: Robustness is non-negotiable. Even pathological input (Unicode, null bytes, very long sequences) must be handled without crashes.

### Property 4: Cursor Positioning Preserves Prior Content

*For any* cursor positioning command (`ESC[row;colH`), applying it SHALL update the cursor position without modifying any previously rendered content in the buffer.

**Validates: Requirements 2.5, 3.5**

**Rationale**: Cursor movement is a pure navigation operation; it must not have side effects on the grid content.

### Property 5: Command Router Handles All Inputs Safely

*For any* input string passed to the Command_Router (including empty, null, special characters, Unicode, very long strings), the router SHALL never throw an unhandled exception and SHALL return an error response or dispatch gracefully.

**Validates: Requirements 5.8, 5.10, 11.1, 11.2**

**Rationale**: The command parser is the first line of user interaction. It must be bulletproof against any input.

### Property 6: Valid Commands Dispatch Correctly

*For any* valid command token (keywords after `go`, digits 1–9, special codes `p`, `t`, `h`, `x`, `bye`), the Command_Router SHALL correctly identify the command type and dispatch to the appropriate handler.

**Validates: Requirements 5.2, 5.3, 5.4, 5.5, 5.6, 5.7**

**Rationale**: The dispatch logic is the core of command interpretation. It must correctly classify all valid commands.

### Property 7: Case-Insensitive Command Matching

*For any* command string, uppercase and lowercase variants SHALL be treated identically (e.g., `P` and `p` both navigate to the previous screen).

**Validates: Requirements 5.9**

**Rationale**: User experience: commands should work regardless of Caps Lock state.

### Property 8: Terminal Grid Rejects Oversized Content

*For any* text line wider than 80 characters, the Terminal_Grid SHALL reject it and log a validation error (or truncate it to 80 chars with a warning).

**Validates: Requirements 2.1, 10.1, 10.3**

**Rationale**: The 80-column constraint is non-negotiable. Content must fit without horizontal scrolling.

### Property 9: All UI Text Is ASCII-Only

*For any* UI string (menu labels, error messages, prompts), it SHALL contain only ASCII characters (0–127) plus optional CP437 box-drawing characters (128–255).

**Validates: Requirements 6.1, 6.4**

**Rationale**: Authenticity and accessibility; no Hangul or non-ASCII text in the UI layer.

### Property 10: Mobile Button Dispatch Works Correctly

*For any* on-screen key bar button (go, p, t, h, bye), tapping it SHALL dispatch the corresponding command to the Command_Router without crashing.

**Validates: Requirements 8.3, 8.4**

**Rationale**: Mobile users must have an equivalent experience to keyboard users.

### Property 11: Plain Mode Disables Throttling and Effects

*When* plain mode is enabled, baud-rate throttling SHALL be disabled (all output renders immediately) and CSS CRT effects (scanlines, glow, curvature) SHALL not be applied.

**Validates: Requirements 7.2, 7.3**

**Rationale**: Accessibility mode must not introduce delays or visual distractions.

### Property 12: Baud Rate Timing Accuracy

*For any* selected baud rate, the Terminal_Grid SHALL output characters at a rate consistent with the specified timing (±10% tolerance). Specifically:
- 2400 baud: ~4 ms per character
- 9600 baud: ~1 ms per character
- 14400 baud: ~0.7 ms per character
- Unlimited: 0 ms per character (immediate)

**Validates: Requirements 4.2, 4.3, 4.4, 4.5**

**Rationale**: Throttling is the core of the dial-up experience. Timing must be predictable.

### Property 13: Baud Rate Change Applies to Future Output

*When* the user changes the baud rate while text is rendering, the Terminal_Grid SHALL apply the new rate to subsequent characters (not retroactively).

**Validates: Requirements 4.6**

**Rationale**: Rate changes should be effective immediately without re-rendering prior output.

### Property 14: Audio Fallback Is Transparent

*When* audio synthesis is unavailable (blocked by browser, no AudioContext), the Terminal_Grid SHALL complete the handshake sequence with text output only, with no visual degradation or missing content.

**Validates: Requirements 1.4, 13.1**

**Rationale**: Audio is optional; the user experience must be complete without it.

### Property 15: Modem Handshake Display Sequence

*When* the user clicks CONNECT and audio synthesis plays, the Terminal_Grid SHALL display the connection sequence line-by-line:
1. "ATDT 555-0131"
2. "CONNECT 14400"
3. Main menu

**Validates: Requirements 1.1, 1.3**

**Rationale**: The handshake is core to the GhostNet experience. It must be authentic and consistent.

---

## Error Handling

### Parser Error Handling

| Error | Behavior |
|-------|----------|
| Malformed SGR code (e.g., `ESC[99m`) | Skip sequence, continue parsing |
| Invalid color code | Default to white (37) or blue (44) |
| Out-of-bounds cursor position | Clamp to grid bounds |
| Null byte or non-UTF-8 input | Skip or replace with '?' |
| Very long escape sequence | Truncate after 100 characters |

### Command Router Error Handling

| Error | Behavior |
|-------|----------|
| Empty input | Return "Command?" prompt (no error) |
| Unknown command | Return "Unknown command. Try 'h' for help." |
| Dispatch handler throws | Catch error, log internally, return error message |
| Special character or Unicode | Treat as unknown command |
| Very long input (>1000 chars) | Truncate or reject with error message |

### Terminal Grid Error Handling

| Error | Behavior |
|-------|----------|
| Write to out-of-bounds coordinate | Clamp to nearest valid position |
| Line exceeds 80 columns | Truncate to 80 chars, log warning |
| Throttle timer misfires | Continue rendering, no crash |
| DOM element not found | No-op render; return error |

---

## Testing Strategy

### Unit Testing

**Test Files** (co-located with source):
- `src/terminal/parser.test.ts` — SGR_Parser unit tests
- `src/terminal/grid.test.ts` — Terminal_Grid unit tests
- `src/terminal/throttle.test.ts` — Baud_Rate throttle tests
- `src/shell/router.test.ts` — Command_Router unit tests
- `src/audio/synthesizer.test.ts` — Audio_Synthesizer unit tests
- `src/ui/plain-mode.test.ts` — Plain_Mode tests
- `src/ui/mobile-keybar.test.ts` — Mobile UI tests

**Unit Test Coverage**:
- Parser: Valid codes, malformed codes, edge cases (empty, null bytes)
- Router: Valid commands, unknown commands, case insensitivity
- Grid: Buffer management, cursor positioning, run-length encoding
- Throttle: Timing accuracy per baud rate
- Audio: Web Audio API calls, fallback behavior
- Plain Mode: Mode toggle, CSS class application
- Mobile: Button dispatch, responsive layout

### Property-Based Testing

**Using fast-check** with 100+ iterations per property:

#### Property Test 1: SGR Round-Trip (parser.test.ts)

```typescript
// Feature: terminal-shell, Property 1: SGR Parse-Render Round-Trip
property('parse(render(x)) produces visually identical output', () => {
  return fc.property(
    fc.array(
      fc.tuple(
        fc.string({ minLength: 1, maxLength: 10 }),
        fc.oneof(
          fc.constant(''), // No style
          fc.tuple(fc.integer({ min: 30, max: 37 }), fc.constant(null)), // Foreground
          fc.tuple(fc.integer({ min: 40, max: 47 }), fc.constant(null)), // Background
          fc.tuple(fc.constant(1), fc.constant(null)), // Bold
          fc.tuple(fc.constant(7), fc.constant(null))  // Reverse
        )
      )
    ),
    (chars) => {
      const rendered = render(chars);
      const parsed = parse(rendered);
      expect(visibleEq(parsed, chars)).toBe(true);
    }
  );
});
```

#### Property Test 2: Parser Robustness (parser.test.ts)

```typescript
// Feature: terminal-shell, Property 3: SGR Parser Never Throws
property('SGR_Parser never throws on any input', () => {
  return fc.property(
    fc.string({ minLength: 0, maxLength: 10000 }),
    (input) => {
      expect(() => parser.parse(input)).not.toThrow();
    }
  );
});
```

#### Property Test 3: Command Router Robustness (router.test.ts)

```typescript
// Feature: terminal-shell, Property 5: Command Router Handles All Inputs Safely
property('Command_Router never throws and always returns a result', () => {
  return fc.property(
    fc.string({ minLength: 0, maxLength: 10000 }),
    async (input) => {
      const result = await router.dispatch(input);
      expect(result).toBeDefined();
      expect(result.type).toBeDefined();
      // No unhandled exception
    }
  );
});
```

#### Property Test 4: Content Bounds Validation (grid.test.ts)

```typescript
// Feature: terminal-shell, Property 8: Terminal Grid Rejects Oversized Content
property('lines wider than 80 columns are rejected or truncated', () => {
  return fc.property(
    fc.string({ minLength: 81, maxLength: 500 }),
    (line) => {
      grid.write(line);
      const buffer = grid.getBuffer();
      buffer.forEach((row) => {
        expect(row.length).toBeLessThanOrEqual(80);
      });
    }
  );
});
```

#### Property Test 5: ASCII-Only UI (router.test.ts)

```typescript
// Feature: terminal-shell, Property 9: All UI Text Is ASCII-Only
property('error messages contain only ASCII characters', () => {
  return fc.property(
    fc.string({ minLength: 0, maxLength: 1000 }),
    async (input) => {
      const result = await router.dispatch(input);
      expect(isASCII(result.output)).toBe(true);
    }
  );
});
```

#### Property Test 6: Baud Rate Timing (throttle.test.ts)

```typescript
// Feature: terminal-shell, Property 12: Baud Rate Timing Accuracy
property('character output rate matches baud rate setting (±10%)', () => {
  return fc.property(
    fc.oneof(
      fc.constant('2400'),
      fc.constant('9600'),
      fc.constant('14400')
    ),
    fc.string({ minLength: 10, maxLength: 100 }),
    (baudRate, text) => {
      throttle.setBaudRate(baudRate);
      const timings: number[] = [];
      throttle.enqueue(text);
      
      // Measure render times; verify they match expected baud rate
      const expectedDelay = getExpectedDelay(baudRate);
      timings.forEach((delay) => {
        const tolerance = expectedDelay * 0.1; // ±10%
        expect(Math.abs(delay - expectedDelay)).toBeLessThan(tolerance);
      });
    }
  );
});
```

### Integration Testing

- End-to-end modem handshake (audio + text display)
- Command dispatch from keyboard input → handler → grid output
- Mobile key bar button tap → command dispatch
- Plain mode toggle → CSS/throttling behavior change
- Cross-browser rendering on desktop and mobile

### Screen Bounds Validation (Content Validation)

```typescript
// Validate all bundled ANSI screens fit in 80×25
import screens from '../content/screens.json';

describe('ANSI Screen Bounds', () => {
  screens.forEach((screen) => {
    it(`${screen.name} fits within 80×25`, () => {
      const lines = screen.content.split('\n');
      expect(lines.length).toBeLessThanOrEqual(25);
      lines.forEach((line) => {
        // Account for ANSI codes; visible width must be ≤80
        const visibleWidth = stripAnsi(line).length;
        expect(visibleWidth).toBeLessThanOrEqual(80);
      });
    });
  });
});
```

---

## Integration Points

### 1. Terminal_Grid ↔ Command_Router

```
User Input (keyboard/mobile)
    ↓
Command_Router.dispatch(input)
    ↓
Handler processes command → returns ANSI string
    ↓
Terminal_Grid.write(output)
    ↓
Terminal_Grid renders with throttle + SGR parsing
```

### 2. Terminal_Grid ↔ Audio_Synthesizer

```
CONNECT click
    ↓
Audio_Synthesizer.playHandshake()
    ↓ (parallel)
Terminal_Grid.write("ATDT 555-0131\nCONNECT 14400\n...")
    ↓
Both complete; main menu displays
```

### 3. Plain_Mode ↔ Terminal_Grid

```
User toggles plain mode
    ↓
Plain_Mode.enable() / disable()
    ↓
Disables/enables throttle
    ↓
Applies/removes CSS classes
    ↓
Grid re-renders with new settings
```

### 4. Mobile_KeyBar ↔ Command_Router

```
User taps [go] button
    ↓
Mobile_KeyBar captures tap → router.dispatch("go")
    ↓
Handler processes → returns output
    ↓
Terminal_Grid renders response
```

---

## Performance Considerations

### DOM Optimization

- **Run-Length Encoding**: Group consecutive characters with identical style into a single `<span>` to minimize DOM nodes.
- **Lazy Updates**: Only update changed cells in the grid; use a dirty flag per cell.
- **Span Reuse**: Cache and reuse `<span>` elements to avoid repeated allocations.

### Rendering Performance

- **RequestAnimationFrame**: Throttle loop runs on RAF (60 FPS) to match browser refresh rate.
- **Batch Updates**: Collect multiple characters per RAF tick before updating DOM.
- **CSS Hardware Acceleration**: CRT effects (scanlines, glow) use CSS transforms and filters, not JavaScript animations.

### Memory Usage

- **Buffer Size**: 80 × 25 = 2000 cells, each ~12 bytes (char + styles) ≈ 24 KB per grid. Acceptable.
- **Output Queue**: Unbounded string queue; limit to 10,000 characters to prevent memory exhaustion.
- **DOM Cache**: Limit span cache to 1000 entries; LRU eviction if exceeded.

---

## Deployment Considerations

### Browser Compatibility

| Browser | Desktop | Mobile | Notes |
|---------|---------|--------|-------|
| Chrome | ✓ | ✓ | Full support |
| Firefox | ✓ | ✓ | Full support |
| Safari | ✓ | ✓ | Full support (iOS 14+) |
| Edge | ✓ | — | Full support |

### Web Audio API Availability

- Supported in all modern browsers (Chrome 14+, Firefox 25+, Safari 6+).
- Fallback: If unavailable, text-only handshake (no audio, no visual degradation).

### Mobile Responsiveness

- Viewport < 640px: Show mobile key bar
- Viewport ≥ 640px: Hide mobile key bar, use keyboard

### No External Dependencies

- No audio files (Web Audio API only)
- No paid APIs (rule-based chat/game)
- No CDN dependencies (bundled with Vite)

---

## Future Extensibility

### Adding New Commands

1. Create handler: `src/shell/handlers/new-command.ts`
2. Register in `Command_Router`: `router.registerHandler('new-cmd', newHandler)`
3. Add dispatch logic to `tokenizeInput()` if needed

### Adding New ANSI Codes

1. Extend `SGR_Parser` to recognize additional codes (e.g., blink, underline)
2. Add style flags to `SGR_State` interface
3. Update run-length encoding to handle new styles
4. Add CSS or DOM updates for rendering

### Adding Screen Transition Effects

- Extend `Terminal_Grid` with fade/scroll transitions
- Use CSS animations or RAF-based frame interpolation
- Respect `prefers-reduced-motion` media query

---

## Notes

- This design prioritizes robustness (no crashes on any input) and authenticity (1990s BBS feel).
- Property-based testing is essential for parser and router robustness.
- CRT effects are purely CSS; they do not interfere with accessibility.
- Plain mode is the accessibility path; it is as capable as CRT mode, just without effects.
- All timing is approximate (±10% tolerance) to account for browser and system variance.
- The 80×25 grid is the core constraint; content that exceeds these bounds must be validated at build time.

