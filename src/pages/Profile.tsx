import { update, useStore } from "../lib/store";
import { useT } from "../lib/i18n";

export default function Profile() {
  const t = useT();
  const s = useStore();
  return (
    <div className="space-y-3 max-w-md">
      <h1 className="text-2xl font-bold">{t("Profile")}</h1>
      <label className="block text-sm">{t("Your name")}<input className="inp w-full mt-1" maxLength={30} value={s.name} onChange={e => update(x => ({ ...x, name: e.target.value }))} /></label>
      <label className="block text-sm">{t("Daily goal (verses)")}
        <select className="inp w-full mt-1" value={s.goal} onChange={e => update(x => ({ ...x, goal: Number(e.target.value) }))}>{[5, 10, 20, 50].map(g => <option key={g} value={g}>{g}</option>)}</select></label>
      <label className="block text-sm">{t("Arabic font size")}
        <select className="inp w-full mt-1" value={s.font} onChange={e => update(x => ({ ...x, font: Number(e.target.value) }))}>{[26, 32, 38, 44].map(g => <option key={g} value={g}>{g}</option>)}</select></label>
      <div className="card text-sm">{t("Reading")}: {Math.round(s.readSec / 60)} {t("min")} · {t("Listening")}: {Math.round(s.listenSec / 60)} {t("min")}</div>
    </div>
  );
}
