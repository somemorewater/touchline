/**
 * Player-name matching shared by every search interface.
 *
 * Case-insensitive, partial, and whitespace-tolerant: the query is trimmed and
 * split into tokens, and every token must appear somewhere in the full name.
 * This makes "john", "doe", "john doe", "JOHN DOE" and "  john   doe  " all
 * resolve to the same player.
 */
export function playerSearchTokens(value: string): string[] {
  return value.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

export function matchesPlayerName(fullName: string, query: string): boolean {
  const tokens = playerSearchTokens(query);
  if (tokens.length === 0) return true;
  const haystack = fullName.toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}