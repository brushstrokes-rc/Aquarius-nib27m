import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
export const THEMES = [{ id: "minimal", name: "Minimal" }, { id: "night", name: "Night" }];
const Ctx = createContext({ theme: "minimal", setTheme: (_: string) => {} });
const load = () => { try { return localStorage.getItem("ahsp-theme") ?? "minimal"; } catch { return "minimal"; } };
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(load);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("ahsp-theme", theme); } catch { /* theme just won't persist */ }
  }, [theme]);
  return <Ctx.Provider value={{ theme, setTheme }}>{children}</Ctx.Provider>;
}
export const useTheme = () => useContext(Ctx);
