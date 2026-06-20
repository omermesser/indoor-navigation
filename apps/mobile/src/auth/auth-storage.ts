import * as SecureStore from "expo-secure-store";
import type { AuthUser } from "@indoor/map-types";

// Stored in the device keychain/keystore (encrypted at rest) — not AsyncStorage.
const TOKEN_KEY = "indoor.auth.token";
const USER_KEY = "indoor.auth.user";

export interface StoredSession {
  token: string;
  user: AuthUser;
}

export async function loadSession(): Promise<StoredSession | null> {
  const [token, userJson] = await Promise.all([
    SecureStore.getItemAsync(TOKEN_KEY),
    SecureStore.getItemAsync(USER_KEY),
  ]);
  if (!token || !userJson) return null;
  try {
    return { token, user: JSON.parse(userJson) as AuthUser };
  } catch {
    return null;
  }
}

export async function saveSession(token: string, user: AuthUser): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(TOKEN_KEY, token),
    SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
  ]);
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_KEY),
  ]);
}
