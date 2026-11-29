import { createContext, ReactNode, useContext, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useT } from "./i18n";

// Prayer times and Qibla: AlAdhan API (https://aladhan.com/prayer-times-api), method 3 (Muslim World League).
const A = "https://api.aladhan.com/v1";
const LK = "noor:loc", AK = "noor:adhan";
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const ds = (d: Date) => `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
const read = (k: string, f: any) => { try { return JSON.parse(localStorage.getItem(k) || "null") ?? f; } catch { return f; } };
export const hms = (s: number) => [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(x => String(x).padStart(2, "0")).join(":");

function chime() {
  try {
    const c = new ((window as any).AudioContext || (window as any).webkitAudioContext)();
    [523, 659, 784].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + i * 0.5;
      o.frequency.value = f; g.gain.setValueAtTime(0.2, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.2);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 1.3);
    });
  } catch {}
}

function useInner() {
  const [loc, setLocS] = useState<any>(() => read(LK, null));
  const [data, setData] = useState<any>(null);
  const [qibla, setQibla] = useState<number | null>(null);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(new Date());
  const [adhan, setAdhanS] = useState<{ on: boolean; url: string }>(() => read(AK, { on: false, url: "" }));
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i); }, []);
  const setLoc = (l: any) => { localStorage.setItem(LK, JSON.stringify(l)); setLocS(l); };
  const setAdhan = (a: any) => { localStorage.setItem(AK, JSON.stringify(a)); setAdhanS(a); };
  const locate = () => {
    setErr("");
    if (!navigator.geolocation) { setErr("geo"); return; }
    navigator.geolocation.getCurrentPosition(p => setLoc({ lat: p.coords.latitude, lng: p.coords.longitude, label: "GPS" }), () => setErr("geo"), { timeout: 10000 });
  };
  useEffect(() => {
    if (!loc) return;
    setErr(""); setData(null);
    const day = ds(new Date());
    const url = loc.lat != null ? `${A}/timings/${day}?latitude=${loc.lat}&longitude=${loc.lng}&method=3`
      : `${A}/timingsByCity/${day}?city=${encodeURIComponent(loc.city)}&country=${encodeURIComponent(loc.country)}&method=3`;
    fetch(url).then(r => r.json()).then(j => {
      if (j.code !== 200) throw new Error();
      const m = j.data.meta, h = j.data.date.hijri;
      setData({ tm: j.data.timings, tz: m.timezone, hijri: `${h.day} ${h.month.en} ${h.year}`, hijriAr: `${h.day} ${h.month.ar} ${h.year}` });
      fetch(`${A}/qibla/${m.latitude}/${m.longitude}`).then(r => r.json()).then(q => setQibla(q.data.direction)).catch(() => {});
    }).catch(() => setErr("api"));
  }, [loc]);

  // "now" expressed in the prayer location's time zone
  const clock = data?.tz ? new Date(now.toLocaleString("en-US", { timeZone: data.tz })) : now;
  const sec = clock.getHours() * 3600 + clock.getMinutes() * 60 + clock.getSeconds();
  const clean = (s: string) => s.split(" ")[0];
  const at = (s: string) => { const [h, m] = clean(s).split(":").map(Number); return h * 3600 + m * 60; };
  let next: { name: string; time: string; left: number } | null = null;
  if (data) {
    const up = PRAYERS.find(n => at(data.tm[n]) > sec);
    next = up ? { name: up, time: clean(data.tm[up]), left: at(data.tm[up]) - sec } : { name: "Fajr", time: clean(data.tm.Fajr), left: at(data.tm.Fajr) + 86400 - sec };
  }
  return { loc, setLoc, locate, data, qibla, err, now: clock, sec, next, adhan, setAdhan, clean, at };
}

const Ctx = createContext<ReturnType<typeof useInner> | null>(null);
export const usePrayer = () => useContext(Ctx)!;

export function PrayerProvider({ children }: { children: ReactNode }) {
  const p = useInner();
  const t = useT();
  const fired = useRef("");
  const [alertName, setAlert] = useState("");
  useEffect(() => {
    if (!p.data || !p.adhan.on) return;
    const hit = PRAYERS.find(n => p.at(p.data.tm[n]) === p.sec);
    if (hit && fired.current !== ds(new Date()) + hit) {
      fired.current = ds(new Date()) + hit;
      setAlert(hit);
      if (p.adhan.url) new Audio(p.adhan.url).play().catch(chime); else chime();
      try { if (Notification.permission === "granted") new Notification(`${t("It is time for")} ${t(hit)}`); } catch {}
    }
  }, [p.sec]);
  return (
    <Ctx.Provider value={p}>
      {children}
      {alertName && (
        <div className="fixed top-3 inset-x-3 z-50 mx-auto max-w-md card !border-2 !border-gold flex items-center justify-between">
          <b>{t("It is time for")} {t(alertName)}</b>
          <button className="btn" aria-label="Close" onClick={() => setAlert("")}><X size={14} /></button>
        </div>
      )}
    </Ctx.Provider>
  );
}
