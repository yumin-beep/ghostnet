# Terminal-Shell Feature Requirements

## Introduction

The Terminal-Shell feature provides the core user interface for GhostNet: a faithful 1990s-style 80×25 character terminal emulator with ANSI color and formatting support, modem handshake simulation, command routing, and accessibility modes. This feature enables users to experience an authentic dial-up BBS interaction while maintaining modern accessibility standards and graceful degradation when features are unavailable.

## Glossary

- **Terminal_Grid**: An 80-column × 25-row character buffer that renders to the DOM with ANSI styling.
- **ANSI_SGR**: ANSI Select Graphic Rendition escape codes (`ESC[...m`) for colors (30–37, 40–47), bold (1), reverse video (7), and cursor positioning.
- **Baud_Rate**: Simulated data transmission speed (2400 / 9600 / 14400 / unlimited) used to throttle character output.
- **CRT_Effects**: Pure CSS visual enhancements: scanlines, phosphor glow, screen curvature (optional, disableable).
- **Command_Router**: Parser that accepts shell commands (`go`, menu numbers, `p`, `t`, `x`, `bye`, `h`) and dispatches to handlers.
- **Plain_Mode**: Rendered HTML without CRT effects or throttling, optimized for screen readers and reduced-motion preferences.
- **Modem_Handshake**: Web Audio API-synthesized dial tone, busy signal, and connection tones; falls back to text-only if audio unavailable.
- **SGR_Parser**: ANSI escape sequence decoder that extracts color, style, and cursor commands from text streams.

## Requirements

### Requirement 1: Modem Handshake Audio Synthesis

**User Story:** As a visitor, I want to hear a synthesized modem handshake sound when I dial in, so that I experience the authentic 1990s dial-up ritual.

#### Acceptance Criteria

1. WHEN the user clicks CONNECT, THE Audio_Synthesizer SHALL generate a modem handshake sequence using the Web Audio API.
2. THE Audio_Synthesizer SHALL synthesize dial tone, busy signal, and CONNECT tones at runtime (never load external or recorded audio).
3. THE Terminal_Grid SHALL display the connection log line by line (`ATDT 555-0131`, `CONNECT 14400`, etc.) using a fictional phone number.
4. WHEN audio is muted or browser autoplay is blocked, THE Audio_Synthesizer SHALL complete the sequence with text output only (no visual degradation).
5. WHERE the user has completed a dial sequence before in the current session, THE Terminal_Grid SHALL allow the user to skip the sequence with any keypress.
6. WHEN the handshake sequence completes successfully, THE Terminal_Grid SHALL display the main menu and accept shell commands.

### Requirement 2: Terminal Grid Rendering

**User Story:** As a user, I want to see a crisp 80×25 character terminal with proper colors and formatting, so that the interface feels authentic to 1990s BBS systems.

#### Acceptance Criteria

1. THE Terminal_Grid SHALL render exactly 80 columns × 25 rows of text characters.
2. THE Terminal_Grid SHALL use the 16-color ANSI palette (colors 0–15: black, red, green, yellow, blue, magenta, cyan, white, then bright variants).
3. THE Terminal_Grid SHALL apply a blue-background (ANSI 44) with white text (ANSI 37) as the default theme.
4. WHEN SGR escape codes are written to the Terminal_Grid, THE SGR_Parser SHALL parse and apply color (30–37 foreground, 40–47 background), bold (1), and reverse video (7).
5. WHEN cursor positioning codes are issued to the Terminal_Grid, THE SGR_Parser SHALL interpret `ESC[row;colH` and move the cursor accordingly.
6. THE Terminal_Grid SHALL render every character with consistent monospace font metrics (one DOM element per run of same-style consecutive characters for performance).
7. WHERE CRT effects are enabled, THE Terminal_Grid SHALL apply CSS-based scanlines, phosphor glow, and optional screen curvature without affecting text content.
8. WHERE CRT effects are disabled, THE Terminal_Grid SHALL render clean, flicker-free text suitable for accessibility.

### Requirement 3: ANSI SGR Parser and Round-Trip Preservation

**User Story:** As a developer, I want to parse ANSI escape sequences accurately and render them back to the terminal, so that formatted content displays correctly and reliably.

#### Acceptance Criteria

1. THE SGR_Parser SHALL accept a text stream containing ANSI escape codes.
2. WHEN a valid SGR code is encountered, THE SGR_Parser SHALL extract the numeric parameters and apply the corresponding style (color, bold, reverse, cursor position).
3. WHEN an invalid or incomplete SGR code is encountered, THE SGR_Parser SHALL skip the malformed sequence and continue parsing subsequent text.
4. FOR ALL valid ANSI-formatted text, rendering then parsing then rendering again SHALL produce visually identical output (round-trip property).
5. WHEN cursor positioning is applied, THE SGR_Parser SHALL update the cursor position without affecting previously rendered content.
6. THE SGR_Parser SHALL never throw an exception on any input (including malformed or unexpected sequences).

### Requirement 4: Output Throttling by Baud Rate

**User Story:** As a player, I want to throttle output to simulate different modem speeds, so that I can experience the dial-up feel at different speeds (2400, 9600, 14400, unlimited).

#### Acceptance Criteria

1. THE Terminal_Grid SHALL accept a Baud_Rate selection from: 2400, 9600, 14400, or unlimited.
2. WHEN Baud_Rate is set to 2400, THE Terminal_Grid SHALL output approximately one character every 3.3ms (simulating ~300 characters per second).
3. WHEN Baud_Rate is set to 9600, THE Terminal_Grid SHALL output approximately one character every 0.83ms (simulating ~1200 characters per second).
4. WHEN Baud_Rate is set to 14400, THE Terminal_Grid SHALL output approximately one character every 0.55ms (simulating ~1800 characters per second).
5. WHEN Baud_Rate is set to unlimited, THE Terminal_Grid SHALL render all buffered output immediately without delay.
6. WHEN the user changes Baud_Rate while text is rendering, THE Terminal_Grid SHALL apply the new rate to subsequent output.

### Requirement 5: Command Router

**User Story:** As a user, I want to type shell commands and have the system respond correctly, so that I can navigate the network and interact with its features.

#### Acceptance Criteria

1. THE Command_Router SHALL accept text input terminated by Enter.
2. WHEN the user enters `go <keyword>`, THE Command_Router SHALL parse the keyword and dispatch to the appropriate board or feature handler.
3. WHEN the user enters a single digit 1–9, THE Command_Router SHALL treat it as a menu selection and dispatch to the corresponding menu option.
4. WHEN the user enters `p` (or `P`), THE Command_Router SHALL navigate to the previous screen or post.
5. WHEN the user enters `t` (or `T`), THE Command_Router SHALL navigate to the top (main menu or first post).
6. WHEN the user enters `x` or `bye`, THE Command_Router SHALL log off and display the sign-off message.
7. WHEN the user enters `h` (or `H`), THE Command_Router SHALL display the help menu.
8. WHEN the user enters an unknown command, THE Command_Router SHALL display a period-style error message with a helpful hint (e.g., "Unknown command. Try 'h' for help.") and never crash.
9. THE Command_Router SHALL accept commands in uppercase and lowercase interchangeably.
10. WHEN any error occurs in command dispatch, THE Command_Router SHALL log the error internally and return an error response without terminating the session.

### Requirement 6: English-Only UI Text

**User Story:** As an international user, I want all UI text to be in English with period-appropriate BBS terminology, so that the interface is accessible and historically authentic.

#### Acceptance Criteria

1. EVERY menu label, error message, prompt, and system message in the Terminal_Grid SHALL be in English (ASCII characters only, plus CP437-style box-drawing characters).
2. WHERE Hangul text might appear, THE Terminal_Grid SHALL render English equivalents instead (e.g., place names are romanized or translated).
3. EVERY command error, success message, and navigation prompt SHALL use period-flavored BBS vocabulary (e.g., "Command?", "Unknown command.", "Logoff complete.").
4. THE Terminal_Grid SHALL never display non-ASCII characters in the UI layer (content posts may reference Korean place names or dates in English prose).

### Requirement 7: Plain Mode for Accessibility

**User Story:** As a user with an accessibility reader or reduced-motion preference, I want to access the same content and features without CRT effects or character throttling, so that I can use GhostNet without visual strain or distraction.

#### Acceptance Criteria

1. WHERE plain mode is enabled, THE Terminal_Grid SHALL render as accessible HTML (semantic `<div>`, `<pre>`, or similar elements) with clean text output.
2. WHEN plain mode is active, THE CRT effects (scanlines, glow, curvature) SHALL be disabled.
3. WHEN plain mode is active, THE baud-rate throttling SHALL be disabled and all output SHALL render immediately.
4. WHEN the browser's `prefers-reduced-motion` media query is detected, THE Terminal_Grid SHALL disable flicker and throttling by default.
5. WHEN plain mode is active, screen readers SHALL be able to access all text content and command descriptions without interference from CSS animations or timing delays.
6. WHEN the user exits plain mode, THE Terminal_Grid SHALL restore CRT effects and baud-rate throttling according to user settings.

### Requirement 8: Desktop and Mobile Support

**User Story:** As a mobile user, I want to interact with GhostNet on a phone or tablet without a physical keyboard, so that I can explore the network on any device.

#### Acceptance Criteria

1. THE Terminal_Grid SHALL render correctly on desktop browsers: Chrome, Firefox, and Safari (latest 2 versions).
2. THE Terminal_Grid SHALL render correctly on mobile browsers: iOS Safari and Android Chrome.
3. WHERE the user is on a mobile device, THE Terminal_Grid SHALL display an on-screen key bar with buttons for common commands (`go`, `p`, `t`, `h`, `bye`) and a text input field.
4. WHEN the user taps an on-screen key bar button, THE Command_Router SHALL dispatch the corresponding command.
5. WHEN the user enters text in the mobile input field and taps Enter, THE Command_Router SHALL process it as a command.
6. WHEN the viewport is narrower than 640px, THE Terminal_Grid SHALL adapt the layout to fit the mobile key bar without horizontal scrolling.

### Requirement 9: Property-Based Testing for ANSI Round-Trip

**User Story:** As a developer, I want automated property-based tests to verify that ANSI rendering and parsing are correct across all possible inputs, so that formatted content is reliable.

#### Acceptance Criteria

1. FOR ALL valid ANSI-formatted text strings with color, bold, and reverse-video codes, calling parse(render(x)) SHALL produce content visually identical to x (round-trip property).
2. WHEN a property test generates random SGR codes and text, THE SGR_Parser SHALL never throw an exception (graceful degradation).
3. WHEN the test suite runs parse/render cycles 1000+ times with random input, the success rate SHALL be 100%.

### Requirement 10: Property-Based Testing for Screen Bounds

**User Story:** As a developer, I want to verify that all ANSI art screens fit within the 80×25 terminal, so that no content is cut off or requires horizontal scrolling.

#### Acceptance Criteria

1. FOR EVERY bundled ANSI screen file in `content/`, each line SHALL fit within 80 columns (no line width exceeds 80 characters).
2. FOR EVERY bundled ANSI screen file in `content/`, the total number of lines SHALL not exceed 25 (no content exceeds 25 rows without pagination).
3. WHEN a property test generates random line lengths, the Terminal_Grid SHALL reject any line wider than 80 columns and log a validation error.

### Requirement 11: Property-Based Testing for Command Parser Safety

**User Story:** As a developer, I want to verify that the command parser never crashes on any input, so that the system is robust against user error or malformed input.

#### Acceptance Criteria

1. WHEN the Command_Router receives any string input (including empty, null, special characters, Unicode, very long strings), it SHALL never throw an unhandled exception.
2. FOR ANY input string passed to the Command_Router, the system SHALL return an error response or dispatch to an error handler gracefully.
3. WHEN a property test generates 1000+ random input strings of varying length and character composition, the success rate (no crash) SHALL be 100%.

### Requirement 12: Module Structure and Build Configuration

**User Story:** As a developer, I want to organize code into clean, testable modules with TypeScript strict mode and Vite bundling, so that I can build and deploy GhostNet efficiently.

#### Acceptance Criteria

1. THE codebase SHALL be organized into modules: `src/terminal/`, `src/shell/`, `src/boards/`, `src/chat/`, `src/door/`, `src/audio/`, `src/content/`.
2. THE build toolchain SHALL use Vite with TypeScript in strict mode (no `any` types without justification).
3. THE build output SHALL be a static HTML + JS + CSS bundle deployable to GitHub Pages (no server-side code).
4. THE package.json SHALL define build, test, and deploy scripts.
5. WHEN the build runs, THE TypeScript compiler SHALL emit no errors or unaddressed warnings.
6. WHEN tests run, Vitest SHALL execute all test files (`**/*.test.ts` co-located with source files) and report coverage.

### Requirement 13: No External Audio or Paid APIs

**User Story:** As a user, I want GhostNet to work without external dependencies or paid services, so that it stays free and self-contained.

#### Acceptance Criteria

1. THE Audio_Synthesizer SHALL generate all modem sounds using the Web Audio API (no external audio files).
2. THE Shell and Terminal_Grid SHALL not make calls to paid AI APIs (e.g., OpenAI, Anthropic).
3. THE Chat_Engine (defined in a separate spec) SHALL use rule-based pattern matching (ELIZA-style) without external API calls.
4. WHEN the application loads, it SHALL not require internet connectivity beyond the initial HTML/JS/CSS fetch (no runtime CDN dependencies).

### Requirement 14: Property-Based Testing for Door Game State Validity

**User Story:** As a developer, I want to verify that the door game state machine remains valid after any sequence of player choices, so that the game never enters an impossible or corrupted state.

#### Acceptance Criteria

1. FOR ALL valid choice sequences in the door game state machine, the resulting game state SHALL satisfy all defined game invariants (e.g., HP ≥ 0, inventory size ≤ max, turn count ≤ 10).
2. WHEN a property test generates random sequences of valid player choices (patrol, fix line, talk to ghost, fight), the game state SHALL remain valid after each choice.
3. WHEN the game reaches an ending state, the state machine SHALL not accept further choices (game is terminal).

---

## Notes for Implementation

- All acceptance criteria in Requirements 1–8 are testable through integration and unit tests.
- Requirements 9–11 and 14 are marked for property-based testing with fast-check and must be reflected in task generation.
- Requirement 12 is a scaffold requirement; the design document will specify module boundaries and exports.
- Requirement 13 reinforces non-negotiable constraints from the product rules; test coverage is implicit in module unit tests.
- CRT effects (Requirement 2, item 7) are optional CSS enhancements; they must not block core rendering or accessibility.
