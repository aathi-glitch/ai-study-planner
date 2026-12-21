import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { useI18n } from "../i18n";
import { addDays, parseYMD, startOfWeek, ymd } from "../dates";
import { Empty, ErrorMsg, Field, FormButtons, Modal, PageHeader, StatusSelect } from "../components/ui";

function SessionFields({ f, setF, subjects }) {
  const { t } = useI18n();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const topics = subjects.find((s) => String(s.id) === String(f.subject_id))?.topics || [];
  return (
    <>
      <Field label={t("subject")}>
        <select className="input" required value={f.subject_id} onChange={(e) => setF({ ...f, subject_id: e.target.value, topic_id: "" })}>
          <option value="" disabled>—</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Field>
      <Field label={t("topic")}>
        <select className="input" value={f.topic_id} onChange={set("topic_id")} disabled={!topics.length}>
          <option value="">—</option>
          {topics.map((tp) => <option key={tp.id} value={tp.id}>{tp.name}</option>)}
        </select>
      </Field>
      <Field label={t("date")}><input className="input" type="date" required value={f.session_date} onChange={set("session_date")} /></Field>
      <Field label={t("startTime")}><input className="input" type="time" required value={f.start_time} onChange={set("start_time")} /></Field>
      <Field label={t("duration")}><input className="input" type="number" min="5" max="720" step="5" required value={f.duration_minutes} onChange={set("duration_minutes")} /></Field>
      <div className="sm:col-span-2"><Field label={t("notes")}><input className="input" maxLength={2000} value={f.notes} onChange={set("notes")} /></Field></div>
    </>
  );
}

const toPayload = (f) => ({
  subject_id: Number(f.subject_id), topic_id: f.topic_id ? Number(f.topic_id) : null,
  session_date: f.session_date, start_time: `${f.start_time}:00`.slice(0, 8),
  duration_minutes: Number(f.duration_minutes), notes: f.notes,
});

export default function Timetable() {
  const { t, lang } = useI18n();
  const locale = lang === "en" ? "en-IN" : lang;
  const formRef = useRef(null);
  const [subjects, setSubjects] = useState([]);
  const [sessions, setSessions] = useState(null);
  const [error, setError] = useState("");
  const [view, setView] = useState("week");
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [f, setF] = useState({ subject_id: "", topic_id: "", session_date: ymd(new Date()), start_time: "18:00", duration_minutes: 45, notes: "" });
  const [editing, setEditing] = useState(null); // { id, form }

  const load = () => Promise.all([api.get("/subjects"), api.get("/sessions")])
    .then(([sub, ses]) => { setSubjects(sub); setSessions(ses); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const subjectById = useMemo(() => Object.fromEntries(subjects.map((s) => [s.id, s])), [subjects]);
  const byDate = useMemo(() => {
    const g = {};
    (sessions || []).forEach((s) => { (g[s.session_date] ||= []).push(s); });
    return g;
  }, [sessions]);

  const add = async (e) => {
    e.preventDefault(); setError("");
    try {
      await api.post("/sessions", toPayload(f));
      setF({ ...f, notes: "", topic_id: "" }); load();
    } catch (err) { setError(err.message); }
  };
  const save = async (e) => {
    e.preventDefault(); setError("");
    try { await api.patch(`/sessions/${editing.id}`, toPayload(editing.form)); setEditing(null); load(); } catch (err) { setError(err.message); }
  };
  const openEdit = (s) => setEditing({ id: s.id, form: {
    subject_id: String(s.subject_id), topic_id: s.topic_id ? String(s.topic_id) : "", session_date: s.session_date,
    start_time: s.start_time.slice(0, 5), duration_minutes: s.duration_minutes, notes: s.notes } });
  const run = (fn) => async () => { try { await fn(); load(); } catch (err) { setError(err.message); } };
  const setStatus = (s, v) => run(() => api.patch(`/sessions/${s.id}`, { status: v }))();
  const remove = (s) => run(() => api.del(`/sessions/${s.id}`))();
  const addForDay = (d) => { setF((x) => ({ ...x, session_date: ymd(d) })); formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }); };

  const fmtLong = (d) => parseYMD(d).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short" });
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const todayKey = ymd(new Date());
  const rangeLabel = `${days[0].toLocaleDateString(locale, { day: "numeric", month: "short" })} – ${days[6].toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" })}`;

  const Details = ({ s, compact }) => {
    const sub = subjectById[s.subject_id];
    const topic = sub?.topics.find((x) => x.id === s.topic_id);
    return (
      <div className="min-w-0">
        <p className={`truncate font-semibold text-navy ${compact ? "text-sm" : ""}`}>{sub?.name}{topic && <span className="font-normal text-slate-500"> · {topic.name}</span>}</p>
        <p className={`text-slate-500 ${compact ? "text-xs" : "text-sm"}`}>{s.start_time.slice(0, 5)} · {s.duration_minutes} {t("minutes")}{!compact && s.notes && ` · ${s.notes}`}</p>
      </div>
    );
  };

  const toggle = (key, label) => (
    <button onClick={() => setView(key)} aria-pressed={view === key}
      className={`px-3 py-1.5 text-sm font-medium ${view === key ? "bg-brand text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>{label}</button>
  );

  return (
    <>
      <PageHeader title={t("timetable")}>
        <div className="inline-flex overflow-hidden rounded-lg border border-slate-300" role="group">
          {toggle("week", t("weekView"))}{toggle("list", t("listView"))}
        </div>
      </PageHeader>

      {subjects.length === 0 && sessions && <Empty>{t("addSubjectFirst")}</Empty>}
      {subjects.length > 0 && (
        <form ref={formRef} onSubmit={add} className="card mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <SessionFields f={f} setF={setF} subjects={subjects} />
          <div className="flex items-end"><button className="btn w-full">{t("addSession")}</button></div>
        </form>
      )}
      <ErrorMsg error={error} />
      {!sessions ? <p className="text-slate-500">{t("loading")}</p> : view === "week" ? (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-navy">{rangeLabel}</p>
            <div className="flex gap-1">
              <button className="btn-ghost" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label={t("prevWeek")}>‹ {t("prevWeek")}</button>
              <button className="btn-ghost" onClick={() => setWeekStart(startOfWeek(new Date()))}>{t("today")}</button>
              <button className="btn-ghost" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label={t("nextWeek")}>{t("nextWeek")} ›</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {days.map((d) => {
              const key = ymd(d), items = byDate[key] || [], isToday = key === todayKey;
              return (
                <section key={key} className={`flex min-h-[8rem] flex-col rounded-xl bg-white p-2.5 ring-1 ${isToday ? "ring-2 ring-brand" : "ring-slate-200"}`}>
                  <div className="mb-2 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{d.toLocaleDateString(locale, { weekday: "short" })}</p>
                      <p className={`text-lg font-bold ${isToday ? "text-brand" : "text-navy"}`}>{d.getDate()}</p>
                    </div>
                    {subjects.length > 0 && <button className="rounded-full px-2 text-lg leading-none text-slate-400 hover:bg-slate-100 hover:text-brand" onClick={() => addForDay(d)} aria-label={`${t("addSession")} ${fmtLong(key)}`}>+</button>}
                  </div>
                  <ul className="space-y-2">
                    {items.map((s) => (
                      <li key={s.id} className="rounded-lg bg-mist p-2" style={{ borderLeft: `4px solid ${subjectById[s.subject_id]?.color || "#94a3b8"}` }}>
                        <Details s={s} compact />
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <StatusSelect value={s.status} onChange={(v) => setStatus(s, v)} />
                          <span className="flex gap-2">
                            <button className="text-xs text-slate-400 hover:text-brand" aria-label={t("edit")} onClick={() => openEdit(s)}>✎</button>
                            <button className="text-xs text-slate-400 hover:text-red-600" aria-label={t("delete")} onClick={() => remove(s)}>✕</button>
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
          {Object.keys(byDate).length === 0 && subjects.length > 0 && <div className="mt-4"><Empty>{t("noSessions")}</Empty></div>}
        </>
      ) : Object.keys(byDate).length === 0 ? (subjects.length > 0 && <Empty>{t("noSessions")}</Empty>) : (
        <div className="space-y-6">
          {Object.entries(byDate).map(([date, items]) => (
            <section key={date}>
              <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-500">{fmtLong(date)}</h2>
              <ul className="space-y-2">
                {items.map((s) => (
                  <li key={s.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
                    <div className="flex items-center gap-3">
                      <span className="h-10 w-1.5 rounded-full" style={{ background: subjectById[s.subject_id]?.color || "#94a3b8" }} aria-hidden="true" />
                      <Details s={s} />
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusSelect value={s.status} onChange={(v) => setStatus(s, v)} />
                      <button className="btn-ghost" onClick={() => openEdit(s)}>{t("edit")}</button>
                      <button className="btn-ghost text-red-600" onClick={() => remove(s)}>{t("delete")}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {editing && (
        <Modal title={t("edit")} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <SessionFields f={editing.form} setF={(form) => setEditing({ ...editing, form })} subjects={subjects} />
            <div className="sm:col-span-2"><FormButtons onCancel={() => setEditing(null)} /></div>
          </form>
        </Modal>
      )}
    </>
  );
}
