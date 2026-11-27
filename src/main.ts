/**
 * GhostNet Main Application Entry Point
 *
 * Wires together:
 * - Terminal_Grid: 80×25 character buffer
 * - SGR_Parser: ANSI escape sequence parser
 * - Command_Router: Command tokenizer and dispatch
 * - Audio_Synthesizer + Modem_Handshake: Dial-in sequence
 * - DOM Renderer: Renders grid to terminal display
 * - Input Handler: Keyboard/touch input processing
 * - Settings: CRT toggle, baud rate selection, mute control
 */

import { Terminal_Grid } from './terminal/grid';
import { SGR_Parser, ParsedChar, SGR_State } from './terminal/parser';
import { Audio_Synthesizer, Modem_Handshake } from './audio/synthesizer';
import { getMainMenuANSI } from './content/main-menu';

interface CharCell {
  char: string;
  fg: number;
  bg: number;
  bold: boolean;
  reverse: boolean;
}

interface RenderedRun {
  text: string;
  fg: number;
  bg: number;
  bold: boolean;
  reverse: boolean;
}

class GhostNetApp {
  private grid: Terminal_Grid;
  private parser: SGR_Parser;
  private synthesizer: Audio_Synthesizer;
  private handshake: Modem_Handshake;

  private terminalElement: HTMLElement;
  private plainModeElement: HTMLElement;
  private currentBaudRate: 'unlimited' | '14400' | '9600' | '2400' = '14400';
  private isMuted: boolean = false;
  private isCRTEnabled: boolean = true;
  private isPlainMode: boolean = false;
  private isConnected: boolean = false;
  private commandLine: string = '';
  private handshakeSkipped: boolean = false;

  constructor() {
    this.grid = new Terminal_Grid();
    this.parser = new SGR_Parser();
    this.synthesizer = new Audio_Synthesizer();
    this.handshake = new Modem_Handshake(this.synthesizer);

    this.terminalElement = document.getElementById('terminal') || document.createElement('div');
    this.plainModeElement = document.getElementById('plain-mode') || document.createElement('div');

    this.setupUI();
    this.setupEventListeners();
    this.showConnectPrompt();
  }

  /**
   * Setup UI controls and settings
   */
  private setupUI(): void {
    // CRT toggle
    const crtToggle = document.getElementById('crt-toggle') as HTMLInputElement;
    if (crtToggle) {
      crtToggle.addEventListener('change', (e) => {
        this.isCRTEnabled = (e.target as HTMLInputElement).checked;
        this.updateCRTMode();
      });
    }

    // Mute toggle
    const muteToggle = document.getElementById('mute-toggle') as HTMLInputElement;
    if (muteToggle) {
      muteToggle.addEventListener('change', (e) => {
        this.isMuted = (e.target as HTMLInputElement).checked;
        this.synthesizer.setMuted(this.isMuted);
      });
    }

    // Baud rate selector
    const baudSelector = document.getElementById('baud-selector') as HTMLSelectElement;
    if (baudSelector) {
      baudSelector.addEventListener('change', (e) => {
        this.currentBaudRate = (e.target as HTMLSelectElement).value as any;
        this.render();
      });
    }

    // Mobile buttons
    const keyButtons = document.querySelectorAll('.key-btn');
    keyButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('data-command');
        if (cmd) {
          this.handleCommand(cmd);
        }
      });
    });

    // Mobile input
    const mobileInput = document.getElementById('mobile-input') as HTMLInputElement;
    if (mobileInput) {
      mobileInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const cmd = mobileInput.value.trim();
          mobileInput.value = '';
          if (cmd) {
            this.handleCommand(cmd);
          }
        }
      });
    }

    // Detect mobile and show key bar
    if (window.innerWidth < 640 || this.isTouchDevice()) {
      const keybar = document.getElementById('mobile-keybar');
      if (keybar) {
        keybar.style.display = 'flex';
      }
    }

    // Detect prefers-reduced-motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.isPlainMode = true;
      this.updateCRTMode();
    }
  }

  /**
   * Check if device is touch-capable
   */
  private isTouchDevice(): boolean {
    return (
      (typeof window !== 'undefined' && window.ontouchstart !== undefined) ||
      (typeof navigator !== 'undefined' && (navigator as any).maxTouchPoints > 0)
    );
  }

  /**
   * Update CRT mode display
   */
  private updateCRTMode(): void {
    const plainMode = this.isPlainMode || !this.isCRTEnabled;

    if (plainMode) {
      document.body.classList.add('plain-mode');
      this.terminalElement.style.display = 'none';
      this.plainModeElement.style.display = 'block';
    } else {
      document.body.classList.remove('plain-mode');
      this.terminalElement.style.display = 'block';
      this.plainModeElement.style.display = 'none';
    }

    this.render();
  }

  /**
   * Setup keyboard input handling
   */
  private setupEventListeners(): void {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.submitCommand();
      } else if (e.key.length === 1) {
        this.commandLine += e.key.toUpperCase();
        this.renderCommandLine();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        this.commandLine = this.commandLine.slice(0, -1);
        this.renderCommandLine();
      }
    });
  }

  /**
   * Show initial CONNECT prompt
   */
  private showConnectPrompt(): void {
    const connectScreen = `\x1b[44m\x1b[37m
\x1b[1m╭─ GhostNet Online Services ──────────────────────────────────────────────────────╮\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                      Ready to dial in? Press Enter or click CONNECT               \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                      (Dial-in audio will play unless muted)                       \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m╰──────────────────────────────────────────────────────────────────────────────────╯\x1b[0m\x1b[44m\x1b[37m

\x1b[1m[CONNECT]\x1b[0m\x1b[44m\x1b[37m`;

    this.displayScreen(connectScreen);

    // Listen for Enter key to dial
    const connectHandler = async (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.removeEventListener('keydown', connectHandler);
        this.commandLine = '';
        await this.startDialIn();
      }
    };

    document.addEventListener('keydown', connectHandler);
  }

  /**
   * Start dial-in handshake sequence
   */
  private async startDialIn(): Promise<void> {
    const lines = await this.handshake.start();
    let content = '';

    for (const line of lines) {
      content += line + '\n';
    }

    this.displayScreen(content);

    // After handshake, show main menu
    setTimeout(() => {
      this.isConnected = true;
      this.showMainMenu();
    }, 500);
  }

  /**
   * Show main menu
   */
  private showMainMenu(): void {
    const menu = getMainMenuANSI();
    this.displayScreen(menu);
  }

  /**
   * Display screen content (clears terminal and shows new content)
   */
  private displayScreen(content: string): void {
    this.grid.clear();

    const parsed = this.parser.parse(content);

    let row = 0;
    let col = 0;

    for (const pc of parsed) {
      if (pc.char === '\n') {
        row++;
        col = 0;
        if (row >= 25) break;
      } else {
        if (col < 80) {
          const cell: CharCell = {
            char: pc.char,
            fg: pc.style.fg,
            bg: pc.style.bg,
            bold: pc.style.bold,
            reverse: pc.style.reverse,
          };
          const buffer = this.grid.getBuffer();
          if (buffer[row]) {
            buffer[row][col] = cell;
          }
        }
        col++;
        if (col >= 80) {
          row++;
          col = 0;
          if (row >= 25) break;
        }
      }
    }

    this.render();
  }

  /**
   * Render command line at bottom of terminal
   */
  private renderCommandLine(): void {
    // Show command line in a separate element or at bottom
    const buffer = this.grid.getBuffer();
    if (buffer[24]) {
      // Clear last line and show command
      for (let col = 0; col < 80; col++) {
        buffer[24][col] = {
          char: ' ',
          fg: 7,
          bg: 4,
          bold: false,
          reverse: false,
        };
      }

      // Write command line
      const prompt = 'Command? ';
      for (let i = 0; i < prompt.length && i < 80; i++) {
        buffer[24][i] = {
          char: prompt[i],
          fg: 7,
          bg: 4,
          bold: false,
          reverse: false,
        };
      }

      let col = prompt.length;
      for (const ch of this.commandLine) {
        if (col < 80) {
          buffer[24][col] = {
            char: ch,
            fg: 7,
            bg: 4,
            bold: false,
            reverse: false,
          };
          col++;
        }
      }

      // Cursor
      if (col < 80) {
        buffer[24][col] = {
          char: '█',
          fg: 7,
          bg: 4,
          bold: false,
          reverse: false,
        };
      }
    }

    this.render();
  }

  /**
   * Submit command
   */
  private submitCommand(): void {
    const cmd = this.commandLine.trim().toLowerCase();
    this.commandLine = '';
    this.handleCommand(cmd);
  }

  /**
   * Handle command
   */
  private handleCommand(cmd: string): void {
    if (!this.isConnected && cmd !== 'connect') {
      return;
    }

    const response = this.routeCommand(cmd);
    this.displayScreen(response);
  }

  /**
   * Route command to handler
   */
  private routeCommand(cmd: string): string {
    if (cmd === 'h' || cmd === 'help') {
      return this.handleHelp();
    } else if (cmd === 'x' || cmd === 'bye' || cmd === 'logoff') {
      return this.handleLogoff();
    } else if (cmd === 't' || cmd === 'top') {
      return getMainMenuANSI();
    } else if (cmd === '1' || cmd === '2' || cmd === '3' || cmd === '4' || cmd === '5') {
      return this.handleMenuSelection(parseInt(cmd, 10));
    } else if (cmd.startsWith('go ')) {
      const board = cmd.slice(3).trim();
      return this.handleGo(board);
    } else {
      return `\x1b[44m\x1b[37mUnknown command. Try 'h' for help.\n\nCommand? `;
    }
  }

  /**
   * Handle menu selection
   */
  private handleMenuSelection(option: number): string {
    switch (option) {
      case 1:
        return `\x1b[44m\x1b[37m\x1b[1m[Free Board]\x1b[0m\x1b[44m\x1b[37m\n\nNo posts yet. The last post grows each night you visit.\n\nCommand? `;
      case 2:
        return `\x1b[44m\x1b[37m\x1b[1m[Write Post]\x1b[0m\x1b[44m\x1b[37m\n\nFeature not yet implemented.\n\nCommand? `;
      case 3:
        return `\x1b[44m\x1b[37m\x1b[1m[Chat with Sysop]\x1b[0m\x1b[44m\x1b[37m\n\nSysop is idle. Leave a message?\n\nCommand? `;
      case 4:
        return `\x1b[44m\x1b[37m\x1b[1m[The Last Night Shift]\x1b[0m\x1b[44m\x1b[37m\n\nGame not yet available.\n\nCommand? `;
      case 5:
        return `\x1b[44m\x1b[37m\x1b[1m[Hall of Fame]\x1b[0m\x1b[44m\x1b[37m\n\nNo high scores yet.\n\nCommand? `;
      default:
        return `\x1b[44m\x1b[37mInvalid selection. Try 'h' for help.\n\nCommand? `;
    }
  }

  /**
   * Handle go command
   */
  private handleGo(board: string): string {
    return `\x1b[44m\x1b[37mBoard 'go ${board}' not found.\n\nCommand? `;
  }

  /**
   * Handle help
   */
  private handleHelp(): string {
    return `\x1b[44m\x1b[37m\x1b[1m╭─ HELP ───────────────────────────────────────────────────────────────────────╮\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [1-5] Select menu option                                                   \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [H]   This help                                                            \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [T]   Return to main menu (Top)                                           \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [P]   Previous screen                                                     \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [X]   Logoff (same as [bye])                                               \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [GO <name>] Visit a board (e.g., 'go boards')                             \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                              \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  Welcome to GhostNet. The network is preserved as it was the night          \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  it shut down. Someone never logged off.                                    \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m╰───────────────────────────────────────────────────────────────────────────────────╯\x1b[0m\x1b[44m\x1b[37m

Command? `;
  }

  /**
   * Handle logoff
   */
  private handleLogoff(): string {
    this.isConnected = false;
    return `\x1b[44m\x1b[37m
\x1b[1m╭─ GhostNet Online Services ──────────────────────────────────────────────────────╮\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                            No carrier. Goodbye.                               \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m╰──────────────────────────────────────────────────────────────────────────────────╯\x1b[0m\x1b[44m\x1b[37m`;
  }

  /**
   * Render grid to DOM with run-length optimization
   */
  private render(): void {
    const buffer = this.grid.getBuffer();
    const runs: RenderedRun[] = [];
    let currentRun: RenderedRun | null = null;

    // Build runs of same-style consecutive characters
    for (let row = 0; row < buffer.length; row++) {
      for (let col = 0; col < buffer[row].length; col++) {
        const cell = buffer[row][col];

        if (
          !currentRun ||
          currentRun.fg !== cell.fg ||
          currentRun.bg !== cell.bg ||
          currentRun.bold !== cell.bold ||
          currentRun.reverse !== cell.reverse
        ) {
          if (currentRun) {
            runs.push(currentRun);
          }
          currentRun = {
            text: cell.char,
            fg: cell.fg,
            bg: cell.bg,
            bold: cell.bold,
            reverse: cell.reverse,
          };
        } else {
          currentRun.text += cell.char;
        }
      }

      // Add line break
      if (currentRun) {
        runs.push(currentRun);
      }
      runs.push({
        text: '\n',
        fg: 7,
        bg: 4,
        bold: false,
        reverse: false,
      });
      currentRun = null;
    }

    // Render to both terminal and plain mode
    this.renderToDOM(runs, this.terminalElement);
    this.renderToPlainText(runs, this.plainModeElement);
  }

  /**
   * Render runs to DOM (CRT mode)
   */
  private renderToDOM(runs: RenderedRun[], element: HTMLElement): void {
    element.innerHTML = '';

    for (const run of runs) {
      if (run.text === '\n') {
        element.appendChild(document.createElement('br'));
      } else {
        const span = document.createElement('span');
        span.textContent = run.text;

        if (run.bold) {
          span.classList.add('bold');
        }

        if (run.reverse) {
          span.classList.add('reverse');
        }

        if (run.fg >= 0 && run.fg <= 15) {
          span.classList.add(`fg-${run.fg}`);
        }

        if (run.bg >= 0 && run.bg <= 15) {
          span.classList.add(`bg-${run.bg}`);
        }

        element.appendChild(span);
      }
    }
  }

  /**
   * Render runs to plain text (accessibility mode)
   */
  private renderToPlainText(runs: RenderedRun[], element: HTMLElement): void {
    element.innerHTML = '';

    let text = '';
    for (const run of runs) {
      text += run.text;
    }

    const pre = document.createElement('pre');
    pre.textContent = text;
    element.appendChild(pre);
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new GhostNetApp();
});
