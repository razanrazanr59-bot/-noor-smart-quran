import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { Ayah, getSurah } from "../lib/api";
import { update, useStore } from "../lib/store";
import { useT } from "../lib/i18n";

export default function Library() {
  const t = useT();
  const s = useStore();
  const [items, setItems] = useState<{ k: string; s: number; a: Ayah }[]>([]);
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    (async () => {
      const by: Record<number, number[]> = {};
      s.bookmarks.forEach(k => { const [a, b] = k.split(":").map(Number); by[a] = (by[a] || []).concat(b); });
      const out: { k: string; s: number; a: Ayah }[] = [];
      try {
        for (const sn of Object.keys(by).map(Number)) {
          const list = await getSurah(sn);
          by[sn].forEach(n => { const a = list.find(x => x.n === n); if (a) out.push({ k: `${sn}:${n}`, s: sn, a }); });
        }
      } catch {}
      setItems(out); setBusy(false);
    })();
  }, [s.bookmarks.join()]);
  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t("Library")}</h1>
      <h2 className="text-sand-dim text-sm">{t("Saved verses")} ({s.bookmarks.length})</h2>
      {busy && s.bookmarks.length > 0 && <p className="text-sand-dim">{t("Loading...")}</p>}
      {!s.bookmarks.length && <p className="text-sand-dim">{t("No saved verses yet. Use the Favorite button in the reader.")}</p>}
      {items.map(({ k, s: sn, a }) => (
        <div key={k} className="card space-y-2">
          <p className="ar text-2xl text-right">{a.text}</p>
          <p className="text-xs text-sand-dim">{k}</p>
          <textarea className="inp w-full" rows={2} placeholder={t("Add a personal note")} value={s.notes[k] || ""} onChange={e => update(x => ({ ...x, notes: { ...x.notes, [k]: e.target.value } }))} />
          <div className="flex gap-2">
            <Link className="btn" to={`/quran/${sn}`}>{t("Open")}</Link>
            <Link className="btn" to={`/tafsir?s=${sn}&n=${a.n}`}>{t("Tafsir")}</Link>
            <button className="btn ms-auto" onClick={() => update(x => ({ ...x, bookmarks: x.bookmarks.filter(b => b !== k) }))}><Trash2 size={14} /> {t("Remove")}</button>
          </div>
        </div>
      ))}
    </div>
  );
}
