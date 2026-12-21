import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import { useI18n } from "./i18n";
import Layout from "./components/Layout";
import AuthPage from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Subjects from "./pages/Subjects";
import Timetable from "./pages/Timetable";
import Tasks from "./pages/Tasks";
import Exams from "./pages/Exams";
import Feedback from "./pages/Feedback";
import Admin from "./pages/Admin";

export default function App() {
  const { user, ready } = useAuth();
  const { t } = useI18n();
  if (!ready) return <p className="p-8 text-slate-500">{t("loading")}</p>;
  if (!user) return <AuthPage />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="subjects" element={<Subjects />} />
        <Route path="timetable" element={<Timetable />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="exams" element={<Exams />} />
        <Route path="feedback" element={<Feedback />} />
        {user.is_admin && <Route path="admin" element={<Admin />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
