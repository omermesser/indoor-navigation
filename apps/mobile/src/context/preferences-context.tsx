import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "user_preferences";

export type MobilityMode = "none" | "prefer_elevators" | "elevators_only" | "prefer_stairs";
export type AppTheme = "light" | "dark" | "system";

interface Preferences {
  mobilityMode: MobilityMode;
  theme: AppTheme;
  showOtherBuildingRecents: boolean;
}

const DEFAULTS: Preferences = {
  mobilityMode: "none",
  theme: "system",
  showOtherBuildingRecents: true,
};

interface PreferencesContextValue {
  prefs: Preferences;
  loaded: boolean;
  update: (patch: Partial<Preferences>) => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  prefs: DEFAULTS,
  loaded: false,
  update: () => {},
});

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Preferences>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setPrefs({ ...DEFAULTS, ...(JSON.parse(raw) as Partial<Preferences>) });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const update = useCallback((patch: Partial<Preferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <PreferencesContext.Provider value={{ prefs, loaded, update }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
