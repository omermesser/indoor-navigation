import type { Request, Response } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { badRequest, conflict, unauthorized } from "../errors.js";
import { UserModel } from "../models/user.js";
import { signAuthToken } from "../lib/jwt.js";
import { setAuthCookie, clearAuthCookie } from "../lib/auth-cookie.js";
import type { AuthResponse, MeResponse } from "@indoor/map-types";

const RegisterSchema = z.object({
  fullName: z.string().min(1),
  email:    z.string().email(),
  password: z.string().min(6),
});

const LoginSchema = z.object({
  email:    z.string().email(),
  password: z.string().min(1),
});

export const register = async (
  req: Request,
  res: Response<AuthResponse>,
): Promise<void> => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

  const { fullName, email, password } = parsed.data!;
  const normalizedEmail = email.toLowerCase();

  if (await UserModel.findOne({ email: normalizedEmail }))
    conflict("EMAIL_ALREADY_EXISTS", "An account with this email already exists.");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await UserModel.create({ fullName, email: normalizedEmail, passwordHash });

  const token = signAuthToken(user.id);
  setAuthCookie(res, token);
  res.status(201).json({
    user: { id: user.id, email: user.email, fullName: user.fullName },
    token,
  });
};

const ChangePasswordSchema = z.object({
  userId:          z.string().min(1),
  currentPassword: z.string().min(1),
  newPassword:     z.string().min(6),
});

export const changePassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const parsed = ChangePasswordSchema.safeParse(req.body);
  if (!parsed.success) badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

  const { userId, currentPassword, newPassword } = parsed.data!;
  const user = await UserModel.findById(userId);

  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash)))
    unauthorized("INVALID_CREDENTIALS", "Current password is incorrect.");

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.json({ success: true });
};

export const login = async (
  req: Request,
  res: Response<AuthResponse>,
): Promise<void> => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) badRequest(parsed.error.issues[0]?.message ?? "Invalid input");

  const { email, password } = parsed.data!;
  const user = await UserModel.findOne({ email: email.toLowerCase() });

  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    unauthorized("INVALID_CREDENTIALS", "Invalid credentials.");

  const token = signAuthToken(user!.id);
  setAuthCookie(res, token);
  res.json({
    user: { id: user!.id, email: user!.email, fullName: user!.fullName },
    token,
  });
};

export const me = async (
  req: Request,
  res: Response<MeResponse>,
): Promise<void> => {
  res.json({ user: req.user! });
};

export const logout = (_req: Request, res: Response): void => {
  clearAuthCookie(res);
  res.status(204).end();
};
