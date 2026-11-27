/**
 * Box Helper: Builds fixed-width ANSI boxes with borders
 *
 * Ensures every line is exactly `width` columns (default 80), excluding ANSI codes.
 * Borders (rounded or simple) and content are automatically padded to fit exactly.
 */

/**
 * Build a boxed screen with title and content lines.
 * Returns ANSI string where every visible line is exactly `width` columns.
 *
 * box() receives raw content lines (without padding) and owns all padding:
 * - Truncates or pads each line to width - 2 visible columns
 * - Adds the two borders (│ characters)
 * Result: every line is exactly `width` columns (excluding ANSI codes)
 *
 * @param title - Title text (centered in top border)
 * @param lines - Content lines (raw, without pre-padding)
 * @param width - Desired width in columns (default 80)
 * @returns ANSI string safe for 80×25 terminal
 */
export function box(title: string, lines: string[], width: number = 80): string {
  const style = `\x1b[0m\x1b[44m\x1b[37m`; // Reset, blue bg, white fg
  const bold = `\x1b[1m`;
  const reset = `\x1b[0m`;

  const result: string[] = [];

  // Calculate border dimensions
  // width = 80 total visible columns
  // We use ╭ ... ╮ for top/bottom, │ ... │ for sides
  // So contentWidth = 80 - 2 (the box characters themselves)
  const contentWidth = width - 2;

  // Top border with title
  // Format: ╭─ title ─╮  (with dashes padding the title)
  const titlePart = title.length > 0 ? `─ ${title} ─` : '─'.repeat(Math.max(0, contentWidth));
  const titleStripped = stripANSI(titlePart);
  const paddingNeeded = contentWidth - titleStripped.length;

  if (paddingNeeded > 0) {
    const leftPad = Math.floor(paddingNeeded / 2);
    const rightPad = paddingNeeded - leftPad;
    result.push(`${style}${bold}╭${'─'.repeat(leftPad)}${titlePart}${'─'.repeat(rightPad)}╮${reset}${style}`);
  } else {
    // Title is too long; truncate it
    const truncated = titlePart.substring(0, contentWidth);
    result.push(`${style}${bold}╭${truncated}╮${reset}${style}`);
  }

  // Content lines
  // box() owns all padding: truncate or pad each line to contentWidth
  for (const line of lines) {
    const stripped = stripANSI(line);
    
    // Truncate if too long, pad if too short
    let processedLine: string;
    if (stripped.length > contentWidth) {
      // Preserve any ANSI codes in the substring
      processedLine = line.substring(0, contentWidth);
    } else {
      // Pad with spaces to reach contentWidth
      const padding = contentWidth - stripped.length;
      processedLine = line + ' '.repeat(padding);
    }
    
    result.push(`${style}${bold}│${reset}${style}${processedLine}${bold}│${reset}${style}`);
  }

  // Bottom border
  result.push(`${style}${bold}╰${'─'.repeat(contentWidth)}╯${reset}${style}`);

  return result.join('\n') + '\n';
}

/**
 * Strip ANSI escape codes from a string.
 * Useful for calculating visual width.
 */
export function stripANSI(str: string): string {
  // Remove all ANSI escape sequences
  return str.replace(/\x1b\[[0-9;]*m/g, '').replace(/\x1b\[[0-9;]*H/g, '');
}

/**
 * Validate that a screen string fits within terminal bounds.
 * Returns { isValid: boolean, errors: string[] }
 */
export function validateScreen(screen: string, maxWidth: number = 80, maxHeight: number = 25): { isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const lines = screen.split('\n');

  if (lines.length > maxHeight) {
    errors.push(`Screen has ${lines.length} lines, exceeds max height of ${maxHeight}`);
  }

  for (let i = 0; i < lines.length; i++) {
    const stripped = stripANSI(lines[i]);
    if (stripped.length > maxWidth) {
      errors.push(`Line ${i + 1} is ${stripped.length} columns, exceeds max width of ${maxWidth}`);
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}
