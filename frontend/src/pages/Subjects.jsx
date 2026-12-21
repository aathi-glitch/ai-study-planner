import { useEffect, useState } from "react";
import { api } from "../api";
import { useI18n } from "../i18n";
import { Empty, ErrorMsg, Field, FormButtons, Modal, PageHeader } from "../components/ui";

function TopicAdder({ subject, onDone }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const add = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    await api.post(`/subjects/${subject.id}/topics`, { name: name.trim() });
    setName(""); onDone();
  };
  return (
    <form onSubmit={add} className="mt-3 flex gap-2">
      <input className="input" placeholder={t("topicName")} maxLength={160} value={name} onChange={(e) => setName(e.target.value)} aria-label={t("topicName")} />
      <button className="btn">{t("add")}</button>
    </form>
  );
}

export default function Subjects() {
  const { t } = useI18n();
  const [list, setList] = useState(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#2962B4");
  const [editing, setEditing] = useState(null); // { kind: "subject"|"topic", id, subjectId?, name, color? }
  const [error, setError] = useState("");

  const load = () => api.get("/subjects").then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault(); setError("");
    try { await api.post("/subjects", { name: name.trim(), color }); setName(""); load(); } catch (err) { setError(err.message); }
  };
  const save = async (e) => {
    e.preventDefault(); setError("");
    try {
      if (editing.kind === "subject") await api.patch(`/subjects/${editing.id}`, { name: editing.name.trim(), color: editing.color });
      else await api.patch(`/subjects/${editing.subjectId}/topics/${editing.id}`, { name: editing.name.trim() });
      setEditing(null); load();
    } catch (err) { setError(err.message); }
  };
  const run = (fn) => async () => { try { await fn(); load(); } catch (err) { setError(err.message); } };

  return (
    <>
      <PageHeader title={t("subjects")} />
      <form onSubmit={add} className="card mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-[12rem] flex-1"><Field label={t("subjectName")}><input className="input" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></Field></div>
        <Field label="Color"><input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300" /></Field>
        <button className="btn">{t("newSubject")}</button>
      </form>
      <ErrorMsg error={error} />
      {!list ? <p className="text-slate-500">{t("loading")}</p> : list.length === 0 ? <Empty>{t("nothingYet")}</Empty> : (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((s) => (
            <section key={s.id} className="card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-navy"><span className="h-3 w-3 rounded-full" style={{ background: s.color }} />{s.name}</h2>
                <div className="flex">
                  <button className="btn-ghost" onClick={() => setEditing({ kind: "subject", id: s.id, name: s.name, color: s.color })}>{t("edit")}</button>
                  <button className="btn-ghost text-red-600" onClick={() => window.confirm(t("confirmDeleteSubject")) && run(() => api.del(`/subjects/${s.id}`))()}>{t("delete")}</button>
                </div>
              </div>
              <p className="label mt-4">{t("topics")}</p>
              {s.topics.length === 0 ? <p className="text-sm text-slate-400">{t("nothingYet")}</p> : (
                <ul className="divide-y divide-slate-100">
                  {s.topics.map((tp) => (
                    <li key={tp.id} className="flex items-center justify-between py-1.5 text-sm">
                      <span>{tp.name}</span>
                      <span className="flex gap-2">
                        <button className="text-xs text-slate-400 hover:text-brand" aria-label={`${t("edit")} ${tp.name}`} onClick={() => setEditing({ kind: "topic", id: tp.id, subjectId: s.id, name: tp.name })}>✎</button>
                        <button className="text-xs text-slate-400 hover:text-red-600" aria-label={`${t("delete")} ${tp.name}`} onClick={run(() => api.del(`/subjects/${s.id}/topics/${tp.id}`))}>✕</button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <TopicAdder subject={s} onDone={load} />
            </section>
          ))}
        </div>
      )}
      {editing && (
        <Modal title={t("edit")} onClose={() => setEditing(null)}>
          <form onSubmit={save}>
            <div className="flex items-end gap-3">
              <div className="flex-1"><Field label={editing.kind === "subject" ? t("subjectName") : t("topicName")}><input className="input" required maxLength={editing.kind === "subject" ? 120 : 160} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field></div>
              {editing.kind === "subject" && <Field label="Color"><input type="color" value={editing.color} onChange={(e) => setEditing({ ...editing, color: e.target.value })} className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300" /></Field>}
            </div>
            <FormButtons onCancel={() => setEditing(null)} />
          </form>
        </Modal>
      )}
    </>
  );
}
