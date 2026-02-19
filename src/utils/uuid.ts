// UUID generation wrapper — uses crypto.randomUUID for offline-safe unique IDs

/**
 * Generate a v4 UUID using the browser's crypto API.
 * Safe for offline use — no server dependency.
 */
export function generateUUID(): string {
  return crypto.randomUUID();
}
