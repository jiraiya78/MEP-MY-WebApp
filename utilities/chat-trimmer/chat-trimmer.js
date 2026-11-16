/**
 * Chat Trimmer — strip WhatsApp export headers from each line.
 * Format: [time, date] Sender Name: message
 */

/** WhatsApp line: […] Name: message (message may contain colons) */
const WHATSAPP_LINE =
  /^\u200e?\[([^\]]+)\]\s+([^:]+):\s(.*)$/;

/**
 * Trim one line; non-matching lines are returned unchanged.
 * @param {string} line
 */
export function trimChatLine(line) {
  const m = line.match(WHATSAPP_LINE);
  if (!m) return line;
  return m[3];
}

/**
 * @param {string} text
 * @returns {{ output: string, trimmed: number, total: number, unchanged: number }}
 */
export function trimChat(text) {
  const raw = String(text ?? '');
  if (!raw) {
    return { output: '', trimmed: 0, total: 0, unchanged: 0 };
  }

  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  let trimmed = 0;
  let unchanged = 0;

  const out = lines.map((line) => {
    if (!line.trim()) return line;
    const m = line.match(WHATSAPP_LINE);
    if (m) {
      trimmed += 1;
      return m[3];
    }
    unchanged += 1;
    return line;
  });

  return {
    output: out.join('\n'),
    trimmed,
    total: lines.length,
    unchanged,
  };
}
