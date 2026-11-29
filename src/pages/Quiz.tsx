import { useT } from "../lib/i18n";
import { useEffect, useState } from "react";
import { Surah, getSurah, getSurahs } from "../lib/api";
import { dayKey, update } from "../lib/store";

type Q = { prompt: string; choices: string[]; answer: string; note: string; title: string };
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

// Every question is built from live API data: nothing is typed in by hand.
async function makeQ(surahs: Surah[], hard: boolean): Promise<Q> {
  const sr = pick(surahs.filter(x => x.numberOfAyahs >= 5 && (hard || x.number >= 78)));
  const full = await getSurah(sr.number);
  const kind = pick(["surah", "next", "word"]);
  if (kind === "next") {
    const i = Math.floor(Math.random() * (full.length - 1));
    const wrong = shuffle(full.filter((_, k) => k !== i && k !== i + 1)).slice(0, 3).map(x => x.text);
    if (wrong.length === 3) return { title: "Choose the verse that comes next", prompt: full[i].text, choices: shuffle([full[i + 1].text, ...wrong]), answer: full[i + 1].text, note: `${sr.englishName} ${sr.number}:${full[i + 1].n}` };
  }
  if (kind === "word") {
    const a = pick(full.filter(x => x.words.length >= 5));
    const k = Math.floor(Math.random() * a.words.length), w = a.words[k];
    const others = Array.from(new Set(full.flatMap(x => x.words).filter(x => x !== w)));
    if (others.length >= 3) return { title: "Complete the missing word", prompt: a.words.map((x, j) => j === k ? "_____" : x).join(" "), choices: shuffle([w, ...shuffle(others).slice(0, 3)]), answer: w, note: `${sr.englishName} ${sr.number}:${a.n}` };
  }
  const a = pick(full);
  const others = shuffle(surahs.filter(x => x.number !== sr.number)).slice(0, 3).map(x => x.englishName);
  return { title: "Which surah is this verse from?", prompt: a.text, choices: shuffle([sr.englishName, ...others]), answer: sr.englishName, note: `${sr.englishName} ${sr.number}:${a.n}` };
}

export default function Quiz() {
  const t = useT();
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [hard, setHard] = useState(false);
  const [on, setOn] = useState(false);
  const [q, setQ] = useState<Q | null>(null);
  const [n, setN] = useState(0);
  const [score, setScore] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { getSurahs().then(setSurahs).catch(() => setErr(true)); }, []);

  const load = async () => { setQ(null); setChosen(null); try { setQ(await makeQ(surahs, hard)); } catch { setErr(true); } };
  const begin = () => { setOn(true); setN(0); setScore(0); setErr(false); load(); };
  const choose = (c: string) => { if (chosen || !q) return; setChosen(c); if (c === q.answer) setScore(s => s + 1); };
  const next = () => {
    if (n === 4) {
      const d = dayKey();
      update(s => ({ ...s, quiz: { played: s.quiz.played + 1, correct: s.quiz.correct + score, total: s.quiz.total + 5 }, days: { ...s.days, [d]: (s.days[d] || 0) + 1 } }));
      setN(5);
    } else { setN(n + 1); load(); }
  };

  if (!on || n === 5) return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t("Quiz")}</h1>
      {n === 5 && <div className="card"><p className="text-xl font-bold">Score: {score} / 5</p></div>}
      <p className="text-sand-dim text-sm">5 questions built from real verses: identify the surah, complete the word, choose the next verse.</p>
      <select className="inp" value={hard ? "hard" : "easy"} onChange={e => setHard(e.target.value === "hard")}>
        <option value="easy">Easy (short surahs)</option><option value="hard">Hard (all surahs)</option>
      </select><br />
      {err && <p className="text-ruby">Could not load a question. Check your connection.</p>}
      <button className="btn-red" disabled={!surahs.length} onClick={begin}>{n === 5 ? t("Play again") : t("Start quiz")}</button>
    </div>
  );
  return (
    <div className="space-y-3">
      <div className="flex justify-between text-sm text-sand-dim"><span>Question {n + 1} / 5</span><span>Score {score}</span></div>
      {err && <p className="text-ruby">Could not load a question. <button className="underline" onClick={() => { setErr(false); load(); }}>Retry</button></p>}
      {!q && !err && <p className="text-sand-dim">{t("Loading...")}</p>}
      {q && <>
        <div className="card"><p className="text-sm text-sand-dim mb-2">{q.title}</p><p className="ar text-2xl">{q.prompt}</p></div>
        <div className="grid gap-2">
          {q.choices.map(c => (
            <button key={c} onClick={() => choose(c)} className={`card text-start ${/[\u0600-\u06FF]/.test(c) ? "ar text-xl" : ""} ${chosen && c === q.answer ? "border-[#4caf7a] pop" : ""} ${chosen === c && c !== q.answer ? "border-ruby" : ""}`}>{c}</button>
          ))}
        </div>
        {chosen && <div className="flex items-center justify-between"><p className="text-sm">{chosen === q.answer ? "Correct." : "Not quite."} Answer: {q.note}</p><button className="btn-red" onClick={next}>{n === 4 ? t("Results") : t("Next")}</button></div>}
      </>}
    </div>
  );
}
