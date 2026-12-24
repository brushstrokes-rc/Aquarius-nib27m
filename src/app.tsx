import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import Card from "./components/common/Card";
import { DateProvider } from "./hooks/useSelectedDate";
import Home from "./pages/Home";
import Settings from "./pages/Settings";
import { ThemeProvider } from "./themes/ThemeProvider";
const LATER = [["daily", "Daily Tasks", 2], ["activity", "Activity", 3], ["health", "Health", 4],
  ["study", "Study", 5], ["plan", "Plan", 6], ["analytics", "Analytics", 7]] as const;
export default function App() {
  return (
    <ThemeProvider><DateProvider><BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="settings" element={<Settings />} />
          {LATER.map(([path, name, phase]) =>
            <Route key={path} path={path} element={<Card title={name}><p>This page is built in Phase {phase}.</p></Card>} />)}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter></DateProvider></ThemeProvider>
  );
}
