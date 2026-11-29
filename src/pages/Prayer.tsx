import { useState } from "react";
import { useT } from "../lib/i18n";
import { ALL, fmtLeft, saveLoc, saveMethod, usePrayer } from "../lib/prayer";

const METHODS: [number, string][] = [[19, "Algeria"], [3, "Muslim World League"], [2, "ISNA (North America)"], [5, "Egyptian General Authority"], [4, "Umm al-Qura (Makkah)"]];

export default function Prayer() {
  const t = useT();
  const p = usePrayer();
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [msg, setMsg] = useState("");
  const [adhan, setAdhan] = useState(localStorage.getItem("noor:adhan") === "1");
  const locate = () => navigator.geolocation?.getCurrentPosition(pos => { setMsg(""); saveLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude }); }, () => setMsg(t("Location permission denied. Enter your city below.")));
  const toggle = async () => {
    const v = !adhan; setAdhan(v); localStorage.setItem("noor:adhan", v ? "1" : "0");
    if (v && "Notification" in window && Notification.permission === "default") await Notification.requestPermission();
  };
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("Prayer times")}</h1>
      <div className="card text-center">
        <div className="text-xs text-sand-dim">{t("Now")}{p.data ? ` · ${p.data.tz}` : ""}</div>
        <div className="text-5xl font-bold tabular-nums">{p.clock}</div>
        {p.next && <div className="mt-2 text-sand-dim">{t("Next prayer")}: <b className="text-ruby">{t(p.next.name)} {p.next.time}</b> ({fmtLeft(p.next.left)})</div>}
      </div>
      {p.err && <p className="text-ruby">{t("Could not load prayer times. Check the city or your connection.")}</p>}
      {!p.loc && <p className="text-sand-dim">{t("Set your location")}</p>}
      {p.data && <div className="card divide-y divide-line">
        {ALL.map(n => (
          <div key={n} className={`flex justify-between py-2 px-2 rounded-lg ${p.next?.name === n ? "bg-ruby text-night font-semibold" : ""}`}>
            <span>{t(n)}</span><span className="tabular-nums">{p.data!.t[n]}</span>
          </div>
        ))}
      </div>}
      <div className="card space-y-3">
        <button className="btn-red" onClick={locate}>{t("Use my location")}</button>
        {msg && <p className="text-sm text-ruby">{msg}</p>}
        <div className="grid grid-cols-2 gap-2">
          <input className="inp" placeholder={t("City")} value={city} onChange={e => setCity(e.target.value)} />
          <input className="inp" placeholder={t("Country")} value={country} onChange={e => setCountry(e.target.value)} />
        </div>
        <button className="btn" disabled={!city.trim()} onClick={() => saveLoc({ city: city.trim(), country: country.trim() })}>{t("Set location")}</button>
        <label className="block text-sm">{t("Calculation method")}
          <select className="inp w-full mt-1" value={p.method} onChange={e => saveMethod(Number(e.target.value))}>{METHODS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
        </label>
      </div>
      <div className="card">
        <label className="flex items-center gap-3"><input type="checkbox" checked={adhan} onChange={toggle} /> {t("Adhan alert")}</label>
        <p className="text-xs text-sand-dim mt-2">Browser notification + sound at prayer time while Noor is open. Add a licensed recording as <code>public/adhan.mp3</code> to hear the adhan.</p>
      </div>
    </div>
  );
}
