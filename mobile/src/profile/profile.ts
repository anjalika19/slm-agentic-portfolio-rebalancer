/**
 * The local profile (PRD D7, D11): a name, a user type and a user_id, saved on
 * the device with AsyncStorage. No password and no server; user types are
 * views, not permissions (PRD 9.9).
 *
 * Everything here is plain functions (no React), so it is easy to unit-test.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';

/**
 * Two user types (D14: the Learner was dropped; its explainers became
 * "How it works", available to everyone). A profile saved with an old role
 * fails validation and the user simply goes through setup again.
 */
export type Role = 'owner' | 'pm';

export interface Profile {
  name: string;
  role: Role;
  user_id: string; // from expo-crypto's randomUUID() (approved)
  created_at: string; // ISO timestamp
}

/** Shown during setup and in Profile (approved wording). Order = display order. */
export const ROLES: Record<Role, { title: string; description: string }> = {
  owner: {
    title: 'Portfolio owner',
    description: "These are your stocks and your money. Each month we'll tell you what to do with them.",
  },
  pm: {
    title: 'Portfolio manager',
    description:
      "You manage someone else's money. We'll show you all the evidence behind each recommendation, " +
      'and you can tell us when you disagree.',
  },
};

export const ROLE_ORDER: Role[] = ['owner', 'pm'];

/** The AsyncStorage key (PRD 7.4). */
export const STORAGE_KEY = 'profile';

function isRole(value: unknown): value is Role {
  return value === 'owner' || value === 'pm';
}

/**
 * Turn the stored text back into a Profile, or null if it's missing or damaged.
 * Data on a device can be anything (an old app version, a crash mid-write), so
 * we check every field instead of trusting it.
 */
export function parseProfile(raw: string | null): Profile | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    if (
      typeof p?.name === 'string' && p.name.trim() &&
      isRole(p.role) &&
      typeof p.user_id === 'string' && p.user_id &&
      typeof p.created_at === 'string'
    ) {
      return { name: p.name, role: p.role, user_id: p.user_id, created_at: p.created_at };
    }
    return null;
  } catch {
    return null; // not valid JSON
  }
}

export function createProfile(name: string, role: Role): Profile {
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Please enter a name.');
  return { name: trimmed, role, user_id: randomUUID(), created_at: new Date().toISOString() };
}

export async function loadProfile(): Promise<Profile | null> {
  return parseProfile(await AsyncStorage.getItem(STORAGE_KEY));
}

export async function saveProfile(profile: Profile): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export async function clearProfile(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

/** D11: initials of the holdings + user_id. Computed, never stored, so it can't drift. */
export function portfolioId(initials: string, profile: Profile): string {
  return `${initials}-${profile.user_id}`;
}
