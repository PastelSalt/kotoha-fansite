import { HttpError, sendError } from '../../lib/http.js';

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export function methodNotAllowed(allowed) {
  return (_req, res) => {
    res.setHeader('Allow', allowed.join(', '));
    sendError(res, 405, 'METHOD_NOT_ALLOWED', `Use ${allowed.join(' or ')}`);
  };
}

export function errorHandler(err, _req, res, _next) {
  if (res.headersSent) return;
  if (err instanceof HttpError) {
    return sendError(res, err.status, err.code, err.message, err.fields);
  }
  if (err?.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON');
  }
  if (err?.type === 'entity.too.large') {
    return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  console.error('[api] unexpected error:', err);
  return sendError(res, 500, 'SERVER_ERROR', 'Something went wrong');
}
