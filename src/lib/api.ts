// AlQuran Cloud API (https://alquran.cloud/api). Public, no key. Text is never edited, only displayed.
const B = import.meta.env.VITE_API_BASE || "https://api.alquran.cloud/v1";
const cache = new Map<string, Promise<any>>();
function get<T = any>(p: string): Promise<T> {
  if (!cache.has(p)) {
    cache.set(p, fetch(B + p).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then(j => j.data).catch(e => { cache.delete(p); throw e; }));
  }
  return cache.get(p)!;
}
export type Surah = { number: number; name: string; englishName: string; englishNameTranslation: string; numberOfAyahs: number; revelationType: string };
export type Ayah = { n: number; text: string; words: string[]; tr: string; audio: string };

export const getSurahs = () => get<Surah[]>("/surah");

// Uthmani text + verse-by-verse audio + a translation, in one request.
export async function getSurah(n: number, tr = "en.sahih", reciter = "ar.alafasy"): Promise<Ayah[]> {
  const [ar, au, t] = await get<any[]>(`/surah/${n}/editions/quran-uthmani,${reciter},${tr}`);
  return ar.ayahs.map((a: any, i: number) => {
    let text: string = a.text;
    // The API prepends the Basmala to verse 1 of most surahs; show it only as part of Al-Fatihah.
    if (n !== 1 && n !== 9 && a.numberInSurah === 1 && text.startsWith("بِسْمِ")) text = text.split(" ").slice(4).join(" ");
    return { n: a.numberInSurah, text, words: text.split(" "), tr: t.ayahs[i].text, audio: au.ayahs[i].audio };
  });
}
export async function getAyahOfDay() {
  const y = new Date().getFullYear();
  const doy = Math.floor((Date.now() - new Date(y, 0, 0).getTime()) / 864e5);
  const g = ((doy * 37 + y) % 6236) + 1;
  const [ar, en, au] = await get<any[]>(`/ayah/${g}/editions/quran-uthmani,en.sahih,ar.alafasy`);
  return { text: ar.text, tr: en.text, s: ar.surah.number, name: ar.surah.englishName, n: ar.numberInSurah, audio: au.audio };
}
export const getEditions = (type: "translation" | "tafsir") => get<any[]>(`/edition/type/${type}`);
export const getTafsir = (s: number, n: number, ed: string) => get<any>(`/ayah/${s}:${n}/${ed}`).then(d => d.text as string);
export const searchVerses = (q: string, ed = "en.sahih") =>
  get<any>(`/search/${encodeURIComponent(q)}/all/${ed}`).then(d => d.matches as any[]).catch(() => []);
export const getReciters = () => get<any[]>("/edition/format/audio").then(l => l.filter(x => x.type === "versebyverse" && x.language === "ar"));
