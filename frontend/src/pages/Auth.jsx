import { useState } from "react";
import { useAuth } from "../auth";
import { useI18n } from "../i18n";
import { LanguageSwitch } from "../components/Layout";
import { ErrorMsg, Field } from "../components/ui";

export default function AuthPage() {
  const { login, register } = useAuth();
  const { t, lang } = useI18n();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ email: "", password: "", full_name: "", education_level: "school" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      if (mode === "login") await login(f.email, f.password);
      else await register({ ...f, language: lang });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-navy">{t("appName")}</h1>
            <p className="text-sm text-slate-500">{t("tagline")}</p>
          </div>
          <LanguageSwitch />
        </div>
        <form onSubmit={submit} className="space-y-4">
          {mode === "register" && (
            <>
              <Field label={t("fullName")}><input className="input" value={f.full_name} onChange={set("full_name")} autoComplete="name" /></Field>
              <Field label={t("educationLevel")}>
                <select className="input" value={f.education_level} onChange={set("education_level")}>
                  {["school", "college", "competitive"].map((k) => <option key={k} value={k}>{t(k)}</option>)}
                </select>
              </Field>
            </>
          )}
          <Field label={t("email")}><input className="input" type="email" required value={f.email} onChange={set("email")} autoComplete="email" /></Field>
          <Field label={t("password")}><input className="input" type="password" required minLength={8} value={f.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} /></Field>
          <ErrorMsg error={error} />
          <button className="btn w-full" disabled={busy}>{mode === "login" ? t("login") : t("register")}</button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          {mode === "login" ? t("noAccount") : t("haveAccount")}{" "}
          <button className="font-semibold text-brand hover:underline" onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}>
            {mode === "login" ? t("register") : t("login")}
          </button>
        </p>
      </div>
    </div>
  );
}
