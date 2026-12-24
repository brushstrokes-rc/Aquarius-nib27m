import { createContext, useContext, useState, type ReactNode } from "react";
import { today } from "../utils/dates";
const Ctx = createContext({ date: today(), setDate: (_: string) => {} });
export function DateProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState(today);
  return <Ctx.Provider value={{ date, setDate }}>{children}</Ctx.Provider>;
}
export const useSelectedDate = () => useContext(Ctx);
