# Japanese lessons: status and handoff

**Last updated:** 23 December 2026

/japanese is a course from JLPT N5 to N1 in Traditional Chinese, easy to
hard, in 397 lessons: N5 1–34, N4 35–82, N3 83–186, N2 187–265, N1
266–397. The user asked that reading this blog alone be enough, so each
lesson teaches; it does not point at textbooks. /japanese/ is the
overview: level cards, search, the full roadmap (unwritten lessons
greyed), progress and a resume link.

## Written

All 397 lessons are written, N5 to N1, and every lesson has had one
proofreading pass. What comes next is in `PLAN.md`.

## How a lesson is made

1. `lessonAt(n)` in `src/data/japanese/syllabus.ts` gives the lesson's
   grammar patterns and words. Do not choose them; the syllabus does.
2. Write `src/content/japanese/<n>.md`, frontmatter only, with the schema
   in `src/content.config.ts`: each pattern's Chinese meaning, 接續, a note
   comparing it with nearby patterns, two or three examples; each word's
   expression and reading exactly as the syllabus gives them, with a
   Chinese meaning; a passage that uses the lesson's grammar and some of
   its words, with a translation (N5 about 150–300 characters, N4 250–400,
   longer from N3); three questions (two grammar, one comprehension).
3. `npx vitest run tests/japanese.test.ts` checks the lesson matches its
   syllabus slot.

Prose rules are the site's: plain, no flourishes.

## Writing in parallel

Lessons 4–397 were written by subagents in parallel, about ten lessons
each, from one brief. It works because each lesson is its own file and the
test pins it to the syllabus. Give each writer the lesson's plan (grammar
and words from `lessonAt(n)`, exported to JSON), tell it to write only its
own files and run the lesson test (the brief is
`docs/japanese/writer-brief.md`; keep the exported plans out of the
scratchpad, which can be cleared, e.g. in `node_modules/.cache/`), then read a sample of each writer's
lessons before committing. Writers report doubtful usages; act on them.
Writers run on Sonnet (cheaper on the plan's usage limits), two or three at
a time; review stays with the main session.

## Word list fixes

The word lists (`src/data/japanese/n*.csv`, from elzup/jlpt-word-list) have
slips. `mend()` in `syllabus.ts` fixes the systematic ones (two spellings
joined by "; ", nouns given a する reading, kana word and kanji reading
swapped, empty readings); `CORRECTIONS` holds one-off fixes such as
下る/さがる to 下がる. If either changes, the words of written lessons
must be brought back in line, or the lesson test fails.

A correction must not turn a word into one that already exists at that level
(清む to 澄む, 文字 もんじ to もじ): the duplicate is dropped, every later word
shifts one slot, and written lessons' meanings no longer match their words.
Where that would happen, leave the entry and note the usual form in the
lesson's gloss instead.

## Regenerating the syllabus

`python3 -I docs/japanese/source/gen.py docs/japanese/source` rewrites
`src/data/japanese/grammar.ts` from the fetched JLPT Sensei lists in
`docs/japanese/source/g-*.txt`, grouped by `themes.py`. Changing the
grouping renumbers lessons, which breaks written lessons and the "第 n 課"
cross-references in their notes.

## Old drafts

`docs/japanese/drafts/n2-draft-*.md` are N2 lessons from the earlier plan.
N2 is now written; they are kept only for reference.

## Hover readings

`src/utils/furigana.ts` settles each reading in this order:

1. `FIXES`, a table of patterns with the context that tells two readings
   apart (窓が開いて あいて, 会を開いて ひらいて).
2. Number rules in `src/utils/japanese-numbers.ts` (一人, 二十日, 三百円).
3. The course's word lists, also for words the tokenizer splits.
4. The tokenizer's guess.

A wrong reading is fixed by adding a line to `FIXES`, with a test in
`tests/furigana.test.ts` if it depends on context. All readings in the
course were looked through once on 30 Dec 2026, mostly as a list of words
and readings with a few examples each, so a word with two readings can
still be wrong in a sentence nobody looked at.
