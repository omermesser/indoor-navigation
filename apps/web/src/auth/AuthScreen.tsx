import { useState, type FormEvent } from "react";
import { ActionButton } from "../components/ui/ActionButton";
import { getApiErrorCode } from "../api/client";
import { useAuth } from "./AuthContext";

type Mode = "login" | "register";

const fieldClassName =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

const labelClassName =
  "text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-slate-500";

export const AuthScreen = () => {
  const { login, register } = useAuth();

  const [mode, setMode] = useState<Mode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  const switchMode = (next: Mode) => {
    setMode(next);
    setError("");
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (isRegister && !fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!trimmedEmail) {
      setError("Please enter your email.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }
    if (isRegister && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register(fullName.trim(), trimmedEmail, password);
      } else {
        await login(trimmedEmail, password);
      }
    } catch (err) {
      const code = getApiErrorCode(err);
      if (code === "INVALID_CREDENTIALS") {
        setError("Invalid email or password. Please try again.");
      } else if (code === "EMAIL_ALREADY_EXISTS") {
        setError("An account with this email already exists.");
      } else if (code === "BAD_REQUEST") {
        setError("Please check your details and try again.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl shadow-lg shadow-blue-600/25">
            🧭
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Indoor Navigation
          </h1>
          <p className="mt-1 text-sm text-slate-500">Map editor</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl ring-1 ring-slate-950/5">
          <h2 className="text-lg font-semibold text-slate-900">
            {isRegister ? "Create your account" : "Welcome back"}
          </h2>
          <p className="mt-0.5 mb-5 text-sm text-slate-500">
            {isRegister
              ? "Sign up to start building maps."
              : "Sign in to manage your maps."}
          </p>

          <form className="grid gap-4" onSubmit={handleSubmit} noValidate>
            {isRegister ? (
              <label className="grid gap-1.5">
                <span className={labelClassName}>Full name</span>
                <input
                  className={fieldClassName}
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Ada Lovelace"
                  autoComplete="name"
                />
              </label>
            ) : null}

            <label className="grid gap-1.5">
              <span className={labelClassName}>Email</span>
              <input
                className={fieldClassName}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                autoCapitalize="none"
              />
            </label>

            <label className="grid gap-1.5">
              <span className={labelClassName}>Password</span>
              <input
                className={fieldClassName}
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegister ? "At least 6 characters" : "Your password"}
                autoComplete={isRegister ? "new-password" : "current-password"}
              />
            </label>

            {error ? (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
                <span aria-hidden>⚠</span>
                <span>{error}</span>
              </div>
            ) : null}

            <ActionButton
              type="submit"
              variant="primary"
              size="md"
              className="mt-1 w-full justify-center py-2.5"
              disabled={submitting}
            >
              {submitting
                ? isRegister
                  ? "Creating account..."
                  : "Signing in..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </ActionButton>
          </form>

          <div className="mt-5 text-center text-sm text-slate-500">
            {isRegister ? (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  className="font-semibold text-blue-600 hover:text-blue-700"
                  onClick={() => switchMode("login")}
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  className="font-semibold text-blue-600 hover:text-blue-700"
                  onClick={() => switchMode("register")}
                >
                  Create one
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
