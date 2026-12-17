import Constants from 'expo-constants';
import { z } from 'zod';

const SERVER_PORT = 4000;
const TIMEOUT_MS = 12_000;

/**
 * During development the phone already loads the app from this PC, so the server
 * is at the same address. EXPO_PUBLIC_API_URL overrides it.
 */
function findServer() {
  const fromSettings = process.env.EXPO_PUBLIC_API_URL;
  if (fromSettings) return fromSettings.replace(/\/+$/, '');
  const pc = Constants.expoConfig?.hostUri?.split(':')[0];
  return pc ? `http://${pc}:${SERVER_PORT}` : null;
}

export const serverUrl = findServer();

export class ApiError extends Error {
  constructor(
    /** The HTTP status, or 0 when the server could not be reached. */
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Something went wrong. Please try again.';
}

let signInKey: string | null = null;
let onRejected = () => {};

/** Set by the session. Sent with every request. */
export function setSignInKey(key: string | null) {
  signInKey = key;
}

/** Called when the server no longer accepts the sign-in key. */
export function onSignInRejected(callback: () => void) {
  onRejected = callback;
}

const errorBody = z.object({ error: z.object({ code: z.string(), message: z.string() }) });

type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown };

/** Calls the server and checks that the answer has the expected shape. */
export async function api<T>(path: string, shape: z.ZodType<T>, { method = 'GET', body }: Options = {}): Promise<T> {
  if (!serverUrl) throw new ApiError(0, 'no_server', 'The app does not know where its server is.');

  const key = signInKey;
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (key) headers.Authorization = `Bearer ${key}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let status: number;
  let data: unknown;
  try {
    const response = await fetch(serverUrl + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
    status = response.status;
    const raw = await response.text();
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  } catch {
    throw new ApiError(0, 'offline', "Can't reach the server. Check your internet connection.");
  } finally {
    clearTimeout(timer);
  }

  if (status < 200 || status >= 300) {
    const known = errorBody.safeParse(data);
    // Ignore a late answer to a key that has already been replaced.
    if (known.success && known.data.error.code === 'signed_out' && key && key === signInKey) onRejected();
    if (known.success) throw new ApiError(status, known.data.error.code, known.data.error.message);
    throw new ApiError(status, 'unexpected', 'Something went wrong. Please try again.');
  }
  const answer = shape.safeParse(data);
  if (!answer.success)
    throw new ApiError(status, 'unexpected', 'The server sent an answer the app did not understand.');
  return answer.data;
}
