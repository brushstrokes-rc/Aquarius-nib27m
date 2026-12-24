import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getTheme } from "./themeRegistry";
export { THEMES } from "./themeRegistry";
const Ctx = createContext({ theme: "minimal", setTheme: (_: string) => {} });
const load = () => { try { return getTheme(localStorage.getItem("ahsp-theme") ?? "").id; } catch { return "minimal"; } };
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(load);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("ahsp-theme", theme); } catch { /* theme just won't persist */ }
  }, [theme]);
  return <Ctx.Provider value={{ theme, setTheme }}>{children}</Ctx.Provider>;
}
export const useTheme = () => useContext(Ctx);
