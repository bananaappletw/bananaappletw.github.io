import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { parse } from "yaml";
import { N2_GRAMMAR_DAYS } from "../src/data/japanese/n2-grammar";
import { WORDS, planFor, teachingIndex } from "../src/data/japanese/syllabus";

/**
 * The lessons at /japanese/<n> are written a batch at a time, by hand, to
 * a syllabus fixed in src/data/japanese. These checks keep a lesson from
 * drifting off its day: the grammar it teaches and the words it lists are
 * the ones the syllabus gives that day.
 */

const DIR = "src/content/japanese";

type Lesson = {
  day: number;
  title: string;
  grammar: { pattern: string }[];
  words: { w: string; r: string; zh: string }[];
  questions: { choices: string[]; answer: number }[];
};

const lessons: Lesson[] = readdirSync(DIR)
  .filter(f => /^\d+\.md$/.test(f))
  .map(f => parse(readFileSync(`${DIR}/${f}`, "utf8").split(/^---$/m)[1]));

/** "以上は（いじょうは）" and "〜以上は" both come down to "以上は" */
const core = (p: string) =>
  p
    .replace(/（[^）]*）/g, "")
    .replace(/[〜～]/g, "")
    .split(/\s*\/\s*/)[0]
    .trim();

describe("syllabus", () => {
  it("teaches each of the 197 N2 patterns once, over 156 days", () => {
    const all = N2_GRAMMAR_DAYS.flatMap(d => d.grammar.map(g => g.pattern));
    expect(N2_GRAMMAR_DAYS).toHaveLength(156);
    expect(all).toHaveLength(197);
    expect(new Set(all).size).toBe(197);
  });

  it("gives every word to exactly one teaching day", () => {
    const given = Array.from({ length: 300 }, (_, i) => planFor(i + 1).words)
      .flat()
      .map(w => w.expression);
    expect(given).toHaveLength(WORDS.length);
    expect(new Set(given).size).toBe(WORDS.length);
  });

  it("gives no new material on practice days", () => {
    for (const day of [157, 168, 289, 300]) {
      expect(teachingIndex(day)).toBe(0);
      expect(planFor(day).words).toEqual([]);
    }
  });
});

describe("lessons", () => {
  it("are numbered by their file name, with no gaps", () => {
    const days = lessons.map(l => l.day).sort((a, b) => a - b);
    expect(days).toEqual(days.map((_, i) => i + 1));
  });

  for (const lesson of lessons) {
    const plan = planFor(lesson.day);

    it(`day ${lesson.day} teaches its syllabus grammar`, () => {
      expect(lesson.grammar.map(g => core(g.pattern))).toEqual(
        plan.grammar.map(g => core(g.pattern)),
      );
    });

    it(`day ${lesson.day} lists its syllabus words`, () => {
      expect(lesson.words.map(w => [w.w, w.r])).toEqual(
        plan.words.map(w => [w.expression, w.reading]),
      );
      for (const w of lesson.words) expect(w.zh, w.w).not.toBe("");
    });

    it(`day ${lesson.day} answers every question with one of its choices`, () => {
      for (const q of lesson.questions) {
        expect(q.answer).toBeGreaterThanOrEqual(1);
        expect(q.answer).toBeLessThanOrEqual(q.choices.length);
      }
    });
  }
});
