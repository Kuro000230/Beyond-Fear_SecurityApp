import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

const KEY_BYTES = 32;
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

function derive(password: string, salt: Buffer, options: ScryptOptions) {
  return new Promise<Buffer>((resolve, reject) => {
    // normalize(): the same accented letter can be typed in two ways on different phones.
    scrypt(password.normalize('NFKC'), salt, KEY_BYTES, options, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, COST);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join('$');
}

const unusedHash = hashPassword(randomBytes(16).toString('hex'));

/** Takes as long for an unknown account as for a real one, so timing reveals nothing. */
export async function passwordMatches(password: string, storedHash: string | undefined) {
  const [, N, r, p, salt, key] = (storedHash ?? (await unusedHash)).split('$');
  const expected = Buffer.from(key ?? '', 'base64');
  const actual = await derive(password, Buffer.from(salt ?? '', 'base64'), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: COST.maxmem,
  });
  return expected.length === actual.length && timingSafeEqual(expected, actual) && storedHash !== undefined;
}

/** For long random values only. Passwords need hashPassword. */
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export const newSessionToken = () => randomBytes(32).toString('base64url');

// Leaves out letters and digits that look alike, such as O and 0.
const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** A code that is easy to read aloud, such as ABCD-2345. */
export function newInviteCode() {
  const letters = Array.from({ length: 8 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
  return `${letters.slice(0, 4)}-${letters.slice(4)}`;
}

/** Ignores capitals, spaces and dashes, so a code works however it is typed. */
export const hashInviteCode = (code: string) => sha256(code.toUpperCase().replace(/[^A-Z0-9]/g, ''));
