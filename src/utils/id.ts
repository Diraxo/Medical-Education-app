/**
 * RFC 4122 v4 UUID generator. Hermes has no `crypto.randomUUID`/
 * `crypto.getRandomValues` global, so this uses `Math.random` — fine for a
 * client-generated primary key that only needs to look like a uuid to
 * Postgres and be unique per device, not to be cryptographically
 * unpredictable.
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}
