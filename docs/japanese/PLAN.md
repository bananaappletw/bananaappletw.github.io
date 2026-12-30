# Japanese lessons: plan

The course is complete: 397 lessons, N5 to N1, each proofread once. This
file lists the work that remains, in order, so any session can pick it up.
Tick a task when it is committed, and note the commit.

## How to resume

Say "continue the Japanese plan". The session then:

1. Reads this file and `STATUS.md`.
2. Checks plan usage (`get_usage`). It starts a batch only if the 5-hour
   window is under 60% and the weekly limit under 90%; otherwise it says
   when the window resets and stops.
3. Takes the first unticked task below and runs it in batches: subagents
   on Sonnet, two to eight at a time, each with a range of lessons and the
   brief named in the task. Subagents edit only their own lesson files and
   never run git.
4. Reads every change the subagents report, fixes or reverts what is
   wrong, runs the gates (`npm test`, `npm run lint`, `npx astro check`,
   `npm run build`, `npm run test:dist`, `npx prettier --check src docs
tests`), commits and pushes to main.
5. Ticks the task here, with the lesson range done if it is only partly
   done.

### Exporting lesson plans

Writers need each lesson's grammar and words as JSON. Export them to
`node_modules/.cache/japanese-plans/<n>.json` (not the session scratchpad,
which can be cleared):

```bash
cd /home/bananaappletw/bananaappletw.github.io && P=$PWD/node_modules/.cache/japanese-plans && mkdir -p $P && cat > tests/zz-export.test.ts <<EOF
import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { LESSONS, LEVEL_NAMES, lessonsOf } from "../src/data/japanese/syllabus";
it("export", () => {
  for (const l of LESSONS) writeFileSync("$P/" + l.number + ".json", JSON.stringify({ lesson: l.number, level: LEVEL_NAMES[l.level], indexInLevel: l.index, lessonsInLevel: lessonsOf(l.level).length, theme: l.theme, grammar: l.grammar, words: l.words }, null, 2));
});
EOF
npx vitest run tests/zz-export.test.ts; rm tests/zz-export.test.ts
```

## Tasks

- [x] **1. Word glosses.** The proofread skimmed the word lists. Check every
      `words[].zh` against the word and its reading: wrong sense (a
      homograph read the other way), a gloss for a different word, simplified
      characters, a usual spelling not noted where the list's is odd. Do not
      change `w` or `r`. Brief: `review-brief.md`, told to check words only.
      Eight subagents of about fifty lessons each.
- [x] **2. Doubts left by the proofread.** Reviewers listed sentences that
      are odd but not wrong. Fix these, keeping each edit small:
  - 299, 307, 309, 310: passages bent to fit a word (断然, 期日を破棄,
    鯉をすくって).
  - 262: 来年は少なくとも一週間は泊まりたい reads better with せめて.
  - 267: 佐々木さん is both just hired and back from leave; 雪崩のように.
  - 266: まして used oddly; 268: インターナショナルな雰囲気とは言い難い.
  - 211: the length of the train delay is unclear (20 or 30 minutes).
  - 155 Q1: choice 休まないで構わなかった reads unnaturally.
  - 26: the note says それから cannot add a point; too absolute.
  - 3 Q1: も is also natural without context; give the stem context.
- [x] **3. Cross-reference test.** Add a check to `tests/japanese.test.ts`
      that every "第 n 課" in a note names a lesson that exists and, where
      a quoted pattern follows, that lesson n teaches it. A rough version
      found one real error in 459 references; the regex needs care
      because notes also quote examples and Chinese glosses after the
      number.
- [ ] **4. Native-style pass on passages.** N1 (266–397) is done. Next is
      N2, then the lower levels if it proves worth it. Brief:
      `passage-brief.md`, six Sonnet subagents of about twenty-two lessons
      each. Review every changed sentence afterwards: the N1 readers got
      nearly all of it right, but a handful needed fixing.
- [ ] **5. Mock tests (optional, ask the user first).** One JLPT-format
      practice set per level, as extra pages after each level's last
      lesson. This needs a schema decision: the lesson schema allows only
      three questions.
- [ ] **6. Listening (optional, ask the user first).** The course has
      read-aloud but no listening practice, and N1 listening is 55
      minutes. Decide whether to add short dialogues with questions that
      play through speech synthesis.

- [x] **7. Readings on hover: wrong guesses.** Kanji readings shown on
      hover come from kuromoji at build time (`src/utils/furigana.ts`),
      corrected by the course's word lists for words of two or more
      characters. Some guesses are still wrong (港町 as みなとちょう). Scan the
      built pages for readings that disagree with a dictionary and add
      fixes, e.g. an override map in `furigana.ts`.

## Done

- 1–397 written (commits 53ad4f5 to ae37eaf).
- Proofread of all 397 (8d7d34b for 266–397, 9b3deff for 1–265).
- Tasks 1, 2, 3 and 7 (30 Dec 2026): about 140 word meanings, the odd sentences,
  the reference test, and the hover readings.
- Task 4 for N1 (30 Dec 2026): passages of 266–397 read for naturalness.
