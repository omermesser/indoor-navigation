import { useEffect, useState, type ReactNode } from "react";
import type { AuthUser } from "@indoor/map-types";
import { api } from "../api/client";
import { AuthContext, type AuthStatus } from "./AuthContext";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  // On boot, validate the httpOnly auth cookie via /me (the cookie is sent
  // automatically). JS can't read the cookie, so /me is the source of truth.
  useEffect(() => {
    let cancelled = false;

    api
      .fetchMe()
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        setStatus("authenticated");
      })
      .catch(() => {
        if (cancelled) return;
        setUser(null);
        setStatus("unauthenticated");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email: string, password: string) => {
    const { user: nextUser } = await api.login({ email, password });
    setUser(nextUser);
    setStatus("authenticated");
  };

  const register = async (
    fullName: string,
    email: string,
    password: string,
  ) => {
    const { user: nextUser } = await api.register({
      fullName,
      email,
      password,
    });
    setUser(nextUser);
    setStatus("authenticated");
  };

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser(null);
      setStatus("unauthenticated");
    }
  };

  return (
    <AuthContext.Provider value={{ user, status, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
