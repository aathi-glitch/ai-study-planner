import { useEffect, useState } from "react";
import { api } from "../api";
import { parseYMD, ymd } from "../dates";
import { useI18n } from "../i18n";
import { Empty, ErrorMsg, PageHeader, ProgressBar } from "../components/ui";

export default function Dashboard() {
  const { t } = useI18n();
  const [p, setP] = useState(null);
  const [exams, setExams] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.get("/progress"), api.get("/exams")]).then(([a, b]) => { setP(a); setExams(b); }).catch((e) => setError(e.message));
  }, []);

  if (error) return <ErrorMsg error={error} />;
  if (!p) return <p className="text-slate-500">{t("loading")}</p>;

  const today = parseYMD(ymd(new Date()));
  const upcoming = exams.map((e) => ({ ...e, days: Math.round((parseYMD(e.exam_date) - today) / 864e5) })).filter((e) => e.days >= 0).slice(0, 3);

  return (
    <>
      <PageHeader title={t("dashboard")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card sm:col-span-1">
          <p className="label">{t("overall")}</p>
          <p className="text-4xl font-bold text-brand">{p.percent_complete}%</p>
          <div className="mt-3"><ProgressBar percent={p.percent_complete} /></div>
        </div>
        <div className="card"><p className="label">{t("sessionsDone")}</p><p className="text-4xl font-bold text-navy">{p.completed_sessions}<span className="text-xl text-slate-400"> / {p.total_sessions}</span></p></div>
        <div className="card"><p className="label">{t("tasksDone")}</p><p className="text-4xl font-bold text-navy">{p.completed_tasks}<span className="text-xl text-slate-400"> / {p.total_tasks}</span></p></div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-navy">{t("bySubject")}</h2>
          {p.by_subject.length === 0 ? <Empty>{t("nothingYet")}</Empty> : (
            <ul className="space-y-4">
              {p.by_subject.map((s) => (
                <li key={s.subject_id}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium text-navy">{s.subject_name}</span>
                    <span className="text-slate-500">{s.completed_sessions}/{s.total_sessions} · {s.completed_minutes} {t("minutes")}</span>
                  </div>
                  <ProgressBar percent={s.percent_complete} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h2 className="mb-4 text-lg font-semibold text-navy">{t("upcomingExams")}</h2>
          {upcoming.length === 0 ? <Empty>{t("nothingYet")}</Empty> : (
            <ul className="space-y-3">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-navy">{e.name}</span>
                  <span className="rounded-full bg-gold/30 px-2 py-0.5 text-xs font-semibold text-amber-900">{e.days} {t("daysLeft")}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
