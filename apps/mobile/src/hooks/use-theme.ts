import { useColorScheme } from "@/hooks/use-color-scheme";
import { usePreferences } from "./use-preferences";

export type ColorScheme = "light" | "dark";

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentBg: string;
  inputBg: string;
  inputBorder: string;
  placeholder: string;
  iconMuted: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
}

const LIGHT: ThemeColors = {
  bg:            "#f5faf9",
  surface:       "#ffffff",
  surfaceAlt:    "#e6f7f3",
  border:        "#c3e8e0",
  borderSubtle:  "#e8eef4",
  text:          "#0a3d30",
  textSecondary: "#4a7068",
  textMuted:     "#74b5a5",
  accent:        "#1cb89a",
  accentBg:      "#e6f7f3",
  inputBg:       "#f7fafc",
  inputBorder:   "#e8eef4",
  placeholder:   "#b0bec5",
  iconMuted:     "#74b5a5",
  danger:        "#c0392b",
  dangerBg:      "#fff0f0",
  dangerBorder:  "#f5c6c6",
};

const DARK: ThemeColors = {
  bg:            "#0d1a16",
  surface:       "#162320",
  surfaceAlt:    "#0d2520",
  border:        "#2a4038",
  borderSubtle:  "#1c2e28",
  text:          "#e2f0ec",
  textSecondary: "#7ab5a5",
  textMuted:     "#4d8070",
  accent:        "#1cb89a",
  accentBg:      "#0d2520",
  inputBg:       "#1a2d28",
  inputBorder:   "#2a4038",
  placeholder:   "#4d7a6e",
  iconMuted:     "#4d8070",
  danger:        "#e74c3c",
  dangerBg:      "#2a1515",
  dangerBorder:  "#4a2525",
};

export function useTheme(): { scheme: ColorScheme; colors: ThemeColors } {
  const osScheme = useColorScheme();
  const { prefs } = usePreferences();

  const scheme: ColorScheme =
    prefs.theme === "dark"  ? "dark"  :
    prefs.theme === "light" ? "light" :
    osScheme === "dark"     ? "dark"  : "light";

  return { scheme, colors: scheme === "dark" ? DARK : LIGHT };
}
