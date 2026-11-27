/**
 * src/profile/profile.ts: saving, loading and validating the local profile.
 *
 * AsyncStorage talks to the phone's storage, which doesn't exist in Jest, so we
 * use the in-memory mock the library ships for tests. randomUUID is replaced so
 * the generated user_id is predictable.
 */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-crypto', () => ({ randomUUID: () => '11111111-2222-3333-4444-555555555555' }));

import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearProfile,
  createProfile,
  loadProfile,
  parseProfile,
  portfolioId,
  saveProfile,
  STORAGE_KEY,
} from '../src/profile/profile';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('createProfile', () => {
  it('trims the name and generates a user_id', () => {
    const p = createProfile('  Alex  ', 'pm');
    expect(p).toMatchObject({ name: 'Alex', role: 'pm', user_id: '11111111-2222-3333-4444-555555555555' });
    expect(() => new Date(p.created_at).toISOString()).not.toThrow();
  });

  it('refuses an empty name', () => {
    expect(() => createProfile('   ', 'owner')).toThrow('Please enter a name.');
  });
});

describe('save / load / clear', () => {
  it('round-trips a profile through storage', async () => {
    const p = createProfile('Alex', 'pm');
    await saveProfile(p);
    await expect(loadProfile()).resolves.toEqual(p);
  });

  it('returns null when nothing is saved, and after clearing', async () => {
    await expect(loadProfile()).resolves.toBeNull();
    await saveProfile(createProfile('Alex', 'owner'));
    await clearProfile();
    await expect(loadProfile()).resolves.toBeNull();
  });

  it('treats damaged storage as "no profile" instead of crashing', async () => {
    await AsyncStorage.setItem(STORAGE_KEY, '{not json');
    await expect(loadProfile()).resolves.toBeNull();
  });
});

describe('parseProfile', () => {
  const valid = { name: 'Alex', role: 'pm', user_id: 'abc', created_at: '2026-11-26T00:00:00Z' };

  it('accepts a valid profile', () => {
    expect(parseProfile(JSON.stringify(valid))).toEqual(valid);
  });

  it.each([
    ['an unknown role', { ...valid, role: 'admin' }],
    ['the retired Learner role (D14)', { ...valid, role: 'learner' }],
    ['a blank name', { ...valid, name: '  ' }],
    ['a missing user_id', { ...valid, user_id: undefined }],
  ])('rejects %s', (_case, bad) => {
    expect(parseProfile(JSON.stringify(bad))).toBeNull();
  });
});

describe('portfolioId', () => {
  it('is the holdings initials plus the user_id (D11)', () => {
    expect(portfolioId('MMVUCC', createProfile('Alex', 'owner'))).toBe(
      'MMVUCC-11111111-2222-3333-4444-555555555555',
    );
  });
});
