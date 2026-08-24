import { useMemo } from "react";
import { useTheme } from "../theme/ThemeProvider";

export function useChartPalette() {
  const { theme } = useTheme();

  return useMemo(() => {
    const styles = getComputedStyle(document.documentElement);
    const read = (name: string, fallback: string) =>
      styles.getPropertyValue(name).trim() || fallback;

    return {
      grid: read("--line", theme === "dark" ? "#2a3c38" : "#d9d2c3"),
      tick: read("--slate", theme === "dark" ? "#9aaca6" : "#5c6b66"),
      tooltipBg: read("--paper", theme === "dark" ? "#0b1412" : "#faf8f3"),
      tooltipBorder: read("--line", theme === "dark" ? "#2a3c38" : "#d9d2c3"),
      tooltipText: read("--ink", theme === "dark" ? "#f3eee4" : "#0f1c1a"),
      bar: read("--teal", theme === "dark" ? "#2dd4bf" : "#0d9488"),
    };
  }, [theme]);
}
