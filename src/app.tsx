import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell";
import { DateProvider } from "./hooks/useSelectedDate";
import Activity from "./pages/activity/Activity";
import Records from "./pages/activity/Records";
import Health from "./pages/health/Health";
import LogPage from "./pages/health/LogPage";
import { AddWorkout, WorkoutDashboard } from "./pages/health/Workout";
import Study from "./pages/study/Study";
import Subjects from "./pages/study/Subjects";
import Plan from "./pages/plan/Plan";
import Analytics from "./pages/analytics/Analytics";
import Daily from "./pages/Daily";
import Home from "./pages/Home";
import Resources from "./pages/Resources";
import { TrackerProvider } from "./hooks/useTracker";
import Settings from "./pages/Settings";
import { ThemeProvider } from "./themes/ThemeProvider";
export default function App() {
  return (
    <ThemeProvider><DateProvider><TrackerProvider><BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Home />} />
          <Route path="daily" element={<Daily />} />
          <Route path="activity" element={<Activity />} />
          <Route path="activity/:kind" element={<Records />} />
          <Route path="activity/:kind/add" element={<Records add />} />
          <Route path="health" element={<Health />} />
          <Route path="health/workout" element={<WorkoutDashboard />} />
          <Route path="health/workout/add" element={<AddWorkout />} />
          <Route path="health/:kind" element={<LogPage />} />
          <Route path="health/:kind/add" element={<LogPage add />} />
          <Route path="study" element={<Study />} />
          <Route path="study/subjects" element={<Subjects />} />
          <Route path="plan" element={<Plan />} />
          <Route path="plan/:kind" element={<LogPage />} />
          <Route path="resources" element={<Resources />} />
          <Route path="settings" element={<Settings />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter></TrackerProvider></DateProvider></ThemeProvider>
  );
}
