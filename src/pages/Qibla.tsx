import { useEffect, useState } from "react";
import { useT } from "../lib/i18n";
import { usePrayer } from "../lib/prayer";

export default function Qibla() {
  const t = useT();
  const p = usePrayer();
  const [dir, setDir] = useState<number | null>(null);
  const [err, setErr] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  useEffect(() => {
    if (!p.data) return;
    fetch(`https://api.aladhan.com/v1/qibla/${p.data.lat}/${p.data.lng}`).then(r => r.json()).then(j => setDir(j.data.direction)).catch(() => setErr(true));
  }, [p.data?.lat, p.data?.lng]);
  useEffect(() => {
    const f = (e: any) => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? (360 - e.alpha) % 360 : null); if (h != null) setHeading(h); };
    window.addEventListener("deviceorientationabsolute", f, true); window.addEventListener("deviceorientation", f, true);
    return () => { window.removeEventListener("deviceorientationabsolute", f, true); window.removeEventListener("deviceorientation", f, true); };
  }, []);
  const enable = async () => { const D: any = (window as any).DeviceOrientationEvent; if (D && typeof D.requestPermission === "function") { try { await D.requestPermission(); } catch {} } };
  const dial = -(heading || 0), needle = (dir ?? 0) - (heading || 0);
  return (
    <div className="space-y-4 text-center">
      <h1 className="text-2xl font-bold">{t("Qibla direction")}</h1>
      {!p.loc && <p className="text-sand-dim">{t("Set your location")}</p>}
      {err && <p className="text-ruby">{t("Could not load prayer times. Check the city or your connection.")}</p>}
      <div className="card relative w-72 h-72 mx-auto !rounded-full !p-0">
        <div className="absolute inset-0 transition-transform duration-300" style={{ transform: `rotate(${dial}deg)` }}>
          {["N", "E", "S", "W"].map((l, i) => <span key={l} className="absolute text-xs text-sand-dim" style={{ left: "50%", top: "50%", transform: `translate(-50%,-50%) rotate(${i * 90}deg) translateY(-122px)` }}>{l}</span>)}
        </div>
        <div className="absolute inset-0 transition-transform duration-300" style={{ transform: `rotate(${needle}deg)` }}>
          <div className="absolute left-1/2 top-6 -translate-x-1/2 w-6 h-6 rounded-full bg-ruby shadow-[0_0_18px_#e8bc78]" />
          <div className="absolute left-1/2 top-12 bottom-1/2 w-0.5 -translate-x-1/2 bg-ruby/50" />
        </div>
        <div className="absolute inset-0 grid place-items-center"><div><div className="text-4xl font-bold">{dir != null ? `${Math.round(dir)}°` : "--"}</div><div className="text-xs text-sand-dim">{t("Qibla")}</div></div></div>
      </div>
      <button className="btn-red" onClick={enable}>{t("Enable compass")}</button>
      <p className="text-xs text-sand-dim">{heading == null ? "Without a compass sensor the gold dot shows the bearing from north." : "Turn until the gold dot points up."}</p>
    </div>
  );
}
