/**
 * Terminal_Grid: 80×25 character buffer with ANSI styling
 *
 * Maintains a 80×25 character buffer with style information for each cell.
 * Provides methods for clearing, writing, and retrieving buffer contents.
 */

export interface CharCell {
  char: string;
  fg: number;
  bg: number;
  bold: boolean;
  reverse: boolean;
}

export class Terminal_Grid {
  private buffer: CharCell[][];

  constructor() {
    // Initialize 25×80 buffer
    this.buffer = Array(25)
      .fill(null)
      .map(() =>
        Array(80).fill(null).map(() => ({
          char: ' ',
          fg: 7,     // Default white
          bg: 4,     // Default blue
          bold: false,
          reverse: false,
        }))
      );
  }

  /**
   * Write text at a specific position
   */
  write(text: string, row: number = 0, col: number = 0): void {
    for (let i = 0; i < text.length && col < 80; i++) {
      this.buffer[row][col] = {
        char: text[i],
        fg: 7,
        bg: 4,
        bold: false,
        reverse: false,
      };
      col++;
    }
  }

  /**
   * Clear buffer to default state (all spaces, white on blue)
   */
  clear(): void {
    for (let row = 0; row < 25; row++) {
      for (let col = 0; col < 80; col++) {
        this.buffer[row][col] = {
          char: ' ',
          fg: 7,     // Default white
          bg: 4,     // Default blue
          bold: false,
          reverse: false,
        };
      }
    }
  }

  /**
   * Validate buffer dimensions (80×25)
   */
  validateBounds(): boolean {
    if (this.buffer.length !== 25) return false;
    for (const row of this.buffer) {
      if (row.length !== 80) return false;
    }
    return true;
  }

  /**
   * Get a copy of the buffer for rendering
   * Returns the actual buffer (not a deep copy) so mutations work
   */
  getBuffer(): CharCell[][] {
    return this.buffer;
  }
}
