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
import { getConnectScreen, getLogoffScreen, getHelpScreen } from './content/screens';
import { renderPostView } from './boards/post-view';
import { Board_Manager } from './boards/board-manager';
import { Haunting_Post_Manager } from './boards/haunting-post';
import { Ghost_Reply_Generator } from './boards/ghost-reply';
import { Chat_Engine } from './chat/chat-engine';
import { Session_Context_Manager } from './chat/chat-models';
import { Ghost_Post } from './boards/board-models';
import { Door_Game } from './door/door-game';
import { renderGamePlayScreen, renderEndingScreen, renderHallOfFameScreen } from './door/door-screen';
import {
  getAppMode,
  shouldExitChat,
  shouldExitDoor,
  shouldExitBoardList,
  isBoardPostDigit,
  getBoardPostNumber,
  shouldReturnToBoard,
  AppMode,
  ScreenContext,
} from './shell/routing-decisions';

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
  private doorGame: Door_Game | null = null;
  private sessionContext = Session_Context_Manager.createContext();
  private currentBoardName: string | null = null;

  private terminalElement: HTMLElement;
  private plainModeElement: HTMLElement;
  private currentBaudRate: 'unlimited' | '14400' | '9600' | '2400' = '14400';
  private isMuted: boolean = false;
  private isCRTEnabled: boolean = true;
  private isPlainTextMode: boolean = false;
  private isConnected: boolean = false;
  private commandLine: string = '';
  private handshakeSkipped: boolean = false;  // Flag to skip handshake mid-sequence
  private appMode: AppMode = 'command';
  private screenContext: ScreenContext = 'other';
  private postBuffer: string = '';  // Accumulates text in post-writing mode
  private isViewingPost: boolean = false;  // Track if we're viewing a post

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
    // CRT toggle (visual effects only)
    const crtToggle = document.getElementById('crt-toggle') as HTMLInputElement;
    if (crtToggle) {
      crtToggle.addEventListener('change', (e) => {
        this.isCRTEnabled = (e.target as HTMLInputElement).checked;
        this.updateCRTMode();
      });
    }

    // Plain text toggle (accessibility mode)
    const plainTextToggle = document.getElementById('plain-text-toggle') as HTMLInputElement;
    if (plainTextToggle) {
      plainTextToggle.addEventListener('change', (e) => {
        this.isPlainTextMode = (e.target as HTMLInputElement).checked;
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
      this.isPlainTextMode = true;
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
   * CRT toggle only controls the visual effects layer
   * Plain text mode is a separate accessibility toggle
   */
  private updateCRTMode(): void {
    // Only plain text mode switches to HTML view
    if (this.isPlainTextMode) {
      document.body.classList.add('plain-mode');
      this.terminalElement.style.display = 'none';
      this.plainModeElement.style.display = 'block';
    } else {
      document.body.classList.toggle('no-crt-effects', !this.isCRTEnabled);
      document.body.classList.remove('plain-mode');
      this.terminalElement.style.display = 'block';
      this.plainModeElement.style.display = 'none';
    }

    this.render();
  }

  /**
   * Setup keyboard input handling
   * Routes input based on current app mode (command, chat, or post-writing)
   */
  private setupEventListeners(): void {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        // If disconnected and command line is empty, dial in; otherwise submit
        if (!this.isConnected && this.commandLine === '') {
          this.commandLine = '';
          this.startDialIn();
        } else if (this.isConnected) {
          this.submitCommand();
        }
      } else if (e.key.length === 1) {
        e.preventDefault();
        // During handshake, any key skips the sequence
        if (!this.isConnected && this.handshakeSkipped === false && this.commandLine === '') {
          this.handshakeSkipped = true;
          return;
        }
        // Route based on app mode; preserve original case
        if (this.appMode === 'chat') {
          this.commandLine += e.key;
        } else if (this.appMode === 'post') {
          this.postBuffer += e.key;
        } else {
          this.commandLine += e.key;
        }
        this.renderCommandLine();
        this.render();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        if (this.appMode === 'chat' || this.appMode === 'command') {
          this.commandLine = this.commandLine.slice(0, -1);
        } else if (this.appMode === 'post') {
          this.postBuffer = this.postBuffer.slice(0, -1);
        }
        this.renderCommandLine();
        this.render();
      }
    });
  }

  /**
   * Show initial CONNECT prompt
   */
  private showConnectPrompt(): void {
    const connectScreen = getConnectScreen();
    this.displayScreen(connectScreen);

    // Handle clicking the [CONNECT] button
    const connectButton = this.terminalElement.querySelector('[data-action="connect"]');
    if (connectButton) {
      connectButton.addEventListener('click', async (e) => {
        e.preventDefault();
        this.commandLine = '';
        await this.startDialIn();
      });
    }
  }

  /**
   * Start dial-in handshake sequence
   * Renders each line as it's emitted from the handshake async iterator
   */
  private async startDialIn(): Promise<void> {
    this.grid.clear();
    const displayedLines: string[] = [];
    let isSkipped = false;

    try {
      // Consume the async iterator: each iteration waits for the line's audio phase
      for await (const event of this.handshake.start()) {
        // Check if user pressed a key to skip (only after first line)
        if (this.handshakeSkipped) {
          isSkipped = true;
          break;
        }

        displayedLines.push(event.line);

        // Render all lines displayed so far
        const displayContent = displayedLines.join('\n');
        this.displayScreen(displayContent);

        // Apply baud rate throttling on top of the audio timing
        // (audio phases already have their own delays, this adds extra visual throttle)
        const throttleMs = this.getBaudRateThrottle();
        if (throttleMs > 0) {
          await new Promise((resolve) => setTimeout(resolve, throttleMs));
        }
      }

      // If not skipped, hold the final log for about 1 second before showing menu
      if (!isSkipped) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    } catch (e) {
      // If iterator is aborted/cancelled, still proceed to menu
    }

    // After handshake completes (or skipped), show main menu
    this.isConnected = true;
    this.handshakeSkipped = false; // Reset for next session
    this.showMainMenu();
  }

  /**
   * Get throttle delay in milliseconds based on current baud rate
   */
  private getBaudRateThrottle(): number {
    switch (this.currentBaudRate) {
      case '2400':
        return 400; // Slow
      case '9600':
        return 200; // Medium
      case '14400':
        return 150; // Fast (default)
      case 'unlimited':
        return 0; // No throttle
      default:
        return 150;
    }
  }

  /**
   * Show main menu
   */
  private showMainMenu(): void {
    const menu = getMainMenuANSI(this.currentBaudRate);
    this.appMode = 'command';
    this.screenContext = 'main_menu';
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
   * Submit command or message based on current app mode
   */
  private submitCommand(): void {
    if (this.appMode === 'chat') {
      // In chat mode, check for exit commands first
      const msg = this.commandLine.trim();
      
      if (shouldExitChat(msg)) {
        // Exit chat - go back to main menu
        this.appMode = 'command';
        this.screenContext = 'main_menu';
        this.chatEngine = null;
        this.commandLine = '';
        this.showMainMenu();
        return;
      }
      
      // Not an exit command, send message to chat
      this.commandLine = '';
      if (msg.length > 0 && this.chatEngine) {
        this.chatEngine.addUserMessage(msg);
        // Re-render chat room with new messages
        this.displayScreen(this.getChatRoomOutput());
      }
      return;
    }

    if (this.appMode === 'door') {
      // In door game mode, handle game actions
      const input = this.commandLine.trim();
      this.commandLine = '';

      if (shouldExitDoor(input)) {
        // Exit door game back to main menu
        this.appMode = 'command';
        this.screenContext = 'main_menu';
        this.doorGame = null;
        this.showMainMenu();
        return;
      }

      if (input.toLowerCase() === 'h') {
        // Show hall of fame
        if (this.doorGame) {
          const hof = this.doorGame.getHallOfFame();
          this.displayScreen(renderHallOfFameScreen(hof));
        }
        return;
      }

      // Try to handle action (1-4)
      if (/^[1-4]$/.test(input)) {
        const actionCode = this.getDoorActionCode(parseInt(input, 10));
        if (this.doorGame && actionCode) {
          try {
            const state = this.doorGame.submitAction(actionCode);

            if (this.doorGame.isGameOver()) {
              // Show ending screen
              const ending = this.doorGame.resolveEnding();
              const score = this.doorGame.getCurrentScore();
              this.displayScreen(renderEndingScreen(state, ending, score));
            } else {
              // Show updated game screen
              this.displayScreen(renderGamePlayScreen(state));
            }
          } catch (e) {
            // Invalid action, show current screen again
            const state = this.doorGame.getCurrentGameState();
            if (state) {
              this.displayScreen(renderGamePlayScreen(state));
            }
          }
        }
      }
      return;
    }

    if (this.appMode === 'board_list') {
      // In board list mode, check for digit post selection or navigation
      const input = this.commandLine.trim();
      this.commandLine = '';

      if (shouldExitBoardList(input)) {
        // Go to main menu
        this.appMode = 'command';
        this.screenContext = 'main_menu';
        this.showMainMenu();
        return;
      }

      if (input.toLowerCase() === 'p') {
        // Go back to main menu (previous)
        this.appMode = 'command';
        this.screenContext = 'main_menu';
        this.showMainMenu();
        return;
      }

      if (isBoardPostDigit(input)) {
        // Open the post
        const postNum = getBoardPostNumber(input);
        if (postNum !== null) {
          this.handleOpenBoardPost(postNum);
        }
        return;
      }

      if (input.toLowerCase() === 'w') {
        // Write a new post (not fully implemented)
        this.appMode = 'post';
        this.screenContext = 'writing_post';
        this.postBuffer = '';
        this.displayScreen(this.getWritePostScreen());
        return;
      }

      if (input.toLowerCase() === 'h') {
        // Show help
        this.displayScreen(getHelpScreen());
        return;
      }

      // Invalid input in board list, stay on board list
      return;
    }

    if (this.appMode === 'post') {
      // In post-writing mode, accumulate text or handle commands
      const line = this.commandLine.trim();
      this.commandLine = '';

      if (line.toLowerCase() === 'x' || line.toLowerCase() === 't') {
        // Exit post mode without saving
        this.appMode = 'command';
        this.screenContext = 'main_menu';
        this.postBuffer = '';
        this.showMainMenu();
      } else if (line === '/S') {
        // Submit post (not fully implemented yet)
        this.appMode = 'command';
        this.postBuffer = '';
        this.showMainMenu();
      } else {
        // Add line to post buffer with newline
        this.postBuffer += (this.postBuffer ? '\n' : '') + line;
        this.commandLine = '';
      }
      return;
    }

    // Normal command mode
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
    // Handle post view navigation
    if (this.isViewingPost) {
      if (cmd === 'p' || cmd === 'previous') {
        this.isViewingPost = false;
        // Return to board list if we have a current board
        if (this.currentBoardName) {
          this.appMode = 'board_list';
          this.screenContext = 'board_list';
          const posts = this.boardManager.getPostsFromBoard(this.currentBoardName);
          return this.renderBoardList(this.currentBoardName, posts);
        } else {
          // No board, go to main menu
          this.appMode = 'command';
          this.screenContext = 'main_menu';
          return getMainMenuANSI(this.currentBaudRate);
        }
      } else if (cmd === 't' || cmd === 'top') {
        this.isViewingPost = false;
        this.appMode = 'command';
        this.screenContext = 'main_menu';
        return getMainMenuANSI(this.currentBaudRate);
      }
      // Other commands while viewing post are ignored (or we could show help)
      return '';
    }

    if (cmd === 'h' || cmd === 'help') {
      this.appMode = 'command';
      this.screenContext = 'other';
      return this.handleHelp();
    } else if (cmd === 'p' || cmd === 'previous') {
      // Previous: go back to main menu
      this.appMode = 'command';
      this.screenContext = 'main_menu';
      return getMainMenuANSI(this.currentBaudRate);
    } else if (cmd === 'x' || cmd === 'bye' || cmd === 'logoff') {
      this.appMode = 'command';
      return this.handleLogoff();
    } else if (cmd === 't' || cmd === 'top') {
      this.appMode = 'command';
      this.screenContext = 'main_menu';
      return getMainMenuANSI(this.currentBaudRate);
    } else if (/^[1-8]$/.test(cmd)) {
      return this.handleMenuSelection(parseInt(cmd, 10));
    } else if (cmd.startsWith('go ')) {
      const board = cmd.slice(3).trim();
      return this.handleGo(board);
    } else {
      this.appMode = 'command';
      return `\x1b[44m\x1b[37mUnknown command. Try 'h' for help.`;
    }
  }

  /**
   * Handle menu selection (1-8)
   */
  private handleMenuSelection(option: number): string {
    switch (option) {
      case 1:
        this.screenContext = 'board_list';
        return this.handleGo('free');
      case 2:
        this.screenContext = 'board_list';
        return this.handleGo('humor');
      case 3:
        this.screenContext = 'board_list';
        return this.handleGo('game');
      case 4:
        this.appMode = 'command';
        this.screenContext = 'other';
        return this.getNoticesScreen();
      case 5:
        return this.handleChat();
      case 6:
        this.appMode = 'command';
        this.screenContext = 'other';
        return this.getDoorGamesScreen();
      case 7:
        this.appMode = 'command';
        this.screenContext = 'other';
        return this.getMailScreen();
      case 8:
        this.appMode = 'command';
        this.screenContext = 'other';
        return this.handleHelp();
      default:
        this.appMode = 'command';
        this.screenContext = 'other';
        return `\x1b[44m\x1b[37mInvalid selection. Try 'h' for help.`;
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
      this.appMode = 'board_list';
      this.screenContext = 'board_list';
      this.currentBoardName = 'Free';
      return this.renderBoardList('Free', posts);
    } else if (lower === 'humor') {
      Session_Context_Manager.recordBoardVisit(this.sessionContext, 'Humor');
      const posts = this.boardManager.getPostsFromBoard('Humor');
      this.appMode = 'board_list';
      this.screenContext = 'board_list';
      this.currentBoardName = 'Humor';
      return this.renderBoardList('Humor', posts);
    } else if (lower === 'game' || lower === 'game club') {
      Session_Context_Manager.recordBoardVisit(this.sessionContext, 'Game Club');
      const posts = this.boardManager.getPostsFromBoard('Game Club');
      this.appMode = 'board_list';
      this.screenContext = 'board_list';
      this.currentBoardName = 'Game Club';
      return this.renderBoardList('Game Club', posts);
    } else if (lower === 'chat') {
      return this.handleChat();
    } else if (lower === 'door') {
      // Start a new door game
      if (!this.doorGame) {
        this.doorGame = new Door_Game();
      }
      const state = this.doorGame.startNewGame();
      this.appMode = 'door';
      this.screenContext = 'door_game';
      return renderGamePlayScreen(state);
    } else if (lower === 'hall') {
      // Show hall of fame
      let hof: any[] = [];
      if (this.doorGame) {
        hof = this.doorGame.getHallOfFame();
      }
      this.appMode = 'command';
      this.screenContext = 'other';
      return renderHallOfFameScreen(hof);
    } else {
      this.appMode = 'command';
      this.screenContext = 'other';
      return `\x1b[44m\x1b[37mBoard 'go ${board}' not found. Try 'go free', 'go humor', 'go game', 'go chat'.`;
    }
  }

  /**
   * Render a board's post list
   */
  private renderBoardList(boardName: string, posts: any[]): string {
    let output = `\x1b[0m\x1b[44m\x1b[37m\x1b[1m[${boardName} Board]\x1b[0m\x1b[44m\x1b[37m\n\n`;

    if (posts.length === 0) {
      output += `No posts yet.\n\n[P] Previous  [H] Help`;
    } else {
      output += `\x1b[1m Post  Author        Subject\x1b[0m\x1b[44m\x1b[37m\n`;
      output += `\x1b[1m──────────────────────────────────────────────────────────────────────────\x1b[0m\x1b[44m\x1b[37m\n`;

      for (let i = 0; i < Math.min(posts.length, 10); i++) {
        const post = posts[i];
        const author = (post.author || 'Ghost').substring(0, 12).padEnd(12);
        const subject = (post.subject || '').substring(0, 48);
        output += `\x1b[1m ${i + 1}\x1b[0m\x1b[44m\x1b[37m     ${author} ${subject}\n`;
      }

      output += `\n[1-${Math.min(posts.length, 9)}] Read post  [P] Previous  [W] Write post`;
    }

    return output;
  }

  /**
   * Handle opening a post from board list
   */
  private handleOpenBoardPost(postNum: number): void {
    // Look up post using board name and post number
    if (!this.currentBoardName) {
      return;
    }

    const posts = this.boardManager.getPostsFromBoard(this.currentBoardName);
    if (postNum < 1 || postNum > posts.length) {
      return;
    }

    let post = posts[postNum - 1];
    this.appMode = 'command';
    this.screenContext = 'other';
    this.isViewingPost = true;

    // Handle haunting post: grow by one segment and persist
    if (post.haunting && post.id === 'free-haunting-2007') {
      const ghostPost = post as Ghost_Post;
      const { post: updatedPost, updated } = Haunting_Post_Manager.checkAndAppendSegment(ghostPost);
      if (updated) {
        Haunting_Post_Manager.persistHauntingPost(updatedPost);
        post = updatedPost;
      }
    }

    // Record post read in session context for sysop conversation
    Session_Context_Manager.recordPostRead(this.sessionContext, post.subject);

    // Display the post, paginated to fit rows 0-23 (24 rows reserved for screen)
    const output = renderPostView(post);
    this.displayScreen(output);
  }

  /**
   * Get write post screen
   */
  private getWritePostScreen(): string {
    let output = `\x1b[0m\x1b[44m\x1b[37m\x1b[1m[Write Post]\x1b[0m\x1b[44m\x1b[37m\n\n`;
    output += `Enter your message. Press [X] or [T] to cancel.\n\n`;
    output += this.postBuffer ? this.postBuffer + '\n' : '';
    output += `\n[X] Cancel  [T] Cancel`;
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

    this.appMode = 'chat';
    this.screenContext = 'chat_room';
    this.commandLine = '';
    return this.getChatRoomOutput();
  }

  /**
   * Get chat room screen output
   */
  private getChatRoomOutput(): string {
    if (!this.chatEngine) return '';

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

    output += `\nEnter message or [X] to exit`;

    return output;
  }

  /**
   * Display chat room (called during chat mode to re-render after messages)
   */
  private displayChatRoom(): void {
    this.displayScreen(this.getChatRoomOutput());
  }

  /**
   * Convert door game numeric choice to action code
   * 1 = patrol, 2 = fix, 3 = talk, 4 = fight
   */
  private getDoorActionCode(choice: number): string | null {
    switch (choice) {
      case 1:
        return 'patrol';
      case 2:
        return 'fix';
      case 3:
        return 'talk';
      case 4:
        return 'fight';
      default:
        return null;
    }
  }

  /**
   * Handle help
   */
  private handleHelp(): string {
    return getHelpScreen();
  }

  /**
   * Handle logoff
   */
  private handleLogoff(): string {
    this.isConnected = false;
    return getLogoffScreen();
  }

  /**
   * Get notices screen
   */
  private getNoticesScreen(): string {
    const style = `\x1b[0m\x1b[44m\x1b[37m`;
    const bold = `\x1b[1m`;
    const reset = `\x1b[0m`;
    
    let output = `${style}${bold}[Notices]${reset}${style}\n\n`;
    output += `The last post on this board is from 2006.\n`;
    output += `The network is in its final days. Leave a message if you must.\n`;
    output += `\n[P] Previous  [H] Help`;
    
    return output;
  }

  /**
   * Get mail screen
   */
  private getMailScreen(): string {
    const style = `\x1b[0m\x1b[44m\x1b[37m`;
    const bold = `\x1b[1m`;
    const reset = `\x1b[0m`;
    
    let output = `${style}${bold}[Mail]${reset}${style}\n\n`;
    output += `1 unread message from ${bold}[SYSOP]${reset}${style}:\n\n`;
    output += `"The last user never logged off. Neither should you."\n\n`;
    output += `[P] Previous  [H] Help`;
    
    return output;
  }

  /**
   * Get door games screen - now starts a new game directly
   */
  private getDoorGamesScreen(): string {
    // Start a new door game
    if (!this.doorGame) {
      this.doorGame = new Door_Game();
    }
    const state = this.doorGame.startNewGame();
    this.appMode = 'door';
    this.screenContext = 'door_game';
    
    // Return the game play screen directly (no info screen)
    return renderGamePlayScreen(state);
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
    // Replace the previous frame. Without this, every render appended 25 more
    // rows below the old ones, so the first screen stayed visible forever and
    // Enter / CONNECT looked like they did nothing (manual fix, not Kiro).
    element.replaceChildren();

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
   * Provides semantic HTML with aria-live for screen reader support
   */
  private renderToPlainText(runs: RenderedRun[], element: HTMLElement): void {
    element.innerHTML = '';

    let text = '';
    for (const run of runs) {
      text += run.text;
    }

    // Render as semantic HTML
    const lines = text.split('\n');
    let list: HTMLUListElement | null = null;

    for (const line of lines) {
      const trimmed = line.trim();

      // Detect headers (surrounded by brackets or separator lines)
      if (trimmed.match(/^\[.*\]$/) || trimmed.match(/^──+$/)) {
        // End any active list before header
        list = null;

        if (trimmed.match(/^\[.*\]$/)) {
          const h2 = document.createElement('h2');
          h2.textContent = trimmed;
          element.appendChild(h2);
        }
        continue;
      }

      // Detect list items (indented or starting with •, -, [, 1-9])
      if (line.match(/^\s*(•|\-|\[|\d+\.|\d\])\s/) || (line.match(/^\s+\S/) && !line.match(/^\s{20,}/))) {
        if (!list) {
          list = document.createElement('ul');
          element.appendChild(list);
        }

        const li = document.createElement('li');
        li.textContent = trimmed;
        list.appendChild(li);
        continue;
      }

      // End list if we encounter a non-list line
      if (list && trimmed && !line.match(/^\s+/)) {
        list = null;
      }

      // Regular paragraph or empty line
      if (trimmed === '') {
        const br = document.createElement('br');
        element.appendChild(br);
      } else {
        const p = document.createElement('p');
        p.textContent = line;
        element.appendChild(p);
      }
    }

    // Announce the screen change to screen readers via aria-live region
    this.announceToScreenReaders(lines);
  }

  /**
   * Announce screen content to screen readers via aria-live region
   */
  private announceToScreenReaders(lines: string[]): void {
    // Get or create a live region for announcements
    let liveRegion = document.getElementById('output-live-region');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'output-live-region';
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'false');
      liveRegion.className = 'sr-only'; // Screen reader only: visually hidden
      document.body.appendChild(liveRegion);
    }

    // Announce just the header or first few lines to avoid verbosity
    const firstContentLine = lines.find(l => l.trim().length > 0) || 'Screen updated';
    const headerLine = lines.find(l => l.trim().match(/^\[.*\]$/));

    if (headerLine) {
      liveRegion.textContent = headerLine.trim();
    } else {
      liveRegion.textContent = `${firstContentLine.substring(0, 80)}`;
    }
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  new GhostNetApp();
});
