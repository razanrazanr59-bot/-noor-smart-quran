import { useEffect, useState } from "react";
// Prayer times + Qibla: Aladhan API (https://aladhan.com/prayer-times-api). Public, no key.
export const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export const ALL = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
export type Loc = { lat?: number; lng?: number; city?: string; country?: string };
export type Times = { t: Record<string, string>; tz: string; lat: number; lng: number };
const LK = "noor:loc", MK = "noor:method";
export const loadLoc = (): Loc | null => { try { return JSON.parse(localStorage.getItem(LK) || "null"); } catch { return null; } };
export const loadMethod = () => Number(localStorage.getItem(MK)) || 3;
const ping = () => window.dispatchEvent(new Event("noor-loc"));
export const saveLoc = (l: Loc) => { try { localStorage.setItem(LK, JSON.stringify(l)); } catch {} ping(); };
export const saveMethod = (m: number) => { try { localStorage.setItem(MK, String(m)); } catch {} ping(); };

const cache = new Map<string, Promise<Times>>();
function fetchTimes(l: Loc, m: number): Promise<Times> {
  const d = new Date(), p = (n: number) => String(n).padStart(2, "0");
  const ds = `${p(d.getDate())}-${p(d.getMonth() + 1)}-${d.getFullYear()}`;
  const key = JSON.stringify([l, m, ds]);
  if (!cache.has(key)) {
    const q = l.lat != null ? `timings/${ds}?latitude=${l.lat}&longitude=${l.lng}&method=${m}`
      : `timingsByCity/${ds}?city=${encodeURIComponent(l.city || "")}&country=${encodeURIComponent(l.country || "")}&method=${m}`;
    cache.set(key, fetch("https://api.aladhan.com/v1/" + q).then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(j => {
      const t: Record<string, string> = {};
      ALL.forEach(n => (t[n] = String(j.data.timings[n]).split(" ")[0]));
      return { t, tz: j.data.meta.timezone, lat: Number(j.data.meta.latitude), lng: Number(j.data.meta.longitude) };
    }).catch(e => { cache.delete(key); throw e; }));
  }
  return cache.get(key)!;
}
export const fmtLeft = (s: number) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h ${m}min` : `${m}min`; };

export function usePrayer() {
  const [loc, setLoc] = useState(loadLoc());
  const [method, setMethod] = useState(loadMethod());
  const [data, setData] = useState<Times | null>(null);
  const [err, setErr] = useState(false);
  const [tick, setTick] = useState(Date.now());
  useEffect(() => { const f = () => { setLoc(loadLoc()); setMethod(loadMethod()); }; window.addEventListener("noor-loc", f); return () => window.removeEventListener("noor-loc", f); }, []);
  useEffect(() => { if (!loc) { setData(null); return; } setErr(false); fetchTimes(loc, method).then(setData).catch(() => setErr(true)); }, [loc, method]);
  useEffect(() => { const i = setInterval(() => setTick(Date.now()), 1000); return () => clearInterval(i); }, []);
  let h = 0, m = 0, s = 0;
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: data?.tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).formatToParts(new Date(tick));
    const g = (x: string) => Number(parts.find(p => p.type === x)?.value) % 24;
    h = g("hour"); m = g("minute"); s = g("second");
  } catch {}
  const pad = (n: number) => String(n).padStart(2, "0");
  const clock = `${pad(h)}:${pad(m)}:${pad(s)}`, nowSec = h * 3600 + m * 60 + s;
  let next: { name: string; time: string; left: number } | null = null;
  if (data) {
    const sec = (n: string) => { const [a, b] = data.t[n].split(":").map(Number); return a * 3600 + b * 60; };
    const nm = PRAYERS.find(n => sec(n) > nowSec) || "Fajr";
    next = { name: nm, time: data.t[nm], left: sec(nm) > nowSec ? sec(nm) - nowSec : sec(nm) + 86400 - nowSec };
  }
  return { loc, data, err, clock, next, method };
}
