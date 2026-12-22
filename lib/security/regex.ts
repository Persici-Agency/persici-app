const REGEX_META_CHARS = /[.*+?^${}()|[\]\\]/g;

/**
 * Escapes untrusted user input for safe literal usage in RegExp or MongoDB $regex queries.
 */
export function escapeRegex(input: string, maxLength = 100): string {
  return input.trim().slice(0, maxLength).replace(REGEX_META_CHARS, '\\$&');
}
