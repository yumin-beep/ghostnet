/**
 * Pure text conversion: strips ANSI codes and converts to plain text
 * Used for plain-text accessibility mode and content validation
 */

import { SGR_Parser, ParsedChar } from './parser';

/**
 * Convert ANSI-formatted text to plain text by stripping all formatting codes
 */
export function stripANSI(ansiText: string): string {
  // Remove all ANSI escape sequences
  return ansiText.replace(/\x1b\[[0-9;]*m/g, '').replace(/\x1b\[[0-9;]*H/g, '');
}

/**
 * Convert parsed characters back to plain text
 */
export function parsedCharsToPlainText(parsed: ParsedChar[]): string {
  return parsed.map(p => p.char).join('');
}

/**
 * Measure the width of a line in columns (accounting for ANSI codes)
 */
export function measureLineWidth(line: string): number {
  const stripped = stripANSI(line);
  return stripped.length;
}

/**
 * Split text into lines and validate each fits within maxWidth columns
 */
export function validateLineWidths(text: string, maxWidth: number = 80): { valid: boolean; violations: number[] } {
  const lines = text.split('\n');
  const violations: number[] = [];

  for (let i = 0; i < lines.length; i++) {
    const width = measureLineWidth(lines[i]);
    if (width > maxWidth) {
      violations.push(i);
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}

/**
 * Convert ANSI content to semantic HTML structure
 * Used for accessible plain text rendering
 */
export function ansiToSemanticHTML(ansiText: string): HTMLElement {
  const container = document.createElement('div');
  container.className = 'plain-mode-content';

  const lines = stripANSI(ansiText).split('\n');

  let currentList: HTMLUListElement | null = null;

  for (const line of lines) {
    const trimmed = line.trim();

    // Detect headers (surrounded by brackets or separator lines)
    if (trimmed.match(/^\[.*\]$/) || trimmed.match(/^──+$/)) {
      if (currentList) {
        currentList = null;
      }

      if (trimmed.match(/^\[.*\]$/)) {
        const h2 = document.createElement('h2');
        h2.textContent = trimmed;
        container.appendChild(h2);
      }
      continue;
    }

    // Detect list items (indented or starting with •, -, [, 1-9)
    if (line.match(/^\s*(•|\-|\[|\d+\.|\d\])\s/) || (line.match(/^\s+\S/) && !line.match(/^\s{20,}/))) {
      if (!currentList) {
        currentList = document.createElement('ul');
        container.appendChild(currentList);
      }

      const li = document.createElement('li');
      li.textContent = trimmed;
      currentList.appendChild(li);
      continue;
    }

    // End list if we encounter a non-list paragraph
    if (currentList && trimmed && !trimmed.match(/^\s+/)) {
      currentList = null;
    }

    // Regular paragraph or spacing
    if (trimmed === '') {
      const br = document.createElement('br');
      container.appendChild(br);
    } else {
      const p = document.createElement('p');
      p.textContent = line;
      container.appendChild(p);
    }
  }

  return container;
}
