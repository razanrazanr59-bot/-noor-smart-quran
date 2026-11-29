import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { useT } from "../lib/i18n";

const PH = ["سبحان الله", "الحمد لله", "الله أكبر", "لا إله إلا الله", "أستغفر الله"];
const AZKAR_URL = import.meta.env.VITE_AZKAR_URL || "https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json";

function Tasbih() {
  const t = useT();
  const [st, setSt] = useState(() => { try { return { i: 0, target: 33, count: 0, laps: 0, ...JSON.parse(localStorage.getItem("noor:tasbih") || "{}") }; } catch { return { i: 0, target: 33, count: 0, laps: 0 }; } });
  useEffect(() => { try { localStorage.setItem("noor:tasbih", JSON.stringify(st)); } catch {} }, [st]);
  const tap = () => {
    const c = st.count + 1, done = c >= st.target;
    navigator.vibrate?.(done ? [60, 40, 60] : 12);
    setSt({ ...st, count: done ? 0 : c, laps: st.laps + (done ? 1 : 0) });
  };
  const R = 88, CI = 2 * Math.PI * R;
  return (
    <div className="text-center space-y-4">
      <select className="inp ar text-lg" value={st.i} onChange={e => setSt({ ...st, i: Number(e.target.value), count: 0 })}>{PH.map((x, i) => <option key={i} value={i}>{x}</option>)}</select>
      <div className="relative w-56 h-56 mx-auto">
        <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
          <circle cx="100" cy="100" r={R} fill="none" stroke="var(--color-line)" strokeWidth="8" />
          <circle cx="100" cy="100" r={R} fill="none" stroke="var(--color-ruby)" strokeWidth="8" strokeLinecap="round" strokeDasharray={CI} strokeDashoffset={CI * (1 - st.count / st.target)} style={{ transition: "stroke-dashoffset .25s" }} />
        </svg>
        <button onClick={tap} aria-label="Count" className="absolute inset-5 rounded-full card !p-0 grid place-items-center active:scale-95 transition">
          <div><div className="text-6xl font-bold tabular-nums">{st.count}</div><div className="ar text-xl text-ruby">{PH[st.i]}</div></div>
        </button>
      </div>
      <div className="flex justify-center gap-2 items-center text-sm">
        {[33, 99, 100].map(n => <button key={n} className={`btn ${st.target === n ? "!bg-ruby !text-night" : ""}`} onClick={() => setSt({ ...st, target: n, count: 0 })}>{n}</button>)}
        <button className="btn" aria-label={t("Reset")} onClick={() => setSt({ ...st, count: 0, laps: 0 })}><RotateCcw size={14} /> {t("Reset")}</button>
      </div>
      <p className="text-sm text-sand-dim">{t("Laps")}: {st.laps}</p>
    </div>
  );
}

function Azkar() {
  const t = useT();
  const [data, setData] = useState<any[] | null>(null);
  const [err, setErr] = useState(false);
  const [c, setC] = useState(0);
  const [left, setLeft] = useState<Record<string, number>>({});
  useEffect(() => { fetch(AZKAR_URL).then(r => r.json()).then(d => setData(Array.isArray(d) ? d : [])).catch(() => setErr(true)); }, []);
  if (err) return <p className="text-ruby">{t("Could not load azkar.")}</p>;
  if (!data) return <p className="text-sand-dim">{t("Loading...")}</p>;
  const items: any[] = data[c]?.array || data[c]?.items || [];
  return (
    <div className="space-y-3">
      <select className="inp w-full ar" value={c} onChange={e => setC(Number(e.target.value))}>{data.map((x, i) => <option key={i} value={i}>{x.category || x.title}</option>)}</select>
      {items.map((it, i) => {
        const k = `${c}:${i}`, total = Number(it.count) || 1, l = left[k] ?? total;
        return (
          <button key={k} onClick={() => setLeft(s => ({ ...s, [k]: Math.max(0, l - 1) }))} className={`card w-full text-start ${l === 0 ? "opacity-50" : ""}`}>
            <p className="ar text-xl text-right whitespace-pre-line">{it.text || it.content}</p>
            <p className="text-sm text-ruby mt-2">{l === 0 ? "✓" : `${l} / ${total}`}</p>
          </button>
        );
      })}
      <p className="text-xs text-sand-dim">Source: public Hisn al-Muslim dataset (rn0x/Adhkar-json). Verify wording against a trusted printed edition.</p>
    </div>
  );
}

export default function Dhikr() {
  const t = useT();
  const [tab, setTab] = useState<"tasbih" | "azkar">("tasbih");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("Dhikr")}</h1>
      <div className="flex gap-2">{(["tasbih", "azkar"] as const).map(k => <button key={k} className={`btn ${tab === k ? "!bg-ruby !text-night" : ""}`} onClick={() => setTab(k)}>{t(k === "tasbih" ? "Tasbih" : "Azkar")}</button>)}</div>
      {tab === "tasbih" ? <Tasbih /> : <Azkar />}
    </div>
  );
}
