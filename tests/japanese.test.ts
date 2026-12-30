import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { parse } from "yaml";
import { GRAMMAR } from "../src/data/japanese/grammar";
import {
  LESSONS,
  LEVELS,
  WORDS,
  lessonAt,
} from "../src/data/japanese/syllabus";

/**
 * The lessons at /japanese/<n> are written a batch at a time, by hand, to
 * a syllabus fixed in src/data/japanese. These checks keep the syllabus
 * whole and keep each lesson to what the syllabus gives it.
 */

const DIR = "src/content/japanese";

type Lesson = {
  lesson: number;
  grammar: { pattern: string; meaning: string; note: string }[];
  words: { w: string; r: string; zh: string }[];
  questions: { choices: string[]; answer: number }[];
};

const files = readdirSync(DIR).filter(f => /^\d+\.md$/.test(f));
const lessons: Lesson[] = files.map(f =>
  parse(readFileSync(`${DIR}/${f}`, "utf8").split(/^---$/m)[1]),
);

/** "以上は（いじょうは）" and "〜以上は" both come down to "以上は" */
const core = (p: string) =>
  p
    .replace(/（[^）]*）/g, "")
    .replace(/[〜～]/g, "")
    .trim();

describe("syllabus", () => {
  const sizes = { n5: 84, n4: 132, n3: 182, n2: 197, n1: 253 };

  for (const level of LEVELS) {
    it(`teaches each of the ${sizes[level]} ${level.toUpperCase()} patterns once`, () => {
      const all = GRAMMAR[level].flatMap(t => t.patterns.map(p => p.pattern));
      expect(all).toHaveLength(sizes[level]);
      expect(new Set(all).size).toBe(sizes[level]);
      const taught = LESSONS.filter(l => l.level === level).flatMap(l =>
        l.grammar.map(g => g.pattern),
      );
      expect(taught).toEqual(all);
    });
  }

  it("goes from N5 to N1, numbered straight through", () => {
    expect(LESSONS.map(l => l.number)).toEqual(LESSONS.map((_, i) => i + 1));
    const order = LESSONS.map(l => LEVELS.indexOf(l.level));
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it("keeps every lesson to at most three patterns and twenty words", () => {
    for (const l of LESSONS) {
      expect(l.grammar.length, `lesson ${l.number}`).toBeGreaterThan(0);
      expect(l.grammar.length, `lesson ${l.number}`).toBeLessThanOrEqual(3);
      expect(l.words.length, `lesson ${l.number}`).toBeLessThanOrEqual(20);
    }
  });

  it("gives every word to exactly one lesson", () => {
    const given = LESSONS.flatMap(l => l.words.map(w => w.expression));
    const all = LEVELS.flatMap(level => WORDS[level].map(w => w.expression));
    expect(given).toEqual(all);
    expect(new Set(given).size).toBe(given.length);
  });
});

/** Notes wrap over lines and write gaps as 〜 or …; neither matters here */
const flat = (s: string) => s.replace(/[\s〜～…＋+]/g, "").replace(/\//g, "／");

/**
 * Whether lesson n teaches the quoted pattern. The quote may be a longer
 * use of it (「久しぶりに」 for 〜ぶりに), its meaning, or part of its note.
 */
const teaches = (n: number, quote: string) =>
  (lessons.find(l => l.lesson === n)?.grammar ?? []).some(
    g =>
      flat(g.pattern + g.meaning + g.note).includes(quote) ||
      core(g.pattern)
        .split("/")
        .some(p => quote.includes(flat(p))),
  );

describe("references between lessons", () => {
  it("point at a lesson that teaches the pattern they quote", () => {
    const wrong: string[] = [];
    for (const { lesson, grammar } of lessons) {
      for (const { note } of grammar) {
        const text = flat(note);
        for (const [ref, n] of text.matchAll(/第(\d+)課/g)) {
          if (!lessonAt(Number(n))) wrong.push(`${lesson}: ${ref}`);
        }
        // Only the two forms where the quote is surely the pattern:
        // 第n課的「X」 and 「X」（第n課）
        const quoted = [
          ...[...text.matchAll(/第(\d+)課的「([^」]+)」/g)].map(m => [
            m[1],
            m[2],
          ]),
          ...[...text.matchAll(/「([^「」]+)」（第(\d+)課）/g)].map(m => [
            m[2],
            m[1],
          ]),
        ];
        for (const [n, pattern] of quoted) {
          if (!teaches(Number(n), pattern)) {
            wrong.push(`${lesson}: 第${n}課「${pattern}」`);
          }
        }
      }
    }
    expect(wrong.join("\n")).toBe("");
  });
});

describe("lessons", () => {
  it("are named by their number", () => {
    for (const [i, f] of files.entries()) {
      expect(lessons[i].lesson, f).toBe(Number(f.replace(".md", "")));
    }
  });

  for (const lesson of lessons) {
    const plan = lessonAt(lesson.lesson)!;

    it(`lesson ${lesson.lesson} teaches its syllabus grammar`, () => {
      expect(lesson.grammar.map(g => core(g.pattern))).toEqual(
        plan.grammar.map(g => core(g.pattern)),
      );
    });

    it(`lesson ${lesson.lesson} lists its syllabus words`, () => {
      expect(lesson.words.map(w => [w.w, w.r])).toEqual(
        plan.words.map(w => [w.expression, w.reading]),
      );
      for (const w of lesson.words) expect(w.zh, w.w).not.toBe("");
    });

    it(`lesson ${lesson.lesson} answers every question with one of its choices`, () => {
      for (const q of lesson.questions) {
        expect(q.answer).toBeGreaterThanOrEqual(1);
        expect(q.answer).toBeLessThanOrEqual(q.choices.length);
      }
    });
  }
});
