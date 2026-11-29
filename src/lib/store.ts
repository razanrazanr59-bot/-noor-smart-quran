import { useSyncExternalStore } from "react";
export const DAY = 864e5;
export const BOX_DAYS = [1, 2, 4, 8, 16, 32]; // spaced-repetition intervals (days)
export type Rating = "easy" | "medium" | "hard";
export type Card = { box: number; due: number; hard: number; seen: number };
export type State = {
  cards: Record<string, Card>; days: Record<string, number>; bookmarks: string[];
  last?: { s: number; n: number; name: string }; goal: number; font: number; reads: number;
  quiz: { played: number; correct: number; total: number };
  lang: "en" | "fr" | "ar"; theme: "dark" | "light"; name: string; notes: Record<string, string>; listenSec: number; readSec: number;
};
const KEY = "noor:v1";
const init: State = { cards: {}, days: {}, bookmarks: [], goal: 10, font: 32, reads: 0, lang: "ar", theme: "dark", name: "", notes: {}, listenSec: 0, readSec: 0, quiz: { played: 0, correct: 0, total: 0 } };
const load = (): State => { try { return { ...init, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return init; } };
let state = load();
const subs = new Set<() => void>();
export function update(f: (s: State) => State) {
  state = f(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  subs.forEach(s => s());
}
export const useStore = () => useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state);
export const dayKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

// Easy: move up a box. Medium: stay. Hard: back to box 0 and count the difficulty.
export const rate = (key: string, r: Rating) => update(s => {
  const c = s.cards[key] || { box: 0, due: 0, hard: 0, seen: 0 };
  const box = r === "easy" ? Math.min(c.box + 1, 5) : r === "hard" ? 0 : c.box;
  const d = dayKey();
  return { ...s, cards: { ...s.cards, [key]: { box, due: Date.now() + BOX_DAYS[box] * DAY, hard: c.hard + (r === "hard" ? 1 : 0), seen: c.seen + 1 } },
    days: { ...s.days, [d]: (s.days[d] || 0) + 1 } };
});
export const streak = (s: State) => { let n = 0, t = Date.now(); if (!s.days[dayKey(t)]) t -= DAY; while (s.days[dayKey(t)]) { n++; t -= DAY; } return n; };
export const dueKeys = (s: State) => Object.entries(s.cards).filter(([, c]) => c.due <= Date.now()).map(([k]) => k);
