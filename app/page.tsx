"use client";
import { useMemo, useState } from "react";
import { parseEnv, maskValue, isSecret, toExample, toClean, toJSON, toDocker, toActions, compare, SAMPLE, SAMPLE_B } from "../lib/env";

type Tab = "example" | "clean" | "json" | "docker" | "actions";
const TABS: { id: Tab; label: string; file: string }[] = [
  { id: "example", label: ".env.example", file: ".env.example" },
  { id: "clean", label: "Clean .env", file: ".env" },
  { id: "json", label: "JSON", file: "env.json" },
  { id: "docker", label: "Docker -e", file: "docker-env.txt" },
  { id: "actions", label: "GitHub Actions", file: "actions-env.yml" },
];

export default function Home() {
  const [text, setText] = useState(SAMPLE);
  const [textB, setTextB] = useState("");
  const [showCompare, setShowCompare] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [tab, setTab] = useState<Tab>("example");
  const [copied, setCopied] = useState("");
  const [search, setSearch] = useState("");

  const { vars, issues } = useMemo(() => parseEnv(text), [text]);
  const parsedB = useMemo(() => parseEnv(textB), [textB]);
  const diff = useMemo(() => compare(vars, parsedB.vars), [vars, parsedB]);
  const errors = issues.filter(i => i.level === "error").length;
  const warns = issues.filter(i => i.level === "warn").length;
  const secrets = vars.filter(v => isSecret(v.key)).length;
  const score = vars.length === 0 ? 0 : Math.max(0, 100 - errors * 18 - warns * 7);
  const output = tab === "example" ? toExample(vars) : tab === "clean" ? toClean(vars) : tab === "json" ? toJSON(vars) : tab === "docker" ? toDocker(vars) : toActions(vars);
  const shown = vars.filter(v => v.key.toLowerCase().includes(search.toLowerCase()));

  const copy = async (s: string, label: string) => { try { await navigator.clipboard.writeText(s); setCopied(label); setTimeout(() => setCopied(""), 1800); } catch {} };
  const download = () => {
    const name = TABS.find(t => t.id === tab)!.file;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([output], { type: "text/plain" })); a.download = name; a.click();
    URL.revokeObjectURL(a.href);
  };
  const loadFile = (f: File | undefined, set: (s: string) => void) => { if (f) f.text().then(set); };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <header className="text-center">
        <div className="text-4xl">🔐</div>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">EnvForge</h1>
        <p className="mx-auto mt-2 max-w-2xl text-slate-600">Validate your <code className="rounded bg-slate-200 px-1">.env</code> before it breaks production. Mask secrets, catch public-prefixed secrets, compare environments, and generate a safe <code className="rounded bg-slate-200 px-1">.env.example</code>.</p>
        <p className="mt-3 inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">100% client-side — nothing is uploaded, and nothing is stored in your browser</p>
      </header>

      <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[["Variables", vars.length], ["Secrets", secrets], ["Errors", errors], ["Warnings", warns], ["Health score", vars.length ? score + "/100" : "—"]].map(([l, v]) => (
          <div key={l as string} className="rounded-2xl bg-white p-4 text-center shadow-sm">
            <div className={`text-2xl font-extrabold ${l === "Errors" && errors ? "text-red-600" : l === "Warnings" && warns ? "text-amber-600" : ""}`}>{v}</div>
            <div className="text-xs font-medium text-slate-500">{l}</div>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">Your .env</h2>
            <div className="flex gap-2 text-xs font-semibold">
              <button onClick={() => setText(SAMPLE)} className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">Load sample</button>
              <label className="cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">Open file<input type="file" className="hidden" onChange={e => loadFile(e.target.files?.[0], setText)} /></label>
              <button onClick={() => setText("")} className="rounded-lg bg-slate-100 px-3 py-1.5 hover:bg-slate-200">Clear</button>
            </div>
          </div>
          <textarea value={text} onChange={e => setText(e.target.value)} spellCheck={false} placeholder={"DATABASE_URL=postgres://...\nJWT_SECRET=..."} className="mt-3 h-80 w-full rounded-xl bg-slate-900 p-4 font-mono text-[13px] leading-6 text-emerald-200 outline-none focus:ring-2 focus:ring-indigo-500" />
          <button onClick={() => { setShowCompare(!showCompare); if (!textB) setTextB(SAMPLE_B); }} className="mt-3 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">{showCompare ? "Hide environment comparison" : "Compare with another environment (dev vs prod)"}</button>
          {showCompare && (
            <div className="mt-4">
              <div className="flex items-center justify-between"><h3 className="text-sm font-bold">Second environment</h3>
                <label className="cursor-pointer rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold hover:bg-slate-200">Open file<input type="file" className="hidden" onChange={e => loadFile(e.target.files?.[0], setTextB)} /></label></div>
              <textarea value={textB} onChange={e => setTextB(e.target.value)} spellCheck={false} className="mt-2 h-44 w-full rounded-xl bg-slate-900 p-4 font-mono text-[13px] leading-6 text-sky-200 outline-none focus:ring-2 focus:ring-indigo-500" />
              <div className="mt-3 space-y-2 text-sm">
                <DiffRow label="Only in first" keys={diff.onlyA} cls="bg-red-50 text-red-800" />
                <DiffRow label="Only in second" keys={diff.onlyB} cls="bg-amber-50 text-amber-800" />
                <DiffRow label="Different values" keys={diff.different} cls="bg-indigo-50 text-indigo-800" />
                <DiffRow label="Identical" keys={diff.same} cls="bg-emerald-50 text-emerald-800" />
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-bold">Validation report</h2>
            {vars.length === 0 ? <p className="mt-3 text-sm text-slate-500">Paste a .env file to see its report.</p>
              : issues.length === 0 ? <p className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800">✅ No problems found. This file looks production-ready.</p>
              : <ul className="mt-3 max-h-64 space-y-2 overflow-auto pr-1">{issues.map((i, n) => (
                  <li key={n} className={`rounded-xl p-3 text-sm ${i.level === "error" ? "bg-red-50 text-red-900" : i.level === "warn" ? "bg-amber-50 text-amber-900" : "bg-sky-50 text-sky-900"}`}>
                    <span className="mr-2 font-bold">{i.level === "error" ? "⛔" : i.level === "warn" ? "⚠️" : "ℹ️"}</span>{i.message}
                  </li>))}</ul>}
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold">Variables <span className="text-slate-400">({shown.length})</span></h2>
              <div className="flex gap-2">
                <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search keys…" className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-indigo-400" />
                <button onClick={() => setReveal(!reveal)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold hover:bg-slate-200">{reveal ? "🙈 Mask secrets" : "👁 Reveal secrets"}</button>
              </div>
            </div>
            <div className="mt-3 max-h-72 overflow-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="text-xs text-slate-400"><th className="py-1 pr-2">Key</th><th className="py-1 pr-2">Value</th><th className="py-1">Line</th></tr></thead>
                <tbody>{shown.map((v, n) => (
                  <tr key={n} className="border-t border-slate-100">
                    <td className="py-2 pr-2 font-mono text-[13px] font-semibold">{v.key}{isSecret(v.key) && <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">SECRET</span>}</td>
                    <td className="max-w-[220px] truncate py-2 pr-2 font-mono text-[13px] text-slate-600" title={reveal ? v.value : ""}>{reveal ? (v.value || "(empty)") : maskValue(v.key, v.value)}</td>
                    <td className="py-2 text-slate-400">{v.line}</td>
                  </tr>))}</tbody>
              </table>
              {shown.length === 0 && <p className="py-4 text-center text-sm text-slate-400">No variables match.</p>}
            </div>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">{TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} className={`rounded-lg px-3 py-2 text-sm font-bold ${tab === t.id ? "bg-indigo-600 text-white" : "bg-slate-100 hover:bg-slate-200"}`}>{t.label}</button>))}
          </div>
          <div className="flex gap-2">
            <button onClick={() => copy(output, tab)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-700">{copied === tab ? "Copied ✓" : "Copy"}</button>
            <button onClick={download} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700">Download</button>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500">{tab === "example" ? "Secret values are stripped — safe to commit so teammates know what to set." : tab === "actions" ? "Paste into a workflow and add each name under Settings → Secrets and variables → Actions." : "Contains real values — handle like a password."}</p>
        <pre className="mt-2 max-h-80 overflow-auto rounded-xl bg-slate-900 p-4 font-mono text-[13px] leading-6 text-slate-100">{output || "Nothing to export yet."}</pre>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {[["🚨 Public-secret trap", "NEXT_PUBLIC_, VITE_ and REACT_APP_ values are shipped to browsers. EnvForge flags any that look like secrets."],
          ["🔀 Dev vs prod drift", "Compare two environments to find missing keys before a deploy fails at 2 a.m."],
          ["🛡️ Private by design", "Parsing happens in your tab. No upload, no account, and deliberately no localStorage — secrets are never saved."]].map(([t, d]) => (
          <div key={t} className="rounded-2xl bg-white p-5 shadow-sm"><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>))}
      </section>

      <footer className="py-8 text-center text-sm text-slate-500">Built by <span className="font-semibold text-slate-700">Dilawar Ayaz</span> · Next.js + TypeScript + Tailwind CSS · Free, no sign-up</footer>
    </main>
  );
}

function DiffRow({ label, keys, cls }: { label: string; keys: string[]; cls: string }) {
  return <div className={`rounded-xl p-3 ${cls}`}><span className="font-bold">{label} ({keys.length}):</span>{" "}
    {keys.length ? keys.map(k => <code key={k} className="mr-1.5 rounded bg-white/70 px-1.5 py-0.5 font-mono text-xs">{k}</code>) : <span className="opacity-70">none</span>}</div>;
}
