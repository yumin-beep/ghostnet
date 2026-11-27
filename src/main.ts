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
import { Board_Manager } from './boards/board-manager';
import { Haunting_Post_Manager } from './boards/haunting-post';
import { Ghost_Reply_Generator } from './boards/ghost-reply';
import { Chat_Engine } from './chat/chat-engine';
import { Session_Context_Manager } from './chat/chat-models';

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
  private boardManager: Board_Manager;
  private chatEngine: Chat_Engine | null = null;
  private sessionContext = Session_Context_Manager.createContext();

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
    this.boardManager = new Board_Manager();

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
        e.preventDefault();
        this.commandLine += e.key.toUpperCase();
        // Update command line and re-render
        this.renderCommandLine();
        this.render();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        this.commandLine = this.commandLine.slice(0, -1);
        // Update command line and re-render
        this.renderCommandLine();
        this.render();
      }
    });
  }

  /**
   * Show initial CONNECT prompt
   */
  private showConnectPrompt(): void {
    const connectScreen = `\x1b[44m\x1b[37m
\x1b[1m╭─ GhostNet Online Services ─────────────────────────────────────────────────────╮\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                      Ready to dial in? Press Enter or click CONNECT               \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                      (Dial-in audio will play unless muted)                       \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                                  \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m╰──────────────────────────────────────────────────────────────────────────────────╯\x1b[0m\x1b[44m\x1b[37m

\x1b[1m[CONNECT]\x1b[0m\x1b[44m\x1b[37m`;

    this.displayScreen(connectScreen);

    // Handle Enter key to dial
    const connectHandler = async (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        document.removeEventListener('keydown', connectHandler);
        this.commandLine = '';
        await this.startDialIn();
      }
    };

    document.addEventListener('keydown', connectHandler);

    // Also handle clicking the [CONNECT] button (make it clickable)
    const connectButton = this.terminalElement.querySelector('[data-action="connect"]');
    if (connectButton) {
      connectButton.addEventListener('click', async (e) => {
        e.preventDefault();
        document.removeEventListener('keydown', connectHandler);
        this.commandLine = '';
        await this.startDialIn();
      });
    }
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
   * Display screen content (clears terminal and shows new content, preserving command line)
   */
  private displayScreen(content: string): void {
    this.grid.clear();

    const parsed = this.parser.parse(content);

    let row = 0;
    let col = 0;
    let shouldWrap = false; // Deferred wrap: only wrap when next char is printed

    for (const pc of parsed) {
      if (pc.char === '\n') {
        row++;
        col = 0;
        shouldWrap = false;
        if (row >= 24) break; // Reserve row 24 for command line
      } else {
        // Apply deferred wrap: if previous char filled column 80, wrap now
        if (shouldWrap) {
          row++;
          col = 0;
          shouldWrap = false;
          if (row >= 24) break;
        }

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
        col++;

        // Set deferred wrap if we just filled column 80
        if (col >= 80) {
          shouldWrap = true;
        }
      }
    }

    // Always render the command line in row 24
    this.renderCommandLine();
    this.render();
  }

  /**
   * Render command line at bottom of terminal (row 24, reserved for input)
   * This is called during displayScreen, which calls render() afterward.
   */
  private renderCommandLine(): void {
    // Show command line in row 24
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
   * Handle menu selection (1-5)
   */
  private handleMenuSelection(option: number): string {
    switch (option) {
      case 1:
        return this.handleGo('free');
      case 2:
        return this.handleGo('humor');
      case 3:
        return this.handleGo('chat');
      case 4:
        return this.handleGo('door');
      case 5:
        return this.handleGo('hall');
      default:
        return `\x1b[44m\x1b[37mInvalid selection. Try 'h' for help.\n\nCommand? `;
    }
  }

  /**
   * Handle go command
   */
  private handleGo(board: string): string {
    const lower = board.toLowerCase().trim();

    if (lower === 'free' || lower === 'boards') {
      Session_Context_Manager.recordBoardVisit(this.sessionContext, 'Free');
      const posts = this.boardManager.getPostsFromBoard('Free');
      return this.renderBoardList('Free', posts);
    } else if (lower === 'humor') {
      Session_Context_Manager.recordBoardVisit(this.sessionContext, 'Humor');
      const posts = this.boardManager.getPostsFromBoard('Humor');
      return this.renderBoardList('Humor', posts);
    } else if (lower === 'game' || lower === 'game club') {
      Session_Context_Manager.recordBoardVisit(this.sessionContext, 'Game Club');
      const posts = this.boardManager.getPostsFromBoard('Game Club');
      return this.renderBoardList('Game Club', posts);
    } else if (lower === 'chat') {
      return this.handleChat();
    } else if (lower === 'door') {
      return `\x1b[44m\x1b[37m\x1b[1m[The Last Night Shift]\x1b[0m\x1b[44m\x1b[37m\n\nDoor game not yet fully implemented.\n\nCommand? `;
    } else if (lower === 'hall') {
      return `\x1b[44m\x1b[37m\x1b[1m[Hall of Fame]\x1b[0m\x1b[44m\x1b[37m\n\nNo high scores yet.\n\nCommand? `;
    } else {
      return `\x1b[44m\x1b[37mBoard 'go ${board}' not found. Try 'go free', 'go humor', 'go game', 'go chat'.\n\nCommand? `;
    }
  }

  /**
   * Render a board's post list
   */
  private renderBoardList(boardName: string, posts: any[]): string {
    let output = `\x1b[0m\x1b[44m\x1b[37m\x1b[1m[${boardName} Board]\x1b[0m\x1b[44m\x1b[37m\n\n`;

    if (posts.length === 0) {
      output += `No posts yet.\n\n[P] Previous  [H] Help\n\nCommand? `;
    } else {
      output += `\x1b[1m Post  Author        Subject\x1b[0m\x1b[44m\x1b[37m\n`;
      output += `\x1b[1m──────────────────────────────────────────────────────────────────────────\x1b[0m\x1b[44m\x1b[37m\n`;

      for (let i = 0; i < Math.min(posts.length, 10); i++) {
        const post = posts[i];
        const author = (post.author || 'Ghost').substring(0, 12).padEnd(12);
        const subject = (post.subject || '').substring(0, 48);
        output += `\x1b[1m ${i + 1}\x1b[0m\x1b[44m\x1b[37m     ${author} ${subject}\n`;
      }

      output += `\n[1-${Math.min(posts.length, 9)}] Read post  [P] Previous  [W] Write post\n\nCommand? `;
    }

    return output;
  }

  /**
   * Handle chat
   */
  private handleChat(): string {
    if (!this.chatEngine) {
      this.chatEngine = new Chat_Engine(this.sessionContext);
      this.chatEngine.openChatRoom();
    }

    const messages = this.chatEngine.getMessages();
    const ghostUsers = this.chatEngine.getGhostUsers();

    let output = `\x1b[0m\x1b[44m\x1b[37m\x1b[1m[Chat Room]\x1b[0m\x1b[44m\x1b[37m\n`;

    if (messages.length > 0) {
      for (const msg of messages.slice(-8)) {
        output += `\x1b[1m${msg.author}\x1b[0m\x1b[44m\x1b[37m: ${msg.text}\n`;
      }
    } else {
      output += `\nWelcome to the chat room. The sysop has gone home. Only ghosts remain.\n\n`;
    }

    output += `\n\x1b[1mGhost Users:\x1b[0m\x1b[44m\x1b[37m\n`;
    for (const user of ghostUsers) {
      output += `  ${user.name}\n`;
    }

    output += `\nEnter message or [X] to exit\n\nCommand? `;

    return output;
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
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  [GO <name>] Visit a board (e.g., 'go free', 'go humor', 'go chat')      \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m                                                                              \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  Welcome to GhostNet. The network is preserved as it was the night          \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  it shut down. Someone never logged off. The last post grows each          \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
\x1b[1m│\x1b[0m\x1b[44m\x1b[37m  time you visit it.                                                        \x1b[1m│\x1b[0m\x1b[44m\x1b[37m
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

    // Build runs of same-style consecutive characters, one row at a time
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

      // End of row: emit current run and add newline
      if (currentRun) {
        runs.push(currentRun);
        currentRun = null;
      }
      runs.push({
        text: '\n',
        fg: 7,
        bg: 4,
        bold: false,
        reverse: false,
      });
    }

    // Render to both terminal and plain mode
    this.renderToDOM(runs, this.terminalElement);
    this.renderToPlainText(runs, this.plainModeElement);
  }

  /**
   * Render runs to DOM (CRT mode)
   * Render text with newlines; CSS handles line height.
   */
  private renderToDOM(runs: RenderedRun[], element: HTMLElement): void {
    // Build all content including newlines
    let currentSpanContainer = document.createElement('div');
    
    for (const run of runs) {
      if (run.text === '\n') {
        // End current row div
        element.appendChild(currentSpanContainer);
        currentSpanContainer = document.createElement('div');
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

        currentSpanContainer.appendChild(span);
      }
    }

    // Append the final row
    if (currentSpanContainer.children.length > 0 || runs.length === 0) {
      element.appendChild(currentSpanContainer);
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
