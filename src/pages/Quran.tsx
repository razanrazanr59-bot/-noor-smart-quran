import { useT } from "../lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Play, Pause, Bookmark, Copy, Info, Brain, ChevronLeft, ChevronRight } from "lucide-react";
import { Ayah, Surah, getEditions, getSurah, getSurahs, getTafsir, searchVerses } from "../lib/api";
import { update, useStore } from "../lib/store";

export function QuranList() {
  const t = useT();
  const [list, setList] = useState<Surah[]>([]);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<any[] | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { getSurahs().then(setList).catch(() => setErr(true)); }, []);
  useEffect(() => {
    if (q.trim().length < 3) { setHits(null); return; }
    const t = setTimeout(() => searchVerses(q.trim()).then(h => setHits(h.slice(0, 20))), 400);
    return () => clearTimeout(t);
  }, [q]);
  const f = list.filter(x => !q || x.englishName.toLowerCase().includes(q.toLowerCase()) || x.name.includes(q) || String(x.number) === q.trim());
  return (
    <div>
      <h1 className="text-2xl font-bold mb-3">Quran</h1>
      <input autoFocus={new URLSearchParams(location.search).has("search")} className="inp w-full mb-4" placeholder={t("Search a surah (name or number) or a word in the translation")} value={q} onChange={e => setQ(e.target.value)} />
      {err && <p>{t("Could not load surahs. Check your connection.")}</p>}
      {!list.length && !err && <p className="text-sand-dim">{t("Loading...")}</p>}
      <div className="grid gap-2">
        {f.map(x => (
          <Link key={x.number} to={`/quran/${x.number}`} className="card flex items-center gap-3 hover:bg-line transition">
            <span className="w-8 text-sand-dim">{x.number}</span>
            <span className="flex-1"><b>{x.englishName}</b><br /><span className="text-xs text-sand-dim">{x.englishNameTranslation} · {x.numberOfAyahs} verses · {x.revelationType}</span></span>
            <span className="ar text-2xl">{x.name}</span>
          </Link>
        ))}
      </div>
      {hits && <>
        <h2 className="font-semibold mt-6 mb-2">Verses matching "{q}" (Sahih International)</h2>
        {!hits.length && <p className="text-sand-dim">{t("No verse found.")}</p>}
        {hits.map(h => (
          <Link key={h.number} to={`/quran/${h.surah.number}`} className="card block mb-2 hover:bg-line">
            <p className="text-sm">{h.text}</p><p className="text-xs text-sand-dim mt-1">{h.surah.englishName} {h.surah.number}:{h.numberInSurah}</p>
          </Link>
        ))}
      </>}
    </div>
  );
}

export function Reader() {
  const t = useT();
  useEffect(() => { const id = setInterval(() => { if (document.visibilityState === "visible") update(x => ({ ...x, readSec: x.readSec + 15 })); }, 15000); return () => clearInterval(id); }, []);
  const n = Number(useParams().id);
  const nav = useNavigate();
  const s = useStore();
  const [surah, setSurah] = useState<Surah | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null);
  const [err, setErr] = useState(false);
  const [tr, setTr] = useState("en.sahih");
  const [trs, setTrs] = useState<any[]>([]);
  const [eds, setEds] = useState<any[]>([]);
  const [tafEd, setTafEd] = useState("ar.muyassar");
  const [taf, setTaf] = useState<Record<number, string>>({});
  const [playing, setPlaying] = useState<number | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ref = useRef<Ayah[] | null>(null);

  useEffect(() => {
    getEditions("translation").then(e => setTrs(e.filter(x => ["en", "fr"].includes(x.language)))).catch(() => {});
    getEditions("tafsir").then(setEds).catch(() => {});
  }, []);
  useEffect(() => {
    setAyahs(null); setErr(false); setTaf({}); setPlaying(null);
    getSurahs().then(l => setSurah(l.find(x => x.number === n) || null)).catch(() => {});
    getSurah(n, tr).then(a => { setAyahs(a); ref.current = a; }).catch(() => setErr(true));
    update(st => ({ ...st, reads: st.reads + 1, last: st.last?.s === n ? st.last : { s: n, n: 1, name: "" } }));
    return () => { audio.current?.pause(); };
  }, [n, tr]);
  useEffect(() => { if (surah) update(st => st.last?.s === n ? { ...st, last: { ...st.last, name: surah.englishName } } : st); }, [surah]);

  const play = (i: number) => {
    const list = ref.current;
    audio.current?.pause();
    if (!list || i >= list.length) { setPlaying(null); return; }
    const a = new Audio(list[i].audio);
    audio.current = a;
    a.onended = () => play(i + 1);
    a.onerror = () => setPlaying(null);
    a.play().catch(() => setPlaying(null));
    setPlaying(i);
    update(st => ({ ...st, last: { s: n, n: list[i].n, name: surah?.englishName || "" } }));
    document.getElementById("ay" + i)?.scrollIntoView({ behavior: "auto", block: "center" });
  };
  const toggle = (i: number) => { if (playing === i) { audio.current?.pause(); setPlaying(null); } else play(i); };
  const loadTaf = (a: Ayah) => {
    if (taf[a.n]) { setTaf(t => { const c = { ...t }; delete c[a.n]; return c; }); return; }
    getTafsir(n, a.n, tafEd).then(x => setTaf(t => ({ ...t, [a.n]: x }))).catch(() => setTaf(t => ({ ...t, [a.n]: "Could not load this tafsir." })));
  };
  const mark = (key: string) => update(st => ({ ...st, bookmarks: st.bookmarks.includes(key) ? st.bookmarks.filter(b => b !== key) : [...st.bookmarks, key] }));
  const edName = eds.find(e => e.identifier === tafEd)?.englishName || tafEd;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <button className="btn" onClick={() => nav(`/quran/${Math.max(1, n - 1)}`)}><ChevronLeft size={16} className="rtl:rotate-180" /></button>
        <div className="text-center"><div className="ar text-3xl">{surah?.name}</div><div className="text-sm text-sand-dim">{surah?.englishName} · {surah?.numberOfAyahs} verses</div></div>
        <button className="btn" onClick={() => nav(`/quran/${Math.min(114, n + 1)}`)}><ChevronRight size={16} className="rtl:rotate-180" /></button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <select className="inp" value={tr} onChange={e => setTr(e.target.value)}>
          <option value="en.sahih">Sahih International (en)</option>
          {trs.filter(x => x.identifier !== "en.sahih").map(x => <option key={x.identifier} value={x.identifier}>{x.name} ({x.language})</option>)}
        </select>
        <select className="inp" value={tafEd} onChange={e => { setTafEd(e.target.value); setTaf({}); }}>
          {(eds.length ? eds : [{ identifier: "ar.muyassar", englishName: "Tafsir al-Muyassar" }]).map(x => <option key={x.identifier} value={x.identifier}>{x.englishName}</option>)}
        </select>
        <button className="btn" onClick={() => update(st => ({ ...st, font: Math.max(22, st.font - 4) }))}>A-</button>
        <button className="btn" onClick={() => update(st => ({ ...st, font: Math.min(56, st.font + 4) }))}>A+</button>
        <button className="btn-red" onClick={() => toggle(0)}><Play size={16} /> {t("Play surah")}</button>
      </div>
      {err && <p>{t("Could not load this surah. Check your connection.")}</p>}
      {!ayahs && !err && <p className="text-sand-dim">{t("Loading...")}</p>}
      {ayahs?.map((a, i) => {
        const key = `${n}:${a.n}`;
        return (
          <div id={"ay" + i} key={a.n} className={`card mb-3 border-2 ${playing === i ? "border-ruby" : ""}`}>
            <p className="ar text-right" style={{ fontSize: s.font }}>{a.text} <span className="text-sand-dim text-base">﴿{a.n}﴾</span></p>
            <p className="text-sm mt-2">{a.tr}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <button className="btn" onClick={() => toggle(i)}>{playing === i ? <Pause size={14} /> : <Play size={14} />} Listen</button>
              <button className="btn" onClick={() => mark(key)}><Bookmark size={14} fill={s.bookmarks.includes(key) ? "currentColor" : "none"} /> {s.bookmarks.includes(key) ? t("Saved") : t("Save")}</button>
              <button className="btn" onClick={() => navigator.clipboard?.writeText(`${a.text} (${surah?.englishName} ${key})`)}><Copy size={14} /> {t("Copy")}</button>
              <button className="btn" onClick={() => loadTaf(a)}><Info size={14} /> Tafsir</button>
              <Link className="btn" to={`/hifz?s=${n}&from=${a.n}`}><Brain size={14} /> Memorize</Link>
            </div>
            {taf[a.n] && <div className="mt-3 border-t border-line pt-3"><p className="ar text-right text-xl">{taf[a.n]}</p><p className="text-xs text-sand-dim">Source: {edName} ({tafEd}) via AlQuran Cloud</p></div>}
          </div>
        );
      })}
    </div>
  );
}
