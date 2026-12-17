import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';

/** An error whose message is safe and useful to show in the app. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const notFound: RequestHandler = () => {
  throw new ApiError(404, 'not_found', 'Not found.');
};

export const handleErrors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);

  if (error instanceof ApiError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  if (error instanceof ZodError) {
    const message = error.issues[0]?.message ?? 'Check what you entered.';
    res.status(400).json({ error: { code: 'invalid_input', message } });
    return;
  }
  // Errors from express.json(), such as broken JSON or a body that is too large.
  if (typeof error?.type === 'string' && error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ error: { code: 'invalid_input', message: 'The request could not be read.' } });
    return;
  }

  console.error(error);
  res.status(500).json({ error: { code: 'server_error', message: 'Something went wrong. Please try again.' } });
};
