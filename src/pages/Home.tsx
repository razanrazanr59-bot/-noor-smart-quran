import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Brain, Sparkles, ScrollText, Clock, Compass, Play, Pause, Star, Trophy, Search, Headphones, Library, BarChart3, User } from "lucide-react";
import { getAyahOfDay } from "../lib/api";
import { dueKeys, streak, useStore } from "../lib/store";
import { fmtLeft, usePrayer } from "../lib/prayer";
import { useT } from "../lib/i18n";

const TILES = [["/quran", "Quran", BookOpen], ["/hifz", "Hifz", Brain], ["/dhikr", "Dhikr", Sparkles], ["/tafsir", "Tafsir", ScrollText], ["/prayer", "Prayer times", Clock], ["/qibla", "Qibla", Compass]] as const;
const MORE = [["/quiz", "Challenges", Trophy], ["/search", "Search", Search], ["/listen", "Listening", Headphones], ["/library", "Library", Library], ["/progress", "Statistics", BarChart3], ["/profile", "Profile", User]] as const;

export default function Home() {
  const s = useStore();
  const t = useT();
  const p = usePrayer();
  const [a, setA] = useState<any>(null);
  const [err, setErr] = useState(false);
  const [on, setOn] = useState(false);
  const au = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { getAyahOfDay().then(setA).catch(() => setErr(true)); return () => au.current?.pause(); }, []);
  const listen = () => {
    if (!a) return;
    if (on) { au.current?.pause(); setOn(false); return; }
    const x = new Audio(a.audio); au.current = x; x.onended = () => setOn(false);
    x.play().then(() => setOn(true)).catch(() => setOn(false));
  };
  const studied = Object.keys(s.cards).length, mem = Object.values(s.cards).filter(c => c.box >= 3).length;
  const pct = studied ? Math.round((mem / studied) * 100) : 0;
  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="min-h-[46vh] flex flex-col items-center justify-end pb-2 text-center">
        <div className="text-5xl font-bold tracking-widest text-ruby [text-shadow:0_2px_14px_rgba(16,27,60,.95)]">NOOR</div>
        <div className="ar text-3xl text-ruby leading-none [text-shadow:0_2px_14px_rgba(16,27,60,.95)]">نور</div>
        <div className="text-sm text-sand mt-1 [text-shadow:0_2px_14px_rgba(16,27,60,.95)]">{t("Learn · Pray · Grow")}</div>
        <div className="flex gap-2 mt-3 text-xs">
          <span className="card !py-1 !px-3 !rounded-full tabular-nums">{t("Now")} {p.clock}</span>
          <span className="card !py-1 !px-3 !rounded-full">🔥 {streak(s)} · {dueKeys(s).length} ↻</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card text-center">
          <div className="flex items-center justify-center gap-2 font-semibold"><Star size={16} className="text-[#e8b04b]" fill="currentColor" /> {t("Verse of the day")}</div>
          {err && <p className="text-sm mt-2">{t("Could not load the verse. Check your connection.")}</p>}
          {!a && !err && <p className="text-sand-dim mt-2">{t("Loading...")}</p>}
          {a && <>
            <p className="ar text-3xl mt-2">{a.text}</p>
            <p className="text-sm text-sand-dim">{a.tr}</p>
            <div className="flex justify-between items-center mt-3 text-xs text-sand-dim">
              <Link to={`/tafsir?s=${a.s}&n=${a.n}`} className="underline">{a.name} {a.s}:{a.n}</Link>
              <button className="btn-red !rounded-full !p-2" onClick={listen} aria-label={t("Listen")}>{on ? <Pause size={16} /> : <Play size={16} />}</button>
            </div>
          </>}
        </div>

        <Link to="/prayer" className="card flex flex-col justify-between hover:bg-line">
          <div className="font-semibold">{t("Next prayer")}</div>
          {p.next ? (
            <div className="flex items-end justify-between mt-3">
              <div><div className="text-sm text-sand-dim">{t(p.next.name)}</div><div className="text-4xl font-bold tabular-nums">{p.next.time}</div></div>
              <div className="bg-[#f6c9b8] text-[#2b3a67] rounded-full px-3 py-1 text-sm font-semibold">{fmtLeft(p.next.left)}</div>
            </div>
          ) : <p className="text-sm text-sand-dim mt-3">{p.err ? t("Could not load prayer times. Check the city or your connection.") : t("Set your location")}</p>}
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {TILES.map(([to, l, Icon]) => (
          <div key={to}>
            <Link to={to} className="card flex flex-col items-center gap-2 py-5 hover:bg-line"><Icon size={26} className="text-sand" /><span className="text-sm font-semibold text-center">{t(l)}</span></Link>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="flex justify-between text-sm mb-2"><span className="font-semibold">{t("My memorization progress")}</span><span className="text-ruby font-bold">{pct}%</span></div>
        <div className="h-3 rounded-full bg-line overflow-hidden"><div className="h-3 bg-ruby rounded-full" style={{ width: `${pct}%` }} /></div>
        <div className="text-xs text-sand-dim mt-2">{mem} / {studied}</div>
      </div>
      <div className="flex flex-wrap gap-2 justify-center">{MORE.map(([to, l, Icon]) => <Link key={to} to={to} className="btn"><Icon size={14} /> {t(l)}</Link>)}</div>
    </div>
  );
}
