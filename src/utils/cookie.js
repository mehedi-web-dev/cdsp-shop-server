const DEFAULT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function getAuthCookieName() {
  return process.env.COOKIE_NAME || 'cdsp_token';
}

/**
 * Parses JWT-style duration strings (e.g. '7d', '24h', '30m', '60s') into milliseconds.
 */
export function parseDurationToMs(duration) {
  if (typeof duration === 'number' && Number.isFinite(duration)) {
    return duration * 1000;
  }
  if (typeof duration !== 'string') {
    return DEFAULT_MAX_AGE_MS;
  }

  const trimmed = duration.trim();
  const match = /^(\d+)(ms|s|m|h|d)?$/i.exec(trimmed);
  if (!match) {
    return DEFAULT_MAX_AGE_MS;
  }

  const value = Number(match[1]);
  const unit = (match[2] || 's').toLowerCase();

  switch (unit) {
    case 'ms':
      return value;
    case 's':
      return value * 1000;
    case 'm':
      return value * 60 * 1000;
    case 'h':
      return value * 60 * 60 * 1000;
    case 'd':
      return value * 24 * 60 * 60 * 1000;
    default:
      return DEFAULT_MAX_AGE_MS;
  }
}

export function getAuthCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: process.env.COOKIE_SAME_SITE || (isProduction ? 'none' : 'lax'),
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  const maxAge = parseDurationToMs(process.env.JWT_EXPIRES_IN || '7d');
  res.cookie(getAuthCookieName(), token, {
    ...getAuthCookieOptions(),
    maxAge,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(getAuthCookieName(), getAuthCookieOptions());
}
