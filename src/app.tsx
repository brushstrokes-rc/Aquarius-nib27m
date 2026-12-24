import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import Card from "./components/common/Card";
import { DateProvider } from "./hooks/useSelectedDate";
import Activity from "./pages/activity/Activity";
import Records from "./pages/activity/Records";
import Health from "./pages/health/Health";
import LogPage from "./pages/health/LogPage";
import Study from "./pages/study/Study";
import Subjects from "./pages/study/Subjects";
import Plan from "./pages/plan/Plan";
import Daily from "./pages/Daily";
import Home from "./pages/Home";
import { TrackerProvider } from "./hooks/useTracker";
import Settings from "./pages/Settings";
import { ThemeProvider } from "./themes/ThemeProvider";
const LATER = [
  ["analytics", "Analytics", 7]] as const;
export default function App() {
  return (
    <ThemeProvider><DateProvider><TrackerProvider><BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="daily" element={<Daily />} />
          <Route path="activity" element={<Activity />} />
          <Route path="activity/:kind" element={<Records />} />
          <Route path="health" element={<Health />} />
          <Route path="health/:kind" element={<LogPage />} />
          <Route path="study" element={<Study />} />
          <Route path="study/subjects" element={<Subjects />} />
          <Route path="plan" element={<Plan />} />
          <Route path="plan/:kind" element={<LogPage />} />
          <Route path="settings" element={<Settings />} />
          {LATER.map(([path, name, phase]) =>
            <Route key={path} path={path} element={<Card title={name}><p>This page is built in Phase {phase}.</p></Card>} />)}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter></TrackerProvider></DateProvider></ThemeProvider>
  );
}
