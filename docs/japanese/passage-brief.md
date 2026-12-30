# Brief for the naturalness pass on passages

You read the passages of the lessons in your range as an educated Japanese
reader and an editor would. Files:
/home/bananaappletw/bananaappletw.github.io/src/content/japanese/<n>.md.
Read the `passage` and `questions` of every lesson, and the lesson's
`grammar` patterns so you know what it teaches.

The passages were written to use the lesson's words, and that shows. Rewrite
a sentence when a Japanese reader would stop at it:

- a word used where nobody would use it, or forced in to use up the list.
  Use it naturally, or drop it: a passage need not contain every word;
- a wrong collocation, particle, tense or honorific;
- register that shifts for no reason, such as です in a plain-style essay or
  spoken forms in a formal letter;
- phrasing translated from Chinese or English;
- a sentence that does not follow from the one before, or facts that clash;
- a doubled word or particle left by your own rewrite (と…と, 少しずつ twice);
- the same connective or ending again and again within a paragraph.

Leave a sentence that is merely plain. Most passages should need between
none and four changed sentences. Keep the story, the length and the level.
Keep at least one natural use of each grammar pattern the passage already
uses, in the form the lesson teaches. Do not soften what the passage says
(侵略 to 戦争) when the word was natural.

When you change `ja`, change `zh` to match, in Traditional Chinese with
Taiwanese wording. Then reread the comprehension question: its answer must
still be supported and unique, and any text `why` quotes must still be in
the passage. Edit `why` if the quoted sentence changed. Do not touch
grammar, words, other questions or titles unless a title no longer fits.

Then run `npx vitest run tests/japanese.test.ts` from the repository root;
it must pass. No git, no build, no script left in the repository, and edit
only the lessons in your range.

Report in at most 40 lines: for each changed lesson "n: old → new (reason)",
shortened to the words that matter, then doubts you left alone.
