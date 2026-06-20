import type { CookieOptions, Response } from "express";
import { config } from "../config.js";

export const AUTH_COOKIE_NAME = "indoor_auth";

// Shared attributes. clearCookie must use the same path/sameSite/secure
// (everything except maxAge) or the browser won't remove the cookie.
const baseOptions: CookieOptions = {
  httpOnly: true,
  path: "/",
  sameSite: config.cookieSameSite,
  secure: config.cookieSecure,
};

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...baseOptions,
    maxAge: config.cookieMaxAgeMs,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(AUTH_COOKIE_NAME, baseOptions);
}
