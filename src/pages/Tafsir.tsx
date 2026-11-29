import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Ayah, Surah, getEditions, getSurah, getSurahs, getTafsir } from "../lib/api";
import { useT } from "../lib/i18n";

export default function Tafsir() {
  const t = useT();
  const [sp] = useSearchParams();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [eds, setEds] = useState<any[]>([]);
  const [trs, setTrs] = useState<any[]>([]);
  const [s, setS] = useState(Number(sp.get("s")) || 1);
  const [n, setN] = useState(Number(sp.get("n")) || 1);
  const [ed, setEd] = useState("ar.muyassar");
  const [tr, setTr] = useState("en.sahih");
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    getSurahs().then(setSurahs).catch(() => setErr(true));
    getEditions("tafsir").then(setEds).catch(() => {});
    getEditions("translation").then(e => setTrs(e.filter(x => ["en", "fr"].includes(x.language)))).catch(() => {});
  }, []);
  useEffect(() => { setAyahs(null); getSurah(s, tr).then(setAyahs).catch(() => setErr(true)); }, [s, tr]);
  useEffect(() => { setText(null); getTafsir(s, n, ed).then(setText).catch(() => setText("")); }, [s, n, ed]);
  const max = surahs.find(x => x.number === s)?.numberOfAyahs || 1;
  const a = ayahs?.find(x => x.n === n);
  const e = eds.find(x => x.identifier === ed);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t("Tafsir")}</h1>
      <div className="grid grid-cols-2 gap-2">
        <select className="inp" value={s} onChange={x => { setS(Number(x.target.value)); setN(1); }}>{surahs.map(x => <option key={x.number} value={x.number}>{x.number}. {x.englishName}</option>)}</select>
        <select className="inp" value={n} onChange={x => setN(Number(x.target.value))}>{Array.from({ length: max }, (_, i) => <option key={i} value={i + 1}>{t("Verse")} {i + 1}</option>)}</select>
        <select className="inp" value={ed} onChange={x => setEd(x.target.value)}>
          {(eds.length ? eds : [{ identifier: "ar.muyassar", englishName: "Tafsir al-Muyassar", language: "ar" }]).map(x => <option key={x.identifier} value={x.identifier}>{x.englishName} ({x.language})</option>)}
        </select>
        <select className="inp" value={tr} onChange={x => setTr(x.target.value)}>
          <option value="en.sahih">Sahih International (en)</option>
          {trs.filter(x => x.identifier !== "en.sahih").map(x => <option key={x.identifier} value={x.identifier}>{x.name} ({x.language})</option>)}
        </select>
      </div>
      <div className="card">
        {err && <p>{t("Could not load this surah. Check your connection.")}</p>}
        {!a && !err && <p className="text-sand-dim">{t("Loading...")}</p>}
        {a && <><p className="ar text-3xl text-right">{a.text} <span className="text-sand-dim text-base">﴿{a.n}﴾</span></p><p className="mt-2 text-sm">{a.tr}</p></>}
      </div>
      <div className="card">
        <div className="text-sm text-sand-dim mb-2">{t("Tafsir source")}: {e?.englishName || ed} ({ed}), AlQuran Cloud</div>
        {text === null ? <p className="text-sand-dim">{t("Loading...")}</p> : text ? <p className={e?.language === "ar" || !e ? "ar text-xl text-right" : "leading-7"}>{text}</p> : <p>{t("Tafsir unavailable")}</p>}
      </div>
      <div className="flex justify-between">
        <button className="btn" disabled={n <= 1} onClick={() => setN(n - 1)}><ChevronLeft size={16} className="rtl:rotate-180" /> {t("Previous")}</button>
        <button className="btn" disabled={n >= max} onClick={() => setN(n + 1)}>{t("Next")} <ChevronRight size={16} className="rtl:rotate-180" /></button>
      </div>
    </div>
  );
}
