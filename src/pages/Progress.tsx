import { useT } from "../lib/i18n";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { DAY, dayKey, dueKeys, streak, update, useStore } from "../lib/store";

const MILESTONES = [1, 10, 25, 50, 100, 250];

export default function Progress() {
  const t = useT();
  const s = useStore();
  const cards = Object.entries(s.cards);
  const learned = cards.length;
  const mastered = cards.filter(([, c]) => c.box >= 3).length;
  const due = dueKeys(s).length;
  const hardList = cards.filter(([, c]) => c.hard >= 2).sort((a, b) => b[1].hard - a[1].hard).slice(0, 6);
  const week = Array.from({ length: 7 }, (_, i) => { const t = Date.now() - (6 - i) * DAY; return { d: new Date(t).toLocaleDateString("en", { weekday: "short" }), v: s.days[dayKey(t)] || 0 }; });
  const max = Math.max(1, ...week.map(w => w.v));
  const total = week.reduce((a, w) => a + w.v, 0);
  const st = streak(s);
  const ach = [
    ["First verse studied", learned >= 1], ["10 verses studied", learned >= 10], ["50 verses studied", learned >= 50],
    ["3-day streak", st >= 3], ["7-day streak", st >= 7], ["First quiz played", s.quiz.played >= 1], ["10 verses mastered", mastered >= 10],
  ] as const;
  const nextM = MILESTONES.find(m => m > learned);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{t("Noor Smart Journey")}</h1>
      <p className="text-sand-dim text-sm">Recommendations follow simple, visible rules from your own ratings. No artificial intelligence is used.</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        {[["Studied", learned], ["Mastered", mastered], ["To review", due], ["Streak", st]].map(([l, v]) => <div key={l} className="card"><div className="text-2xl font-bold">{v}</div><div className="text-xs text-sand-dim">{l}</div></div>)}
      </div>
      <div className="card">
        <div className="font-semibold mb-1">Suggested next activity</div>
        {due ? <p>{due} verse(s) are due. Reviewing them now keeps them in memory.</p> : learned ? <p>Nothing is due. Learn new verses to reach {nextM ? `${nextM} studied` : "your next goal"}.</p> : <p>Start by memorizing a few verses of a short surah.</p>}
        <Link to={due ? "/hifz?mode=review" : "/hifz"} className="btn-red mt-3">{due ? t("Start review") : t("Open Hifz")}</Link>
      </div>
      <div className="card">
        <div className="font-semibold mb-3">Weekly report ({total} activities, {s.reads} surah opens in total)</div>
        <div className="flex items-end gap-2 h-28">
          {week.map(w => <div key={w.d} className="flex-1 text-center text-xs"><div className="bg-sand rounded-t" style={{ height: `${(w.v / max) * 80}px`, minHeight: w.v ? 4 : 1 }} /><div className="text-sand-dim mt-1">{w.d}</div><div>{w.v}</div></div>)}
        </div>
      </div>
      <div className="card">
        <div className="font-semibold mb-3">Roadmap (verses studied)</div>
        <div className="flex items-center">
          {MILESTONES.map((m, i) => <div key={m} className="flex-1 flex items-center">
            <div className={`w-8 h-8 rounded-full grid place-items-center text-xs shrink-0 ${learned >= m ? "bg-ruby text-[#0a1311]" : "bg-line"}`}>{learned >= m ? <Check size={14} /> : m}</div>
            {i < MILESTONES.length - 1 && <div className={`h-1 flex-1 ${learned >= MILESTONES[i + 1] ? "bg-ruby" : "bg-line"}`} />}
          </div>)}
        </div>
      </div>
      <div className="card">
        <div className="font-semibold mb-2">{t("Verses you often find difficult")}</div>
        {!hardList.length ? <p className="text-sand-dim text-sm">None yet. A verse appears here after you rate it Difficult twice.</p> :
          hardList.map(([k, c]) => <Link key={k} to={`/quran/${k.split(":")[0]}`} className="block text-sm underline">{k} (difficult {c.hard} times)</Link>)}
      </div>
      <div className="card">
        <div className="font-semibold mb-2">{t("Achievements")}</div>
        <div className="grid sm:grid-cols-2 gap-1 text-sm">{ach.map(([l, ok]) => <div key={l} className={ok ? "" : "text-sand-dim"}>{ok ? "✔" : "○"} {l}</div>)}</div>
        <p className="text-sm text-sand-dim mt-2">Quiz: {s.quiz.correct}/{s.quiz.total} correct in {s.quiz.played} game(s)</p>
      </div>
      <div className="card flex flex-wrap items-center gap-3">
        <label className="text-sm">Daily goal
          <select className="inp ms-2" value={s.goal} onChange={e => update(x => ({ ...x, goal: Number(e.target.value) }))}>{[5, 10, 20, 50].map(g => <option key={g} value={g}>{g} verses</option>)}</select></label>
        <span className="text-sm text-sand-dim">{s.bookmarks.length} saved verse(s)</span>
        <button className="btn-red ms-auto" onClick={() => { if (confirm("Delete all your progress on this device?")) { localStorage.removeItem("noor:v1"); location.reload(); } }}>Reset progress</button>
      </div>
    </div>
  );
}
