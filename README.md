# Noor Hifz (نور) – Smart Quran Learning

React + Vite + TypeScript + Tailwind CSS 4 + Framer Motion + Lucide.

## Features
- **Home:** verse of the day, next suggested step, streak, daily goal, due reviews.
- **Quran:** 114 surahs, search by name/number/translation keyword, Arabic reader (RTL, adjustable size), translations (en/fr from the API), tafsir with source shown, verse-by-verse audio with continuous play and highlight, bookmarks, copy, last position saved.
- **Hifz:** word-by-word hiding, whole-verse hiding, sequential or random order, review mode, Easy/Medium/Difficult rating, spaced repetition (1, 2, 4, 8, 16, 32 days).
- **Quiz:** identify the surah, complete the word, choose the next verse (all built from live API data).
- **Noor Smart Journey:** rule-based suggestions, weekly report, roadmap, difficult verses, achievements, goal. No AI is used.
- Progress is stored in the browser (localStorage).

## API (AlQuran Cloud, https://alquran.cloud/api, no key)
`/surah`, `/surah/{n}/editions/quran-uthmani,{reciter},{translation}`, `/ayah/{n}/editions/...`, `/ayah/{s}:{n}/{tafsirEdition}`, `/edition/type/{translation|tafsir}`, `/search/{q}/all/{edition}`.

## Run
```bash
npm install
npm run dev
npm run build
```

## Deploy on Render
1. Push to GitHub (repo name: `noor-smart-quran`).
2. Render: New > Static Site > select the repo.
3. Build command `npm install && npm run build`, publish directory `dist`.
4. Redirects/Rewrites: add `/*` -> `/index.html` (Rewrite). `render.yaml` already contains this.

## Limitations
English interface only, dark theme only, default reciter Alafasy, no accounts or cloud sync, no speech recognition (recitation is not verified).

## Prayer, Qibla, Dhikr (added)
- **Prayer times and current time:** Aladhan API (`/timings`, `/timingsByCity`), geolocation or city, 5 calculation methods, live clock in the location's timezone, next-prayer countdown.
- **Adhan alert:** notification + sound at prayer time while the app is open. Put a licensed recording at `public/adhan.mp3` (not included).
- **Qibla:** Aladhan `/qibla/{lat}/{lng}`; live compass needs a phone with a magnetometer (iOS asks permission).
- **Tasbih:** local counter (33/99/100). **Azkar:** loaded from `VITE_AZKAR_URL` (default: rn0x/Adhkar-json on GitHub). Check this source loads before presenting.
