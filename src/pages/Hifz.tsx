import { useT } from "../lib/i18n";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Volume2 } from "lucide-react";
import { Ayah, Surah, getSurah, getSurahs } from "../lib/api";
import { Rating, rate, useStore } from "../lib/store";

type Item = { s: number; name: string; a: Ayah };
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);
// Stable pseudo-random mask so the same words stay hidden when the card re-renders.
const masked = (n: number, i: number, level: number) => ((n * 31 + i * 17 + n * i * 7) % 100) < level;

export default function Hifz() {
  const t = useT();
  const [sp] = useSearchParams();
  const st = useStore();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [cfg, setCfg] = useState({ source: sp.get("mode") === "review" ? "review" : "range", s: Number(sp.get("s")) || 1, from: Number(sp.get("from")) || 1, count: 7, hide: "words", random: false, level: 50 });
  const [deck, setDeck] = useState<Item[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { getSurahs().then(setSurahs).catch(() => setErr("Could not load surahs.")); }, []);
  const set = (k: string, v: any) => setCfg(c => ({ ...c, [k]: v }));
  const nameOf = (n: number) => surahs.find(x => x.number === n)?.englishName || "";

  const start = async () => {
    setBusy(true); setErr("");
    try {
      let items: Item[] = [];
      if (cfg.source === "review") {
        const due = Object.entries(st.cards).filter(([, c]) => c.due <= Date.now()).sort((a, b) => a[1].due - b[1].due).slice(0, 15).map(([k]) => k.split(":").map(Number));
        for (const sn of Array.from(new Set(due.map(d => d[0])))) {
          const list = await getSurah(sn);
          due.filter(d => d[0] === sn).forEach(d => { const a = list.find(x => x.n === d[1]); if (a) items.push({ s: sn, name: nameOf(sn), a }); });
        }
      } else {
        const list = await getSurah(cfg.s);
        items = list.filter(a => a.n >= cfg.from && a.n < cfg.from + cfg.count).map(a => ({ s: cfg.s, name: nameOf(cfg.s), a }));
      }
      setDeck(cfg.random ? shuffle(items) : items);
    } catch { setErr("Could not load verses. Check your connection."); }
    setBusy(false);
  };

  if (deck) return <Session items={deck} hide={cfg.hide} level={cfg.level} onExit={() => setDeck(null)} />;
  const sel = "inp w-full";
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Hifz</h1>
      <p className="text-sand-dim text-sm">Hide words or whole verses, recall them, then rate yourself. Rated verses come back for review on a spaced schedule. The app cannot check spoken recitation.</p>
      <select className={sel} value={cfg.source} onChange={e => set("source", e.target.value)}>
        <option value="range">{t("Study a range of verses")}</option><option value="review">Review mode ({Object.values(st.cards).filter(c => c.due <= Date.now()).length} due)</option>
      </select>
      {cfg.source === "range" && <div className="grid grid-cols-3 gap-2">
        <select className={sel} value={cfg.s} onChange={e => set("s", Number(e.target.value))}>{surahs.map(x => <option key={x.number} value={x.number}>{x.number}. {x.englishName}</option>)}</select>
        <input className={sel} type="number" min={1} value={cfg.from} onChange={e => set("from", Math.max(1, Number(e.target.value)))} />
        <input className={sel} type="number" min={1} max={30} value={cfg.count} onChange={e => set("count", Math.min(30, Math.max(1, Number(e.target.value))))} />
        <span className="text-xs text-sand-dim">Surah</span><span className="text-xs text-sand-dim">From verse</span><span className="text-xs text-sand-dim">How many</span>
      </div>}
      <select className={sel} value={cfg.hide} onChange={e => set("hide", e.target.value)}>
        <option value="words">{t("Word by word (hide some words)")}</option><option value="verse">{t("Complete verse (translation as clue)")}</option>
      </select>
      {cfg.hide === "words" && <label className="block text-sm">Words hidden: {cfg.level}%<input type="range" min={20} max={100} step={10} value={cfg.level} onChange={e => set("level", Number(e.target.value))} className="w-full accent-red-600" /></label>}
      <label className="flex gap-2 text-sm"><input type="checkbox" checked={cfg.random} onChange={e => set("random", e.target.checked)} /> {t("Random order (default is sequential)")}</label>
      {err && <p className="text-ruby">{err}</p>}
      <button className="btn-red" disabled={busy} onClick={start}>{busy ? t("Loading...") : t("Start session")}</button>
    </div>
  );
}

function Session({ items, hide, level, onExit }: { items: Item[]; hide: string; level: number; onExit: () => void }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [rev, setRev] = useState<Record<number, boolean>>({});
  const [all, setAll] = useState(false);
  const [tally, setTally] = useState({ easy: 0, medium: 0, hard: 0 });
  if (!items.length) return <div><p>{t("No verses to study right now.")}</p><button className="btn mt-3" onClick={onExit}>Back</button></div>;
  if (i >= items.length) return (
    <div className="card space-y-2"><h2 className="text-xl font-bold">{t("Session complete")}</h2>
      <p>Easy: {tally.easy} · Medium: {tally.medium} · Difficult: {tally.hard}</p>
      <p className="text-sm text-sand-dim">Your next reviews are scheduled automatically.</p>
      <button className="btn-red" onClick={onExit}>Done</button></div>
  );
  const it = items[i], a = it.a;
  const submit = (r: Rating) => { rate(`${it.s}:${a.n}`, r); setTally(t => ({ ...t, [r]: t[r] + 1 })); setI(i + 1); setRev({}); setAll(false); };
  const canRate = hide === "words" || all;
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-sm text-sand-dim"><span>{it.name} {it.s}:{a.n}</span><span>{i + 1} / {items.length}</span></div>
      <div className="card">
        {hide === "words" ? (
          <p className="ar text-3xl flex flex-wrap gap-x-3 gap-y-1">
            {a.words.map((w, k) => masked(a.n, k, level) && !rev[k] && !all
              ? <button key={k} onClick={() => setRev(r => ({ ...r, [k]: true }))} className="inline-block h-8 rounded bg-[#b9a5d6] self-center" style={{ width: Math.max(32, w.length * 10) }} aria-label="Reveal word" />
              : <span key={k}>{w}</span>)}
          </p>
        ) : all ? <p className="ar text-3xl">{a.text}</p>
          : <div><p className="text-sand-dim text-sm mb-2">Recite this verse from memory. Clue (translation):</p><p>{a.tr}</p></div>}
      </div>
      <div className="flex flex-wrap gap-2">
        <button className="btn-red" onClick={() => setAll(true)}>Reveal answer</button>
        <button className="btn" onClick={() => new Audio(a.audio).play().catch(() => {})}><Volume2 size={14} /> Listen</button>
        <button className="btn" onClick={onExit}>Stop</button>
      </div>
      <div className={canRate ? "" : "opacity-40 pointer-events-none"}>
        <p className="text-sm text-sand-dim mb-2">{t("How well did you recall it?")}</p>
        <div className="flex gap-2">
          <button className="btn" onClick={() => submit("easy")}>{t("Easy")}</button>
          <button className="btn" onClick={() => submit("medium")}>Medium</button>
          <button className="btn-red" onClick={() => submit("hard")}>Difficult</button>
        </div>
      </div>
    </div>
  );
}
