You are proofreading Japanese lessons in a Traditional Chinese course at /home/bananaappletw/bananaappletw.github.io/src/content/japanese/<n>.md. Each file is YAML frontmatter: grammar (pattern, meaning, form, note, examples ja/zh), words (w, r, zh), passage (ja, zh), questions (q, choices, answer 1–4, why).

For each lesson in your range, read the whole file and look for clear errors only:

- a grammar question with no correct choice or with two defensible choices, or an `answer` that points to the wrong choice;
- a comprehension question whose answer the passage does not support;
- Japanese that is ungrammatical or clearly unnatural, or that misuses the pattern being taught;
- a note or `form` that states something false about the pattern;
- a Chinese translation that says something different from the Japanese, or simplified characters in Chinese text;
- a passage that contradicts itself or drifts into an unrelated scene.

Fix each clear error in place with a minimal edit, keeping the YAML valid. Do not change `pattern`, `w` or `r` values, the order of grammar or words, or the number of questions or choices. Do not rewrite for style. If you are unsure whether something is an error, leave it and list it.

When done, run: cd /home/bananaappletw/bananaappletw.github.io && npx vitest run tests/japanese.test.ts — it must pass.

Edit only lesson files in your range. No git, no build.

Final report: each fix as "lesson n: what was wrong → what you changed", then the doubts you left alone.
