import type { Request, Response, NextFunction } from "express";
import { unauthorized } from "../errors.js";
import { verifyAuthToken } from "../lib/jwt.js";
import { UserModel } from "../models/user.js";
import { AUTH_COOKIE_NAME } from "../lib/auth-cookie.js";

// Web sends the token via the httpOnly cookie; mobile/native clients send it
// as `Authorization: Bearer <token>`. Prefer the cookie, fall back to the header.
function extractToken(req: Request): string | undefined {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (cookieToken) return cookieToken;
  const [scheme, headerToken] = (req.headers.authorization ?? "").split(" ");
  return scheme === "Bearer" ? headerToken : undefined;
}

/**
 * Verifies the auth token (cookie or Bearer header), loads the matching user,
 * and attaches it to `req.user`. Throws a 401 if the token is missing, invalid,
 * expired, or the user no longer exists.
 *
 * Reused as-is by later steps to protect map routes (per-user ownership).
 */
export const requireAuth = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  const token = extractToken(req);
  if (!token) {
    unauthorized("UNAUTHORIZED", "Authentication required.");
  }

  let sub!: string;
  try {
    ({ sub } = verifyAuthToken(token));
  } catch {
    unauthorized("UNAUTHORIZED", "Invalid or expired session.");
  }

  const user = await UserModel.findById(sub);
  if (!user) {
    unauthorized("UNAUTHORIZED", "Authentication required.");
  }

  req.user = { id: user!.id, email: user!.email, fullName: user!.fullName };
  next();
};
