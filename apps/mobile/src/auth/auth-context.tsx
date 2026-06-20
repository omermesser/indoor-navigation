import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { AuthUser } from "@indoor/map-types";
import {
  fetchMe,
  loginUser,
  registerUser,
  setAuthToken,
} from "@/src/api/maps-client";
import { clearSession, loadSession, saveSession } from "./auth-storage";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  status: "loading",
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  // Bumped on every explicit auth action (sign in/up/out) so a slow boot /me
  // that resolves afterwards can't resurrect or override the newer auth state.
  const authGenRef = useRef(0);

  // Restore the session on boot. A stored token is trusted optimistically (so
  // the app works offline); /me runs in the background and only signs the user
  // out on an explicit 401 — never on a network error.
  useEffect(() => {
    let cancelled = false;
    const gen = authGenRef.current;
    // Bail if the provider unmounted, or an explicit auth action happened while
    // a request was in flight — otherwise a late /me could clobber newer state
    // (e.g. re-persist a session the user just logged out of).
    const isStale = () => cancelled || authGenRef.current !== gen;

    (async () => {
      const session = await loadSession();
      if (isStale()) return;

      if (!session) {
        setStatus("unauthenticated");
        return;
      }

      setAuthToken(session.token);
      setUser(session.user);
      setStatus("authenticated");

      try {
        const { user: freshUser } = await fetchMe();
        if (isStale()) return;
        setUser(freshUser);
        await saveSession(session.token, freshUser);
      } catch (err) {
        if (isStale()) return;
        const code = (err as { code?: string })?.code;
        if (code === "UNAUTHORIZED") {
          setAuthToken(null);
          await clearSession();
          setUser(null);
          setStatus("unauthenticated");
        }
        // Network/other errors: keep the user logged in (offline-friendly).
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const { user: nextUser, token } = await loginUser({ email, password });
    authGenRef.current += 1;
    await saveSession(token, nextUser);
    setAuthToken(token);
    setUser(nextUser);
    setStatus("authenticated");
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    const { user: nextUser, token } = await registerUser({
      fullName,
      email,
      password,
    });
    authGenRef.current += 1;
    await saveSession(token, nextUser);
    setAuthToken(token);
    setUser(nextUser);
    setStatus("authenticated");
  };

  const signOut = async () => {
    authGenRef.current += 1;
    setAuthToken(null);
    await clearSession();
    setUser(null);
    setStatus("unauthenticated");
  };

  return (
    <AuthContext.Provider value={{ user, status, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
