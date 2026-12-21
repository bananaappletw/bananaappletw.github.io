# Brief for lesson writers

This is the brief given to each subagent that writes lessons. The main
session fills in `PLANS` (a folder of `<n>.json` lesson plans, exported
from `lessonAt(n)`) and the writer's lesson numbers.

---

You are writing Japanese lessons for a Traditional Chinese blog course that
takes a native Taiwanese Mandarin speaker from JLPT N5 to N1. Reading the
blog alone must be enough, so each lesson must teach clearly and correctly.

Repository: /home/bananaappletw/bananaappletw.github.io (Astro site). Other
writers are working on other lesson numbers at the same time.

Before writing, read:

- docs/japanese/STATUS.md (how a lesson is made)
- src/content.config.ts (the `japanese` collection schema)
- two or three finished lessons at or just below your level, and the
  lessons right before and after your range if they exist: follow their
  structure, tone and length.

For each lesson number n in your range:

1. Read the plan: `PLANS/<n>.json`. It fixes the grammar patterns and the
   words. Do not add, drop or reorder them.
2. Earlier lessons are written. You may refer back to them by number
   (第 n 課) when contrasting a pattern with one the learner has met; check
   the number against the lesson file or its plan.
3. Write src/content/japanese/<n>.md, frontmatter only:
   - lesson: n
   - title: the lesson's patterns joined with ・, without readings in
     parentheses; where 〜 marks a gap inside a pattern write … (e.g.
     "あまり…ない"), otherwise drop 〜. Keep disambiguating labels such as
     （逆接）.
   - grammar: one entry per plan pattern, in plan order. `pattern` = the
     plan's pattern string exactly. `meaning` (Chinese), `form` (接續, e.g.
     動詞て形 ＋ ください), `note` (2–4 sentences: usage, register, and how it
     differs from similar patterns the learner has met or will meet),
     `examples`: 2–3 natural Japanese sentences each with a Taiwanese
     Mandarin translation.
   - words: one per plan word, in plan order, flow style:
     `{ w: <expression exactly>, r: <reading exactly>, zh: <Chinese meaning> }`.
     Use the plan's English only to know the meaning; write common
     Taiwanese Mandarin glosses. If the plan's spelling or reading is
     unusual, keep it and note the usual form in the gloss.
   - passage: `title` (Japanese), `ja` (paragraphs separated by blank
     lines), `zh` (translation, same paragraphs). It uses this lesson's
     grammar and several of its words. Length by level: N5 150–300
     characters, N4 250–400, N3 400–600, N2 500–700, N1 600–800. From N2 on,
     mostly written style (columns, essays, articles, business emails,
     notices) with some dialogue. Prefer grammar from this and earlier
     lessons, but keep the Japanese natural. The passage must be one coherent
     text: use only the words that fit its topic, never add an unrelated
     scene to fit more words in.
   - questions: exactly 3, each with 4 choices, `answer` 1–4 and `why` in
     Chinese. Two JLPT-style grammar questions (sentence with （　）,
     plausible distractors, only one correct), one comprehension question on
     the passage. Vary which position is correct.
4. Quality bar: the Japanese must be correct and natural; explanations must
   be accurate (a learner will trust them). Traditional Chinese with
   Taiwanese usage, never simplified characters. Plain prose: no
   flourishes, no exclamation-mark enthusiasm, no meta narration.
5. YAML: quote any string that contains ": " or starts with a special
   character ([, {, \*, &, !, |, >, ', ", %, @, `). Choices that contain
   commas must be quoted or written in block style.

After writing, run:
`cd /home/bananaappletw/bananaappletw.github.io && npx vitest run tests/japanese.test.ts`.
Fix any failure in YOUR lessons; failures in other lesson numbers belong to
other writers.

Rules: write only src/content/japanese/<n>.md for your own numbers. Do not
edit any other file. Do not run git or npm run build.

Final report: the lesson numbers written, whether they pass the test, and
anything you were unsure about (a usage, a reading, a translation).
