/**
 * Shares the profile with every screen (PRD TR-7: a React Context, no state library).
 *
 * A Context is React's way to pass a value deep into the component tree without
 * threading it through every component's props. <ProfileProvider> sits at the top
 * of the app (src/app/_layout.tsx); any screen below can call useProfile().
 */
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  clearProfile,
  createProfile,
  loadProfile,
  saveProfile,
  type Profile,
  type Role,
} from './profile';

interface ProfileContextValue {
  /** 'loading' until the saved profile has been read from the device. */
  status: 'loading' | 'ready';
  profile: Profile | null;
  signIn: (name: string, role: Role) => Promise<void>;
  setRole: (role: Role) => Promise<void>;
  signOut: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [profile, setProfile] = useState<Profile | null>(null);

  // Read the saved profile once, when the app starts.
  useEffect(() => {
    let cancelled = false;
    loadProfile()
      .catch((error) => {
        console.warn('Could not read the saved profile; starting fresh.', error);
        return null;
      })
      .then((saved) => {
        if (cancelled) return;
        setProfile(saved);
        setStatus('ready');
      });
    return () => {
      cancelled = true; // the component went away before loading finished
    };
  }, []);

  // Save first, then update the screen, so what you see is always what's stored.
  const signIn = useCallback(async (name: string, role: Role) => {
    const created = createProfile(name, role);
    await saveProfile(created);
    setProfile(created);
  }, []);

  const setRole = useCallback(
    async (role: Role) => {
      if (!profile || profile.role === role) return;
      const updated = { ...profile, role };
      await saveProfile(updated);
      setProfile(updated);
    },
    [profile],
  );

  const signOut = useCallback(async () => {
    await clearProfile();
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({ status, profile, signIn, setRole, signOut }),
    [status, profile, signIn, setRole, signOut],
  );

  return <ProfileContext value={value}>{children}</ProfileContext>;
}

/** Read the profile and its actions from any screen. */
export function useProfile(): ProfileContextValue {
  const value = use(ProfileContext); // React 19: use() also reads a Context
  if (!value) throw new Error('useProfile() must be used inside <ProfileProvider>.');
  return value;
}

/** For screens that only render when signed in (guarded by Stack.Protected). */
export function useSignedInProfile(): Profile {
  const { profile } = useProfile();
  if (!profile) throw new Error('This screen needs a profile, but none is signed in.');
  return profile;
}
