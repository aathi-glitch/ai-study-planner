import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth";
import { LANGUAGES, useI18n } from "../i18n";

const NAV = [["/", "dashboard"], ["/subjects", "subjects"], ["/timetable", "timetable"], ["/tasks", "tasks"], ["/exams", "exams"], ["/feedback", "feedback"]];

export function LanguageSwitch() {
  const { lang, setLang } = useI18n();
  return (
    <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}
      className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">
      {Object.entries(LANGUAGES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
}

export default function Layout() {
  const { logout, user } = useAuth();
  const { t } = useI18n();
  const link = ({ isActive }) => `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-brand text-white" : "text-slate-600 hover:bg-slate-100"}`;
  return (
    <div className="min-h-screen bg-mist">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-lg font-bold text-navy">{t("appName")}</span>
          <div className="flex items-center gap-2">
            <LanguageSwitch />
            <span className="hidden text-sm text-slate-500 sm:inline">{user?.full_name || user?.email}</span>
            <button className="btn-ghost" onClick={logout}>{t("logout")}</button>
          </div>
        </div>
        <nav aria-label="Main" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2">
          {(user?.is_admin ? [...NAV, ["/admin", "admin"]] : NAV).map(([to, key]) => <NavLink key={to} to={to} end={to === "/"} className={link}>{t(key)}</NavLink>)}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6"><Outlet /></main>
    </div>
  );
}
