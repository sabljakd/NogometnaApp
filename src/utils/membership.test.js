// Unit tests for pure helpers in membership.js.
// Firestore access is mocked because jest-environment-jsdom + firebase
// initialization would otherwise try to hit the network.

jest.mock('../firebase', () => ({
  db: {},
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  collection: jest.fn(),
  getDocs: jest.fn(),
  collectionGroup: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  writeBatch: jest.fn(),
  serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP'),
}));

const {
  normalizeEmail,
  memberIdFromEmail,
  isValidEmail,
  claimMembership,
} = require('./membership');

const firebase = require('../firebase');

describe('normalizeEmail', () => {
  test('lowercases and trims', () => {
    expect(normalizeEmail('  Pero@Example.COM ')).toBe('pero@example.com');
  });
  test('returns empty string for falsy', () => {
    expect(normalizeEmail(null)).toBe('');
    expect(normalizeEmail(undefined)).toBe('');
    expect(normalizeEmail('')).toBe('');
  });
  test('returns empty string for non-strings', () => {
    expect(normalizeEmail(123)).toBe('');
    expect(normalizeEmail({})).toBe('');
  });
});

describe('memberIdFromEmail', () => {
  test('keeps @ and .', () => {
    expect(memberIdFromEmail('pero@example.com')).toBe('pero@example.com');
  });
  test('replaces slashes', () => {
    expect(memberIdFromEmail('a/b@x.com')).toBe('a_b@x.com');
  });
  test('normalizes case', () => {
    expect(memberIdFromEmail('PERO@EXAMPLE.COM')).toBe('pero@example.com');
  });
  test('empty for falsy', () => {
    expect(memberIdFromEmail('')).toBe('');
    expect(memberIdFromEmail(null)).toBe('');
  });
});

describe('isValidEmail', () => {
  test('accepts common emails', () => {
    expect(isValidEmail('pero@example.com')).toBe(true);
    expect(isValidEmail('  Ana.Ana+tag@mail.co.uk ')).toBe(true);
  });
  test('rejects malformed', () => {
    expect(isValidEmail('pero')).toBe(false);
    expect(isValidEmail('pero@')).toBe(false);
    expect(isValidEmail('@x.com')).toBe(false);
    expect(isValidEmail('pero@x')).toBe(false);
    expect(isValidEmail('a b@x.com')).toBe(false);
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail(null)).toBe(false);
  });
});

describe('claimMembership', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns empty array for invalid input', async () => {
    await expect(claimMembership('', 'pero@example.com')).resolves.toEqual([]);
    await expect(claimMembership('uid-1', 'not-an-email')).resolves.toEqual([]);
  });

  test('claims all matching shadow members in one batch', async () => {
    const update = jest.fn();
    const commit = jest.fn().mockResolvedValue(undefined);

    firebase.writeBatch.mockReturnValue({ update, commit });
    firebase.getDocs.mockResolvedValue({
      empty: false,
      docs: [
        {
          ref: { path: 'teams/team-a/members/pero@example.com' },
          data: () => ({ claimed: false }),
        },
        {
          ref: { path: 'teams/team-b/members/pero@example.com' },
          data: () => ({ claimed: false }),
        },
      ],
    });

    const claimed = await claimMembership('uid-1', 'Pero@Example.com');

    expect(update).toHaveBeenCalledTimes(2);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(claimed).toEqual([
      { teamId: 'team-a', memberId: 'pero@example.com' },
      { teamId: 'team-b', memberId: 'pero@example.com' },
    ]);
  });
});
