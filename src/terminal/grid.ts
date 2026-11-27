/**
 * Terminal_Grid: 80×25 character buffer with ANSI styling
 *
 * This is a stub implementation for now. The full implementation
 * will be completed in Task 5.
 */

export interface CharCell {
  char: string;
  fg: number;
  bg: number;
  bold: boolean;
  reverse: boolean;
}

export class Terminal_Grid {
  private buffer: CharCell[][] = Array(25)
    .fill(null)
    .map(() =>
      Array(80).fill({ char: ' ', fg: -1, bg: -1, bold: false, reverse: false })
    );

  constructor() {
    this.clear();
  }

  write(text: string): void {
    // Stub: to be implemented in Task 5
  }

  clear(): void {
    for (let row = 0; row < 25; row++) {
      for (let col = 0; col < 80; col++) {
        this.buffer[row][col] = {
          char: ' ',
          fg: 7, // Default white
          bg: 4, // Default blue
          bold: false,
          reverse: false,
        };
      }
    }
  }

  validateBounds(): boolean {
    if (this.buffer.length !== 25) return false;
    for (const row of this.buffer) {
      if (row.length !== 80) return false;
    }
    return true;
  }

  getBuffer(): CharCell[][] {
    return this.buffer.map((row) => [...row]);
  }
}
