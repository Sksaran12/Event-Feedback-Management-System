import type { NextFunction, Request, Response } from 'express';
import type { NodeEnvironment } from '../routes/feedback.js';

export interface SecurityHeadersOptions {
  /** Development allows Vite HMR websocket connections; production does not. */
  readonly nodeEnv?: NodeEnvironment;
}

function contentSecurityPolicy(nodeEnv: NodeEnvironment): string {
  // Inline styles are required by CSS custom properties set on DOM elements
  // (pointer spotlight, reveal delay, blur-in word stagger). No inline scripts.
  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    nodeEnv === 'development' ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
  ];
  return directives.join('; ');
}

/**
 * Applies a conservative baseline of HTTP response headers to every response,
 * including static web assets and canonical error envelopes. HSTS is emitted
 * only for connections Express considers secure (HTTPS/TLS termination).
 */
export function securityHeadersMiddleware(options: SecurityHeadersOptions = {}) {
  const csp = contentSecurityPolicy(options.nodeEnv ?? 'development');
  return (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', csp);
    if (req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  };
}
