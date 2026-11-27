/**
 * SGR_Parser: ANSI Select Graphic Rendition escape sequence parser
 *
 * Parses ANSI escape codes including:
 * - Colors (30-37 foreground, 40-47 background, 90-97 bright foreground, 100-107 bright background)
 * - Text attributes (1 bold, 7 reverse video, 0 reset)
 * - Cursor positioning (ESC[row;colH)
 *
 * Never throws exceptions; malformed sequences are skipped gracefully.
 */

export interface SGR_State {
  fg: number;         // ANSI color 0-15, or -1 for default (white/37)
  bg: number;         // ANSI color 0-15, or -1 for default (blue/44)
  bold: boolean;
  reverse: boolean;
  cursor?: { row: number; col: number };
}

export interface ParsedChar {
  char: string;
  style: SGR_State;
}

export class SGR_Parser {
  private currentStyle: SGR_State;
  private defaultStyle: SGR_State;

  constructor() {
    this.defaultStyle = {
      fg: 7,  // White
      bg: 4,  // Blue
      bold: false,
      reverse: false,
    };
    this.currentStyle = { ...this.defaultStyle };
  }

  /**
   * Parse a text stream containing ANSI escape codes.
   * Returns an array of ParsedChar objects.
   * Never throws an exception.
   */
  parse(text: string): ParsedChar[] {
    const result: ParsedChar[] = [];
    let i = 0;

    while (i < text.length) {
      // Check for escape sequence start
      if (text[i] === '\x1b' && text[i + 1] === '[') {
        // Try to parse escape sequence
        const seqEnd = this.findSequenceEnd(text, i);
        if (seqEnd > i) {
          // Include the terminator character (m or H) in the sequence string
          const sequence = text.substring(i + 2, seqEnd + 1);
          this.processSequence(sequence);
          i = seqEnd + 1;
        } else {
          // Invalid or incomplete sequence; treat ESC as regular character
          result.push({
            char: '\x1b',
            style: { ...this.currentStyle },
          });
          i++;
        }
      } else {
        // Regular character
        result.push({
          char: text[i],
          style: { ...this.currentStyle },
        });
        i++;
      }
    }

    return result;
  }

  /**
   * Reset parser to default style
   */
  reset(): void {
    this.currentStyle = { ...this.defaultStyle };
  }

  /**
   * Get current SGR state
   */
  getState(): SGR_State {
    return { ...this.currentStyle };
  }

  /**
   * Find the end of an escape sequence (the 'm' or 'H' character)
   */
  private findSequenceEnd(text: string, start: number): number {
    // Start is at ESC ([), look for m or H
    let i = start + 2;
    const maxLen = Math.min(start + 20, text.length); // Limit search to 20 chars

    while (i < maxLen) {
      if (text[i] === 'm' || text[i] === 'H') {
        return i;
      }
      i++;
    }

    return -1; // Not found
  }

  /**
   * Process an escape sequence (without the ESC[ prefix, but including the trailing m/H)
   */
  private processSequence(sequence: string): void {
    if (sequence.endsWith('m')) {
      // SGR (Select Graphic Rendition)
      this.processSGR(sequence.slice(0, -1));
    } else if (sequence.endsWith('H')) {
      // Cursor positioning
      this.processCursorPosition(sequence.slice(0, -1));
    }
  }

  /**
   * Process SGR parameters (e.g., "1;31" or "0")
   */
  private processSGR(params: string): void {
    if (!params) {
      this.currentStyle = { ...this.defaultStyle };
      return;
    }

    const codes = params.split(';').map((p) => parseInt(p, 10)).filter((c) => !isNaN(c));

    for (const code of codes) {
      this.applySGRCode(code);
    }
  }

  /**
   * Apply a single SGR code
   */
  private applySGRCode(code: number): void {
    switch (code) {
      case 0:
        // Reset all
        this.currentStyle = { ...this.defaultStyle };
        break;
      case 1:
        // Bold
        this.currentStyle.bold = true;
        break;
      case 7:
        // Reverse video
        this.currentStyle.reverse = true;
        break;
      case 22:
        // Normal intensity (not bold)
        this.currentStyle.bold = false;
        break;
      case 27:
        // Not reversed
        this.currentStyle.reverse = false;
        break;
      // Foreground colors
      case 30:
        this.currentStyle.fg = 0;
        break; // Black
      case 31:
        this.currentStyle.fg = 1;
        break; // Red
      case 32:
        this.currentStyle.fg = 2;
        break; // Green
      case 33:
        this.currentStyle.fg = 3;
        break; // Yellow
      case 34:
        this.currentStyle.fg = 4;
        break; // Blue
      case 35:
        this.currentStyle.fg = 5;
        break; // Magenta
      case 36:
        this.currentStyle.fg = 6;
        break; // Cyan
      case 37:
        this.currentStyle.fg = 7;
        break; // White
      // Background colors
      case 40:
        this.currentStyle.bg = 0;
        break; // Black
      case 41:
        this.currentStyle.bg = 1;
        break; // Red
      case 42:
        this.currentStyle.bg = 2;
        break; // Green
      case 43:
        this.currentStyle.bg = 3;
        break; // Yellow
      case 44:
        this.currentStyle.bg = 4;
        break; // Blue
      case 45:
        this.currentStyle.bg = 5;
        break; // Magenta
      case 46:
        this.currentStyle.bg = 6;
        break; // Cyan
      case 47:
        this.currentStyle.bg = 7;
        break; // White
      // Bright foreground colors (90-97)
      case 90:
        this.currentStyle.fg = 8;
        break;
      case 91:
        this.currentStyle.fg = 9;
        break;
      case 92:
        this.currentStyle.fg = 10;
        break;
      case 93:
        this.currentStyle.fg = 11;
        break;
      case 94:
        this.currentStyle.fg = 12;
        break;
      case 95:
        this.currentStyle.fg = 13;
        break;
      case 96:
        this.currentStyle.fg = 14;
        break;
      case 97:
        this.currentStyle.fg = 15;
        break;
      // Bright background colors (100-107)
      case 100:
        this.currentStyle.bg = 8;
        break;
      case 101:
        this.currentStyle.bg = 9;
        break;
      case 102:
        this.currentStyle.bg = 10;
        break;
      case 103:
        this.currentStyle.bg = 11;
        break;
      case 104:
        this.currentStyle.bg = 12;
        break;
      case 105:
        this.currentStyle.bg = 13;
        break;
      case 106:
        this.currentStyle.bg = 14;
        break;
      case 107:
        this.currentStyle.bg = 15;
        break;
      // Unknown codes are ignored
    }
  }

  /**
   * Process cursor positioning (e.g., "10;5" for row 10, col 5)
   */
  private processCursorPosition(params: string): void {
    const parts = params.split(';').map((p) => parseInt(p, 10));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      const row = Math.max(0, Math.min(24, parts[0] - 1)); // Clamp to 0-24
      const col = Math.max(0, Math.min(79, parts[1] - 1)); // Clamp to 0-79
      this.currentStyle.cursor = { row, col };
    }
  }
}
