// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
    this.expose = true; // safe to show to the user
  }
}

// Express 4 does not catch rejected promises by itself.
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
