import { useCallback, useEffect, useState } from "react";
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
  showOtherBuildingRecents: false,
};

export function usePreferences() {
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

  return { prefs, loaded, update };
}
