# Japanese lessons: status and handoff

**Last updated:** 20 December 2026

/japanese/<n> is 300 daily lessons, JLPT N3 to N1, in Traditional Chinese.
The user asked that reading this blog alone be enough, so each lesson
teaches; it does not point at textbooks.

## Written

Days 1–6. Write the rest in batches of six (one week), in order.

## How a lesson is made

1. `planFor(day)` in `src/data/japanese/syllabus.ts` gives the day's
   grammar patterns and words. Do not choose them; the syllabus does.
2. Write `src/content/japanese/<day>.md` with the schema in
   `src/content.config.ts`: each pattern's Chinese meaning, 接續, a note
   comparing it with nearby patterns, two or three examples; each word's
   reading (copy the syllabus's) and Chinese meaning; a passage of about
   300–500 characters that uses the day's grammar and some of its words,
   with a translation; three questions (two grammar, one comprehension).
3. `npx vitest run tests/japanese.test.ts` checks the lesson matches its day.

Prose rules are the site's: plain, no flourishes.

## Still to do

- **N1 grammar order (days 169–288).** `syllabus.ts` gives N1 days no
  grammar yet. Regroup the 253 patterns in `n1-grammar-source.txt` by
  function, as `n2-grammar.ts` does for N2, into 120 days, and wire it into
  `planFor`.
- **Practice days (157–168, 289–300).** No grammar or words; each should
  be a JLPT-format practice set. The schema requires a passage and
  questions, which fits; decide whether they need more.
