import { useEffect, useState } from "react";
import { api } from "../api";
import { ErrorMsg, PageHeader, ProgressBar } from "../components/ui";

// Staff-only page, shown in English. Aggregate numbers only: no names, emails or study content.
const Stat = ({ label, value, hint, pct }) => (
  <div className="card">
    <p className="label">{label}</p>
    <p className="text-3xl font-bold text-navy">{value}</p>
    {pct !== undefined && <div className="mt-2"><ProgressBar percent={pct} /></div>}
    {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
  </div>
);

export default function Admin() {
  const [m, setM] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api.get("/admin/metrics").then(setM).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorMsg error={error} />;
  if (!m) return <p className="text-slate-500">Loading…</p>;
  return (
    <>
      <PageHeader title="Pilot metrics" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Students" value={m.total_students} hint={`${m.new_students_7d} joined in the last 7 days`} />
        <Stat label="Activation" value={`${m.activation_pct}%`} pct={m.activation_pct} hint="Created at least one study session" />
        <Stat label="Plan creation" value={`${m.plan_creation_pct}%`} pct={m.plan_creation_pct} hint="Added a subject and scheduled a session" />
        <Stat label="Weekly active" value={`${m.weekly_active_pct}%`} pct={m.weekly_active_pct} hint={`${m.weekly_active_students} students logged in this week`} />
        <Stat label="Task completion" value={`${m.task_completion_pct}%`} pct={m.task_completion_pct} hint="Completed tasks / all tasks" />
        <Stat label="Average rating" value={m.average_rating ?? "–"} hint={`${m.feedback_count} feedback messages (1–5)`} />
      </div>
      <section className="card mt-6">
        <h2 className="mb-3 text-lg font-semibold text-navy">Recent feedback</h2>
        {m.recent_feedback.length === 0 ? <p className="text-sm text-slate-500">No feedback yet.</p> : (
          <ul className="divide-y divide-slate-100">
            {m.recent_feedback.map((f, i) => (
              <li key={i} className="py-2 text-sm">
                <span className="mr-2 rounded-full bg-gold/30 px-2 py-0.5 text-xs font-semibold text-amber-900">{f.rating}/5</span>
                <span className="text-slate-400">{f.created_at}</span>
                {f.comment && <p className="mt-1 whitespace-pre-line text-slate-700">{f.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
