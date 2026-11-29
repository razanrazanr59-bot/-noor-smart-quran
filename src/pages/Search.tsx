import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getEditions, searchVerses } from "../lib/api";
import { useT } from "../lib/i18n";

export default function SearchPage() {
  const t = useT();
  const [q, setQ] = useState("");
  const [ed, setEd] = useState("en.sahih");
  const [trs, setTrs] = useState<any[]>([]);
  const [res, setRes] = useState<any[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { getEditions("translation").then(e => setTrs(e.filter(x => ["en", "fr"].includes(x.language)))).catch(() => {}); }, []);
  useEffect(() => {
    if (q.trim().length < 3) { setRes(null); return; }
    setBusy(true);
    const id = setTimeout(() => searchVerses(q.trim(), ed).then(r => setRes(r.slice(0, 30))).finally(() => setBusy(false)), 400);
    return () => clearTimeout(id);
  }, [q, ed]);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t("Search")}</h1>
      <div className="flex gap-2">
        <input className="inp flex-1" placeholder={t("Search the Quran")} value={q} onChange={e => setQ(e.target.value)} />
        <select className="inp" value={ed} onChange={e => setEd(e.target.value)}>
          <option value="en.sahih">Sahih International (en)</option>
          <option value="quran-simple">القرآن (ar)</option>
          {trs.filter(x => x.identifier !== "en.sahih").map(x => <option key={x.identifier} value={x.identifier}>{x.name} ({x.language})</option>)}
        </select>
      </div>
      {busy && <p className="text-sand-dim">{t("Loading...")}</p>}
      {res && !res.length && !busy && <p className="text-sand-dim">{t("No verse found.")}</p>}
      {res?.map(h => (
        <div key={h.number} className="card">
          <p className={ed === "quran-simple" ? "ar text-2xl text-right" : "text-sm"}>{h.text}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-sand-dim">{h.surah.englishName} {h.surah.number}:{h.numberInSurah}</span>
            <span className="flex gap-2">
              <Link className="btn" to={`/quran/${h.surah.number}`}>{t("Open")}</Link>
              <Link className="btn" to={`/tafsir?s=${h.surah.number}&n=${h.numberInSurah}`}>{t("Tafsir")}</Link>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
