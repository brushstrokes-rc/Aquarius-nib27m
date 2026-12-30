import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getTheme } from "./themeRegistry";
export { THEMES } from "./themeRegistry";
const Ctx = createContext({ theme: "minimal", setTheme: (_: string) => {} });
// Neon is applied once to everyone; after that the chosen theme is kept.
const load = () => {
  try {
    if (!localStorage.getItem("xyron-neon")) { localStorage.setItem("xyron-neon", "1"); return "neon"; }
    return getTheme(localStorage.getItem("ahsp-theme") ?? "").id;
  } catch { return "neon"; }
};
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(load);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    // Android paints the status bar with this, so it matches the theme's top bar
    const bar = getComputedStyle(document.documentElement).getPropertyValue("--panel").trim();
    if (bar) document.querySelector('meta[name="theme-color"]')?.setAttribute("content", bar);
    try { localStorage.setItem("ahsp-theme", theme); } catch { /* theme just won't persist */ }
  }, [theme]);
  return <Ctx.Provider value={{ theme, setTheme }}>{children}</Ctx.Provider>;
}
export const useTheme = () => useContext(Ctx);
