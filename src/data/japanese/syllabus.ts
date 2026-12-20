/**
 * The 300-day plan behind /japanese/1 to /japanese/300.
 *
 * Six lessons a week; the seventh day is for review and has no page.
 * Started on Monday 21 December 2026, lesson 168 falls on the Saturday
 * before the July 2027 JLPT (4 July) and lesson 300 on the Saturday before
 * the December one (5 December).
 *
 *   1–156    N2 grammar and words
 *   157–168  N2 exam practice: no new grammar or words
 *   169–288  N1 grammar and words
 *   289–300  N1 exam practice
 *
 * Words come from the open JLPT lists in n2.csv and n1.csv (MIT, from
 * github.com/elzup/jlpt-word-list, built on tanos.co.uk's lists), N2 first,
 * spread evenly over the 276 teaching days. Lessons give each word's
 * meaning in Chinese.
 */
import n2csv from "./n2.csv?raw";
import n1csv from "./n1.csv?raw";
import { N2_GRAMMAR_DAYS, type Pattern } from "./n2-grammar";

export const TOTAL_DAYS = 300;

export type Stage = "n2" | "n2-practice" | "n1" | "n1-practice";

export type Word = { expression: string; reading: string; en: string };

export type DayPlan = {
  day: number;
  stage: Stage;
  theme?: string;
  grammar: Pattern[];
  words: Word[];
};

/** RFC 4180 fields: quoted fields may hold commas and doubled quotes */
const fields = (line: string) =>
  [...line.matchAll(/(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/g)]
    .map(m => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]).trim())
    .slice(0, 4);

/** "しわ (かおの～)" -> "しわ"; affixes such as "～所" are dropped */
const clean = (s: string) => s.replace(/\s*\([^)]*\)\s*/g, " ").trim();
const AFFIX = /[～〜]/;

const parse = (csv: string): Word[] =>
  csv
    .trim()
    .split("\n")
    .slice(1)
    .map(fields)
    .map(([expression, reading, en]) => ({
      expression: clean(expression),
      reading: clean(reading),
      en,
    }))
    .filter(w => w.expression && !AFFIX.test(w.expression + w.reading));

/**
 * The lists are in kana order, which would put a dozen しょう words on one
 * day. A fixed shuffle (mulberry32, seed 2027) mixes them and keeps every
 * day's words the same from build to build.
 */
const shuffle = <T>(items: T[], seed: number): T[] => {
  let a = seed;
  const rand = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** N2 then N1, each expression once */
export const WORDS: Word[] = (() => {
  const seen = new Set<string>();
  return [
    ...shuffle(parse(n2csv), 2027),
    ...shuffle(parse(n1csv), 2027),
  ].filter(w => {
    if (seen.has(w.expression)) return false;
    seen.add(w.expression);
    return true;
  });
})();

/** 1-based index among the 276 days that teach new material, or 0 */
export const teachingIndex = (day: number) =>
  day <= 156 ? day : day >= 169 && day <= 288 ? day - 12 : 0;

const TEACHING_DAYS = 276;

export const stageOf = (day: number): Stage =>
  day <= 156
    ? "n2"
    : day <= 168
      ? "n2-practice"
      : day <= 288
        ? "n1"
        : "n1-practice";

export const planFor = (day: number): DayPlan => {
  const stage = stageOf(day);
  const t = teachingIndex(day);
  const words = t
    ? WORDS.slice(
        Math.round(((t - 1) * WORDS.length) / TEACHING_DAYS),
        Math.round((t * WORDS.length) / TEACHING_DAYS),
      )
    : [];
  const g = stage === "n2" ? N2_GRAMMAR_DAYS[day - 1] : undefined;
  return { day, stage, theme: g?.theme, grammar: g?.grammar ?? [], words };
};

export const STAGE_NAMES: Record<Stage, string> = {
  n2: "N2",
  "n2-practice": "N2 考前練習",
  n1: "N1",
  "n1-practice": "N1 考前練習",
};

/**
 * Days whose words come back for review on a given day: one, three, seven,
 * fourteen and thirty teaching days earlier, the usual widening intervals
 * of spaced repetition.
 */
export const REVIEW_GAPS = [1, 3, 7, 14, 30];
