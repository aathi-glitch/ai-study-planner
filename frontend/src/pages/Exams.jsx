import { useEffect, useState } from "react";
import { api } from "../api";
import { useI18n } from "../i18n";
import { Empty, ErrorMsg, Field, FormButtons, Modal, PageHeader } from "../components/ui";

const blank = { name: "", exam_date: "", subject_id: "", revision_plan: "" };

function ExamFields({ f, setF, subjects }) {
  const { t } = useI18n();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <>
      <Field label={t("examName")}><input className="input" required maxLength={160} value={f.name} onChange={set("name")} /></Field>
      <Field label={t("examDate")}><input className="input" type="date" required value={f.exam_date} onChange={set("exam_date")} /></Field>
      <Field label={t("subject")}>
        <select className="input" value={f.subject_id} onChange={set("subject_id")}><option value="">—</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </Field>
      <div className="sm:col-span-3"><Field label={t("revisionPlan")}><textarea className="input" rows={3} maxLength={5000} value={f.revision_plan} onChange={set("revision_plan")} /></Field></div>
    </>
  );
}

const payload = (f) => ({ name: f.name.trim(), exam_date: f.exam_date, subject_id: f.subject_id ? Number(f.subject_id) : null, revision_plan: f.revision_plan });

export default function Exams() {
  const { t } = useI18n();
  const [subjects, setSubjects] = useState([]);
  const [exams, setExams] = useState(null);
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");

  const load = () => Promise.all([api.get("/subjects"), api.get("/exams")]).then(([s, x]) => { setSubjects(s); setExams(x); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const add = async (e) => {
    e.preventDefault(); setError("");
    try { await api.post("/exams", payload(f)); setF(blank); load(); } catch (err) { setError(err.message); }
  };
  const save = async (e) => {
    e.preventDefault(); setError("");
    try { await api.patch(`/exams/${editing.id}`, payload(editing.form)); setEditing(null); load(); } catch (err) { setError(err.message); }
  };
  const remove = async (id) => { try { await api.del(`/exams/${id}`); load(); } catch (err) { setError(err.message); } };
  const subName = (id) => subjects.find((s) => s.id === id)?.name;

  return (
    <>
      <PageHeader title={t("exams")} />
      <form onSubmit={add} className="card mb-6 grid gap-3 sm:grid-cols-3">
        <ExamFields f={f} setF={setF} subjects={subjects} />
        <div className="sm:col-span-3"><button className="btn">{t("addExam")}</button></div>
      </form>
      <ErrorMsg error={error} />
      {!exams ? <p className="text-slate-500">{t("loading")}</p> : exams.length === 0 ? <Empty>{t("nothingYet")}</Empty> : (
        <ul className="space-y-2">
          {exams.map((x) => (
            <li key={x.id} className="card flex flex-wrap items-start justify-between gap-3 !p-4">
              <div>
                <p className="font-semibold text-navy">{x.name}</p>
                <p className="text-sm text-slate-500">{[x.exam_date, subName(x.subject_id)].filter(Boolean).join(" · ")}</p>
                {x.revision_plan && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{x.revision_plan}</p>}
              </div>
              <div className="flex gap-1">
                <button className="btn-ghost" onClick={() => setEditing({ id: x.id, form: { name: x.name, exam_date: x.exam_date, subject_id: x.subject_id ? String(x.subject_id) : "", revision_plan: x.revision_plan } })}>{t("edit")}</button>
                <button className="btn-ghost text-red-600" onClick={() => remove(x.id)}>{t("delete")}</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing && (
        <Modal title={t("edit")} onClose={() => setEditing(null)}>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
            <ExamFields f={editing.form} setF={(form) => setEditing({ ...editing, form })} subjects={subjects} />
            <div className="sm:col-span-3"><FormButtons onCancel={() => setEditing(null)} /></div>
          </form>
        </Modal>
      )}
    </>
  );
}
