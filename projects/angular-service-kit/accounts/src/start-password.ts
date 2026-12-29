const LENGTH = 16;
/** 32, without any that is easily taken for another, such as 0 and O or 1, l and I. */
const CHARACTERS = 'abcdefghjkmnpqrstuvwxyz23456789+';

/** A random password for somebody to sign in with once, easy to read out and to type. */
export function createStartPassword(): string {
  // 256 is a multiple of the number of characters, so each is equally likely.
  return Array.from(
    crypto.getRandomValues(new Uint8Array(LENGTH)),
    (value) => CHARACTERS[value % CHARACTERS.length],
  ).join('');
}
