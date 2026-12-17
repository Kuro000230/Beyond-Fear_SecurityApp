import { z } from 'zod';
import { ApiError } from '../middleware/errors';

export const personName = z
  .string({ error: 'Enter a name.' })
  .trim()
  .min(1, 'Enter a name.')
  .max(60, 'That name is too long.');

export const phoneNumber = z
  .string({ error: 'Enter a phone number.' })
  .transform((value) => value.replace(/[\s().-]/g, ''))
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, 'Enter the phone number with its country code, starting with +.'));

export const emailAddress = z
  .string({ error: 'Enter your email address.' })
  .trim()
  .toLowerCase()
  .max(254, 'Enter a valid email address.')
  .pipe(z.email('Enter a valid email address.'));

/** An id from the address. A badly formed one is treated like one that doesn't exist. */
export function idFrom(value: unknown) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new ApiError(404, 'not_found', 'Not found.');
  return id.data;
}

export const latitude = z.number().min(-90).max(90);
export const longitude = z.number().min(-180).max(180);

export const locationInput = z.object({
  lat: latitude,
  lng: longitude,
  accuracy: z.number().nonnegative().nullable(),
  /** How old the reading is. An age still works when the phone's clock is wrong. */
  ageSeconds: z.number().nonnegative().max(86_400),
});

export const measuredAt = (ageSeconds: number) => new Date(Date.now() - ageSeconds * 1000);
