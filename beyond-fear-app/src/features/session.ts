import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import { create } from 'zustand';
import { api, onSignInRejected, setSignInKey } from '@/lib/api';
import { queryClient } from '@/lib/query';

const STORE_KEY = 'session';

const userShape = z.object({ id: z.string(), name: z.string(), email: z.string(), phone: z.string() });
type User = z.infer<typeof userShape>;

const sessionShape = z.object({ token: z.string(), user: userShape });
type Session = z.infer<typeof sessionShape>;

type SessionState = { status: 'loading' | 'signedOut' } | { status: 'signedIn'; user: User };

export const useSession = create<SessionState>(() => ({ status: 'loading' }));

/** Kept in memory too, so saving a profile change never depends on reading storage. */
let current: Session | null = null;

async function save(session: Session) {
  current = session;
  try {
    await SecureStore.setItemAsync(STORE_KEY, JSON.stringify(session));
  } catch (error) {
    // Still signed in for now. They will need to log in again after closing the app.
    console.warn('Could not save the sign-in on this phone', error);
  }
}

async function begin(session: Session) {
  // Never show one person's data to the next person who logs in on this phone.
  queryClient.clear();
  setSignInKey(session.token);
  useSession.setState({ status: 'signedIn', user: session.user });
  await save(session);
}

async function end() {
  current = null;
  setSignInKey(null);
  useSession.setState({ status: 'signedOut' });
  queryClient.clear();
  await SecureStore.deleteItemAsync(STORE_KEY).catch(() => {});
}

onSignInRejected(() => void end());

/** Signs the user back in when the app opens. Works without internet. */
export async function restoreSession() {
  let saved: z.ZodSafeParseResult<Session> | undefined;
  try {
    saved = sessionShape.safeParse(JSON.parse((await SecureStore.getItemAsync(STORE_KEY)) ?? 'null'));
  } catch {
    // The saved value can't be read, so ask them to log in.
  }
  if (!saved?.success) return end();
  current = saved.data;
  setSignInKey(current.token);
  useSession.setState({ status: 'signedIn', user: current.user });
}

export const register = async (details: { name: string; email: string; phone: string; password: string }) =>
  begin(await api('/auth/register', sessionShape, { method: 'POST', body: details }));

export const login = async (details: { email: string; password: string }) =>
  begin(await api('/auth/login', sessionShape, { method: 'POST', body: details }));

export async function logout() {
  // If this fails, the phone still forgets the key, so it can't be used from here again.
  await api('/auth/logout', z.unknown(), { method: 'POST' }).catch(() => {});
  await end();
}

export async function updateProfile(changes: { name: string; phone: string }) {
  const user = await api('/me', userShape, { method: 'PATCH', body: changes });
  if (!current) return;
  useSession.setState({ status: 'signedIn', user });
  await save({ ...current, user });
}

/** The signed-in user, or null for a moment while logging out. */
export const useUser = () => useSession((state) => (state.status === 'signedIn' ? state.user : null));
