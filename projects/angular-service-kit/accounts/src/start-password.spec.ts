import { describe, expect, it } from 'vitest';
import { createStartPassword } from './start-password';

const COUNT = 1000;
const AT_LEAST_12_CLEAR_CHARACTERS = /^[^0O1lI\s]{12,}$/;

describe('Start password', () => {
  it('015 TC-004: 1,000 of them are long enough, easy to read and all different', () => {
    // when
    const passwords = Array.from({ length: COUNT }, createStartPassword);

    // then
    expect(passwords.filter((one) => !AT_LEAST_12_CLEAR_CHARACTERS.test(one))).toEqual([]);
    expect(new Set(passwords).size).toBe(COUNT);
  });
});
