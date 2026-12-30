# Brief for checking word meanings

You check only the `words` list of each lesson in your range, in
/home/bananaappletw/bananaappletw.github.io/src/content/japanese/<n>.md.
Each entry has `w` (the word), `r` (its reading) and `zh` (its meaning in
Traditional Chinese, Taiwanese usage).

Print the entries with a short script instead of reading whole files. Look
at every entry and fix `zh` when:

- it gives the wrong sense for that reading (a homograph read another way);
- it belongs to a different word;
- it leaves out the word's main everyday meaning;
- it has simplified characters or mainland-only wording;
- `w` or `r` is an unusual spelling or an old reading and the usual form is
  not noted. Add it like this: 「一般寫作「澄む」」.

Never change `w` or `r`, the order, or anything outside `words`. Do not
polish a meaning that is already right. If unsure, leave it and list it.

Then run `npx vitest run tests/japanese.test.ts` from the repository root;
your lessons must pass. No git, no build, and leave no script behind in the
repository.

Report in at most 25 lines: each fix as "n: word, old → new", then doubts.
