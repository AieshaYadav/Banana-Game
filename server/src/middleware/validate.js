// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { AppError } from '../errors.js';

// Validates and REPLACES req[source] with the cleaned data (unknown fields are dropped).
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const parsed = schema.safeParse(req[source]);
  if (!parsed.success) {
    return next(new AppError(400, parsed.error.issues[0]?.message || 'Invalid input.'));
  }
  req[source] = parsed.data;
  next();
};
