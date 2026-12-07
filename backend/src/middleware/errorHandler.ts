import { NextFunction, Request, Response } from 'express';

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('Unhandled API error:', err);

  const message =
    err instanceof Error && err.message.includes('Local PostgreSQL')
      ? err.message
      : 'An unexpected server error occurred. Please try again.';

  res.status(500).json({ error: message });
}
