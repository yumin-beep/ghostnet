/**
 * Post view rendering (fits rows 0-22; row 24 is the command line).
 * Layout: header (1) + byline (1) + blank (1) + body + blank (1) + footer (1).
 * When the body is too long, the newest lines are shown under a
 * "(continued above)" marker, so the growing haunted post never reaches
 * the command line.
 */
export const POST_VIEW_MAX_ROWS = 23;

export function renderPostView(post: { subject: string; author: string; body: string }): string {
  const header = `\x1b[0m\x1b[44m\x1b[37m\x1b[1m[${post.subject}]\x1b[0m\x1b[44m\x1b[37m\n`;
  const byLine = `\x1b[1mBy: ${post.author}\x1b[0m\x1b[44m\x1b[37m\n`;
  const footer = `\n[P] Back to board  [T] Top menu`;

  const bodyLines = post.body.split('\n');
  const fixedRows = 5; // header, byline, blank, blank, footer
  let maxBodyRows = POST_VIEW_MAX_ROWS - fixedRows;
  let shown = bodyLines;
  let marker = '';
  if (bodyLines.length > maxBodyRows) {
    maxBodyRows -= 1; // the marker takes one row
    shown = bodyLines.slice(bodyLines.length - maxBodyRows);
    marker = `\x1b[1m(continued above)\x1b[0m\x1b[44m\x1b[37m\n`;
  }
  return header + byLine + '\n' + marker + shown.join('\n') + footer;
}
