import { useEffect, useState } from "react";
import { api } from "../api";
import { useI18n } from "../i18n";
import { Empty, ErrorMsg, Field, FormButtons, Modal, PageHeader, StatusSelect } from "../components/ui";

const blank = { title: "", subject_id: "", due_date: "" };

function TaskFields({ f, setF, subjects }) {
  const { t } = useI18n();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <div className="sm:col-span-2"><Field label={t("taskTitle")}><input className="input" required maxLength={200} value={f.title} onChange={set("title")} /></Field></div>
      <Field label={t("subject")}>
        <select className="input" value={f.subject_id} onChange={set("subject_id")}><option value="">—</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </Field>
      <Field label={t("dueDate")}><input className="input" type="date" value={f.due_date} onChange={set("due_date")} /></Field>
    </>
  );
}

const payload = (f) => ({ title: f.title.trim(), subject_id: f.subject_id ? Number(f.subject_id) : null, due_date: f.due_date || null });

export default function Tasks() {
  const { t } = useI18n();
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState(null);
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState(null); // { id, form }
  const [error, setError] = useState("");

  const load = () => Promise.all([api.get("/subjects"), api.get("/tasks")]).then(([s, x]) => { setSubjects(s); setTasks(x); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault(); setError("");
    try { await api.post("/tasks", payload(f)); setF(blank); load(); } catch (err) { setError(err.message); }
  };
  const save = async (e) => {
    e.preventDefault(); setError("");
    try { await api.patch(`/tasks/${editing.id}`, payload(editing.form)); setEditing(null); load(); } catch (err) { setError(err.message); }
  };
  const run = (fn) => async () => { try { await fn(); load(); } catch (err) { setError(err.message); } };
  const name = (id) => subjects.find((s) => s.id === id)?.name;

  return (
    <>
      <PageHeader title={t("tasks")} />
      <form onSubmit={add} className="card mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TaskFields f={f} setF={setF} subjects={subjects} />
        <div className="sm:col-span-2 lg:col-span-4"><button className="btn">{t("addTask")}</button></div>
      </form>
      <ErrorMsg error={error} />
      {!tasks ? <p className="text-slate-500">{t("loading")}</p> : tasks.length === 0 ? <Empty>{t("nothingYet")}</Empty> : (
        <ul className="space-y-2">
          {tasks.map((x) => (
            <li key={x.id} className="card flex flex-wrap items-center justify-between gap-3 !p-4">
              <div>
                <p className={`font-semibold ${x.status === "completed" ? "text-slate-400 line-through" : "text-navy"}`}>{x.title}</p>
                <p className="text-sm text-slate-500">{[name(x.subject_id), x.due_date].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="flex items-center gap-1">
                <StatusSelect value={x.status} onChange={(v) => run(() => api.patch(`/tasks/${x.id}`, { status: v }))()} />
                <button className="btn-ghost" onClick={() => setEditing({ id: x.id, form: { title: x.title, subject_id: x.subject_id ? String(x.subject_id) : "", due_date: x.due_date || "" } })}>{t("edit")}</button>
                <button className="btn-ghost text-red-600" onClick={run(() => api.del(`/tasks/${x.id}`))}>{t("delete")}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Modal title={t("edit")} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <TaskFields f={editing.form} setF={(form) => setEditing({ ...editing, form })} subjects={subjects} />
            <div className="sm:col-span-2"><FormButtons onCancel={() => setEditing(null)} /></div>
          </form>
        </Modal>
      )}
    </>
  );
}
