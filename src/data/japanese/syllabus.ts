/**
 * The lesson plan behind /japanese/<n>: every JLPT grammar pattern and
 * word, N5 to N1, cut into lessons from easy to hard.
 *
 * Each level is cut into as many lessons as it needs so that no lesson has
 * more than three grammar patterns or about twenty words. A level's themes
 * (grammar.ts) get lessons in proportion to their size, and the level's
 * words are spread evenly over its lessons.
 *
 * Words come from the open JLPT lists in n5.csv to n1.csv (MIT, from
 * github.com/elzup/jlpt-word-list, built on tanos.co.uk's lists). Lessons
 * give each word's meaning in Chinese.
 *
 * Lessons are numbered straight through, N5's first lesson being 1, so
 * /japanese/<n> is the n-th lesson from the start.
 */
import n5csv from "./n5.csv?raw";
import n4csv from "./n4.csv?raw";
import n3csv from "./n3.csv?raw";
import n2csv from "./n2.csv?raw";
import n1csv from "./n1.csv?raw";
import { GRAMMAR, type Level, type Pattern } from "./grammar";

export type { Level, Pattern };

export const LEVELS: Level[] = ["n5", "n4", "n3", "n2", "n1"];

export const LEVEL_NAMES: Record<Level, string> = {
  n5: "N5",
  n4: "N4",
  n3: "N3",
  n2: "N2",
  n1: "N1",
};

/** what passing each level means, in the JLPT's own terms, shortened */
export const LEVEL_ABOUT: Record<Level, string> = {
  n5: "看得懂用平假名、片假名和基本漢字寫的句子，聽得懂慢速的日常短對話。",
  n4: "看得懂日常話題的簡單文章，聽得懂稍慢的日常對話。",
  n3: "看得懂日常話題的具體文章、報紙標題，聽得懂接近自然速度的對話。",
  n2: "看得懂報紙、雜誌的評論和一般話題的文章，聽得懂自然速度的對話和新聞。",
  n1: "看得懂論說文、評論和內容較深的文章，聽得懂各種場合自然速度的對話、新聞和講課。",
};

export type Word = { expression: string; reading: string; en: string };

export type Lesson = {
  /** 1-based, straight through all levels */
  number: number;
  level: Level;
  /** 1-based within the level */
  index: number;
  theme: string;
  grammar: Pattern[];
  words: Word[];
};

const MAX_GRAMMAR = 3;
const WORDS_PER_LESSON = 20;

/** RFC 4180 fields: quoted fields may hold commas and doubled quotes */
const fields = (line: string) =>
  [...line.matchAll(/(?:"((?:[^"]|"")*)"|([^,]*))(?:,|$)/g)]
    .map(m => (m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]).trim())
    .slice(0, 4);

/** "しわ (かおの～)" -> "しわ"; affixes such as "～所" are dropped */
const clean = (s: string) => s.replace(/\s*\([^)]*\)\s*/g, " ").trim();
const AFFIX = /[～〜]/;

/** entries the rules below cannot mend: wrong kanji, or a typo */
const CORRECTIONS: Record<string, Partial<Word>> = {
  "下る|さがる": { expression: "下がる" },
  "楽む|たのしむ": { expression: "楽しむ" },
  "伯父; 叔父さん|おじさん": { expression: "伯父さん・叔父さん" },
  "堅; 硬; 固い|かたい": { expression: "堅い・硬い・固い" },
  "年寄|としより": { expression: "年寄り" },
  "可愛そう|かわいそう": { expression: "可哀想" },
  "下す|おろす": { expression: "下ろす" },
};

const KANJI = /[\u4e00-\u9fff々]/;

/**
 * The source lists carry a few systematic slips, mended here so every
 * lesson shows the same thing:
 * - two spellings joined by "; " ("足; 脚") are shown as "足・脚";
 * - a noun given a する reading ("運動", "うんどうする") loses the する;
 * - a kana word whose reading holds the kanji ("うそ", "嘘") is swapped
 *   round, kanji as the word and kana as the reading;
 * - a kana word with no reading is read as written.
 */
const mend = (w: Word): Word => {
  const fixed = CORRECTIONS[`${w.expression}|${w.reading}`];
  if (fixed) return { ...w, ...fixed };
  let { expression, reading } = w;
  expression = expression.replace(/\s*;\s*/g, "・");
  reading = reading.replace(/\s*;\s*/g, "・");
  if (!KANJI.test(expression) && KANJI.test(reading)) {
    [expression, reading] = [reading, expression];
  }
  if (!reading && !KANJI.test(expression)) reading = expression;
  if (
    reading.endsWith("する") &&
    !expression.endsWith("する") &&
    KANJI.test(expression.at(-1) ?? "")
  ) {
    reading = reading.slice(0, -2);
  }
  return { ...w, expression, reading };
};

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
    .filter(w => w.expression && !AFFIX.test(w.expression + w.reading))
    .map(mend);

/**
 * The lists are in kana order, which would put a dozen しょう words in one
 * lesson. A fixed shuffle (mulberry32, seed 2027) mixes them and keeps
 * every lesson's words the same from build to build.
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

/** each level's words, a word kept only at the lowest level listing it */
export const WORDS: Record<Level, Word[]> = (() => {
  const raw: Record<Level, string> = {
    n5: n5csv,
    n4: n4csv,
    n3: n3csv,
    n2: n2csv,
    n1: n1csv,
  };
  const seen = new Set<string>();
  return Object.fromEntries(
    LEVELS.map(level => [
      level,
      shuffle(parse(raw[level]), 2027).filter(w => {
        if (seen.has(w.expression)) return false;
        seen.add(w.expression);
        return true;
      }),
    ]),
  ) as Record<Level, Word[]>;
})();

/** split n items into k runs as even as possible */
const runs = <T>(items: T[], k: number): T[][] =>
  Array.from({ length: k }, (_, i) =>
    items.slice(
      Math.round((i * items.length) / k),
      Math.round(((i + 1) * items.length) / k),
    ),
  );

const levelLessons = (level: Level, start: number): Lesson[] => {
  const themes = GRAMMAR[level];
  const total = themes.reduce((n, t) => n + t.patterns.length, 0);
  const words = WORDS[level];
  const count = Math.max(
    themes.reduce((n, t) => n + Math.ceil(t.patterns.length / MAX_GRAMMAR), 0),
    Math.ceil(words.length / WORDS_PER_LESSON),
  );

  /* lessons per theme, in proportion to its patterns, at least enough
     to keep within MAX_GRAMMAR */
  const share = themes.map(t =>
    Math.max(
      Math.ceil(t.patterns.length / MAX_GRAMMAR),
      Math.round((t.patterns.length * count) / total),
    ),
  );
  /* then even out the rounding: add a lesson where patterns per lesson
     is highest, take one away where it is lowest and the theme can spare
     it */
  const ratio = (i: number) => themes[i].patterns.length / share[i];
  const floor = (i: number) =>
    Math.ceil(themes[i].patterns.length / MAX_GRAMMAR);
  const indices = themes.map((_, i) => i);
  for (let sum = share.reduce((a, b) => a + b, 0); sum < count; sum++) {
    share[indices.reduce((a, b) => (ratio(b) > ratio(a) ? b : a))]++;
  }
  for (let sum = share.reduce((a, b) => a + b, 0); sum > count; sum--) {
    const spare = indices.filter(i => share[i] > floor(i));
    share[spare.reduce((a, b) => (ratio(b) < ratio(a) ? b : a))]--;
  }

  const grammar = themes.flatMap((t, i) =>
    runs(t.patterns, share[i]).map(patterns => ({ theme: t.theme, patterns })),
  );
  const wordRuns = runs(words, grammar.length);
  return grammar.map((g, i) => ({
    number: start + i,
    level,
    index: i + 1,
    theme: g.theme,
    grammar: g.patterns,
    words: wordRuns[i],
  }));
};

export const LESSONS: Lesson[] = LEVELS.reduce<Lesson[]>(
  (all, level) => [...all, ...levelLessons(level, all.length + 1)],
  [],
);

export const TOTAL_LESSONS = LESSONS.length;

export const lessonAt = (number: number): Lesson | undefined =>
  LESSONS[number - 1];

export const lessonsOf = (level: Level) =>
  LESSONS.filter(l => l.level === level);

/**
 * Lessons whose words and grammar come back for review in a given lesson:
 * one, three, seven, fourteen and thirty lessons earlier, the usual
 * widening intervals of spaced repetition.
 */
export const REVIEW_GAPS = [1, 3, 7, 14, 30];
