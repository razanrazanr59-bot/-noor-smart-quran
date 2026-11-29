import { useEffect, useRef, useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Repeat } from "lucide-react";
import { Ayah, Surah, getReciters, getSurah, getSurahs } from "../lib/api";
import { update } from "../lib/store";
import { useT } from "../lib/i18n";

export default function Listen() {
  const t = useT();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [recs, setRecs] = useState<any[]>([]);
  const [s, setS] = useState(1);
  const [rec, setRec] = useState("ar.alafasy");
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null);
  const [i, setI] = useState(0);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [rep, setRep] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [pos, setPos] = useState({ c: 0, d: 0 });
  const [err, setErr] = useState(false);
  const au = useRef<HTMLAudioElement>(null);
  const acc = useRef(0), lastT = useRef(0);

  useEffect(() => { getSurahs().then(setSurahs).catch(() => setErr(true)); getReciters().then(setRecs).catch(() => {}); }, []);
  useEffect(() => { setAyahs(null); setI(0); setErr(false); getSurah(s, "en.sahih", rec).then(setAyahs).catch(() => setErr(true)); }, [s, rec]);
  useEffect(() => { if (au.current) au.current.playbackRate = speed; }, [speed, i, ayahs]);
  useEffect(() => { // flush listening time to the stats every 10 s
    const flush = () => { const v = Math.round(acc.current); if (v >= 1) { acc.current = 0; update(x => ({ ...x, listenSec: x.listenSec + v })); } };
    const id = setInterval(flush, 10000);
    return () => { clearInterval(id); flush(); };
  }, []);
  const cur = ayahs?.[i];
  const next = () => ayahs && setI(Math.min(ayahs.length - 1, i + 1));
  const toggle = () => { if (!au.current) return; setStarted(true); au.current.paused ? au.current.play().catch(() => {}) : au.current.pause(); };
  const fmt = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t("Listening center")}</h1>
      <div className="grid grid-cols-2 gap-2">
        <select className="inp" aria-label={t("Surah")} value={s} onChange={e => setS(Number(e.target.value))}>{surahs.map(x => <option key={x.number} value={x.number}>{x.number}. {x.englishName} - {x.name}</option>)}</select>
        <select className="inp" aria-label={t("Reciter")} value={rec} onChange={e => setRec(e.target.value)}>
          {(recs.length ? recs : [{ identifier: "ar.alafasy", englishName: "Mishary Alafasy" }]).map(x => <option key={x.identifier} value={x.identifier}>{x.englishName}</option>)}
        </select>
      </div>
      {err && <p>{t("Could not load this surah. Check your connection.")}</p>}
      {!ayahs && !err && <p className="text-sand-dim">{t("Loading...")}</p>}
      {cur && <>
        <div className="card text-center">
          <p className="ar text-3xl">{cur.text}</p><p className="text-sm text-sand-dim mt-2">{cur.tr}</p>
          <audio ref={au} src={cur.audio} autoPlay={started}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onEnded={() => (rep ? au.current && (au.current.currentTime = 0, au.current.play()) : next())}
            onTimeUpdate={e => { const c = e.currentTarget.currentTime, d = c - lastT.current; if (d > 0 && d < 1.5) acc.current += d; lastT.current = c; setPos({ c, d: e.currentTarget.duration || 0 }); }} />
          <input type="range" className="w-full mt-4 accent-[#D9B46A]" min={0} max={pos.d || 1} step={0.1} value={pos.c} onChange={e => { if (au.current) au.current.currentTime = Number(e.target.value); }} />
          <div className="flex justify-between text-xs text-sand-dim"><span>{fmt(pos.c)}</span><span>{i + 1} / {ayahs!.length}</span><span>{fmt(pos.d)}</span></div>
          <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
            <button className="btn" aria-label={t("Previous")} onClick={() => setI(Math.max(0, i - 1))}><SkipBack size={16} className="rtl:rotate-180" /></button>
            <button className="btn-red" onClick={toggle}>{playing ? <Pause size={16} /> : <Play size={16} />} {playing ? t("Pause") : t("Play")}</button>
            <button className="btn" aria-label={t("Next")} onClick={next}><SkipForward size={16} className="rtl:rotate-180" /></button>
            <button className={`btn ${rep ? "border-ruby text-ruby" : ""}`} onClick={() => setRep(!rep)}><Repeat size={14} /> {t("Repeat verse")}</button>
            <select className="inp" aria-label={t("Speed")} value={speed} onChange={e => setSpeed(Number(e.target.value))}>{[0.75, 1, 1.25, 1.5].map(v => <option key={v} value={v}>{v}x</option>)}</select>
          </div>
        </div>
        <div className="grid gap-1 max-h-72 overflow-auto">
          {ayahs!.map((a, k) => <button key={a.n} onClick={() => { setStarted(true); setI(k); }} className={`ar text-right text-lg px-3 py-1 rounded-lg ${k === i ? "bg-line border border-ruby" : "hover:bg-line"}`}>{a.text} ﴿{a.n}﴾</button>)}
        </div>
      </>}
    </div>
  );
}
