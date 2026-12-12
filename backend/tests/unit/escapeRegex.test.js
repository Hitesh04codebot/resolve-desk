// Unit tests for regex escaping utility.
// Ensures special regex characters are treated literally.
const escapeRegex = require('../../src/utils/escapeRegex');

describe('escapeRegex', () => {
  test('escapes special regex characters', () => {
    expect(escapeRegex('.*')).toBe('\\.\\*');
    expect(escapeRegex('vpn (error)')).toBe('vpn \\(error\\)');
  });
});
