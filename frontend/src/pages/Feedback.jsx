import { useState } from "react";
import { api } from "../api";
import { useI18n } from "../i18n";
import { ErrorMsg, Field, PageHeader } from "../components/ui";

export default function Feedback() {
  const { t } = useI18n();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault(); setError("");
    if (!rating) return;
    try { await api.post("/feedback", { rating, comment }); setSent(true); setRating(0); setComment(""); } catch (err) { setError(err.message); }
  };

  return (
    <>
      <PageHeader title={t("feedback")} />
      <form onSubmit={submit} className="card max-w-xl space-y-5">
        <fieldset>
          <legend className="mb-2 text-base font-semibold text-navy">{t("feedbackQuestion")}</legend>
          <div className="flex gap-2" role="radiogroup">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} / 5`} onClick={() => { setRating(n); setSent(false); }}
                className={`h-12 w-12 rounded-xl text-lg font-bold ring-1 focus:outline-none focus:ring-2 focus:ring-brand ${rating === n ? "bg-brand text-white ring-brand" : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50"}`}>{n}</button>
            ))}
          </div>
        </fieldset>
        <Field label={t("yourComment")}><textarea className="input" rows={4} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} /></Field>
        <ErrorMsg error={error} />
        {sent && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{t("thanks")}</p>}
        <button className="btn" disabled={!rating}>{t("send")}</button>
      </form>
    </>
  );
}
