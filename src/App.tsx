import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { Home as HomeIcon, BookOpen, Brain, Trophy, User, Search as SearchIcon, Headphones, ScrollText, Library as LibIcon, BarChart3, Clock, Compass, Sparkles, Sun, Moon } from "lucide-react";
import Home from "./pages/Home";
import { QuranList, Reader } from "./pages/Quran";
import Tafsir from "./pages/Tafsir";
import Hifz from "./pages/Hifz";
import Quiz from "./pages/Quiz";
import Progress from "./pages/Progress";
import Listen from "./pages/Listen";
import SearchPage from "./pages/Search";
import Library from "./pages/Library";
import Profile from "./pages/Profile";
import Prayer from "./pages/Prayer";
import Qibla from "./pages/Qibla";
import Dhikr from "./pages/Dhikr";
import { PRAYERS, usePrayer } from "./lib/prayer";
import { useT } from "./lib/i18n";
import { update, useStore } from "./lib/store";

const MAIN = [["/", "Home", HomeIcon], ["/quran", "Quran", BookOpen], ["/prayer", "Prayer times", Clock], ["/dhikr", "Dhikr", Sparkles], ["/hifz", "Hifz", Brain]] as const;
const TOOLS = [["/qibla", "Qibla", Compass], ["/quiz", "Challenges", Trophy], ["/search", "Search", SearchIcon], ["/listen", "Listening", Headphones], ["/tafsir", "Tafsir", ScrollText], ["/library", "Library", LibIcon], ["/progress", "Statistics", BarChart3], ["/profile", "Profile", User]] as const;

export default function App() {
  const s = useStore();
  const t = useT();
  const loc = useLocation();
  useEffect(() => {
    const d = document.documentElement;
    d.dir = s.lang === "ar" ? "rtl" : "ltr"; d.lang = s.lang; d.dataset.theme = s.theme;
  }, [s.lang, s.theme]);
  const p = usePrayer();
  const fired = useRef("");
  const [ring, setRing] = useState("");
  useEffect(() => {
    if (!p.data || localStorage.getItem("noor:adhan") !== "1") return;
    const hm = p.clock.slice(0, 5), hit = PRAYERS.find(n => p.data!.t[n] === hm);
    const k = hit ? new Date().toDateString() + hit : "";
    if (!hit || fired.current === k) return;
    fired.current = k; setRing(`${t(hit)} ${hm}`);
    try { if ("Notification" in window && Notification.permission === "granted") new Notification("Noor نور", { body: `${t(hit)} ${hm}` }); } catch {}
    new Audio("/adhan.mp3").play().catch(() => {});
    setTimeout(() => setRing(""), 60000);
  }, [p.clock]);
  const item = ([to, label, Icon]: readonly [string, string, any]) => (
    <NavLink key={to} to={to} end={to === "/"}
      className={({ isActive }) => `flex-1 md:flex-none flex flex-col md:flex-row items-center gap-1 md:gap-3 py-2 md:px-3 rounded-xl text-[11px] md:text-sm ${isActive ? "bg-[#2b3a67] text-[#fbf3e4] font-semibold" : "text-sand-dim"}`}>
      <Icon size={18} />{t(label)}
    </NavLink>
  );
  return (
    <div className="min-h-screen pb-20 md:pb-0 md:ps-60">
      <nav className="fixed bottom-0 inset-x-0 md:inset-y-0 md:inset-x-auto md:start-0 md:w-60 z-20 cream bg-[#fbf3e4] border-t md:border-t-0 md:border-e border-[#e3d5bc] flex md:flex-col md:p-4 md:gap-1 md:overflow-y-auto">
        <div className="hidden md:block mb-5"><div className="text-xl font-bold">Noor Hifz <span className="ar text-sand-dim">نور</span></div></div>
        {MAIN.map(item)}
        <div className="hidden md:flex md:flex-col md:gap-1">
          <div className="text-xs text-sand-dim mt-5 mb-1 px-3">{t("More tools")}</div>
          {TOOLS.map(item)}
        </div>
      </nav>
      <main className="max-w-6xl mx-auto p-4">
        {ring && <div className="card !bg-ruby !text-night text-center font-semibold mb-3">{ring}</div>}
        <div className="flex justify-end items-center gap-2 mb-4 border-b border-line pb-3">
          <select className="inp" aria-label="Language" value={s.lang} onChange={e => update(x => ({ ...x, lang: e.target.value as any }))}>
            <option value="en">English</option><option value="fr">Français</option><option value="ar">العربية</option>
          </select>
          <button className="btn" aria-label="Theme" onClick={() => update(x => ({ ...x, theme: x.theme === "dark" ? "light" : "dark" }))}>{s.theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
          <Link to="/profile" className="w-9 h-9 rounded-full bg-sand text-ink grid place-items-center font-bold">{(s.name || "N")[0].toUpperCase()}</Link>
        </div>
        <div className={loc.pathname === "/" ? "" : "max-w-3xl mx-auto"}>
            <Routes location={loc}>
              <Route path="/" element={<Home />} />
              <Route path="/quran" element={<QuranList />} />
              <Route path="/quran/:id" element={<Reader />} />
              <Route path="/tafsir" element={<Tafsir />} />
              <Route path="/hifz" element={<Hifz />} />
              <Route path="/quiz" element={<Quiz />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/listen" element={<Listen />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/library" element={<Library />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/prayer" element={<Prayer />} />
              <Route path="/qibla" element={<Qibla />} />
              <Route path="/dhikr" element={<Dhikr />} />
            </Routes>
          </div>
      </main>
    </div>
  );
}
