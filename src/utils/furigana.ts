import kuromoji from "kuromoji";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";

type Tokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>;

const KANJI = /[\u4e00-\u9fff々〆ヶ]/;

let tokenizer: Promise<Tokenizer> | undefined;

/** kuromoji's dictionary ships inside the package; find it from here */
const dictPath = () => {
  const require = createRequire(import.meta.url);
  return join(dirname(require.resolve("kuromoji/package.json")), "dict");
};

const getTokenizer = () =>
  (tokenizer ??= new Promise((resolve, reject) =>
    kuromoji
      .builder({ dicPath: dictPath() })
      .build((err, t) => (err ? reject(err) : resolve(t))),
  ));

const hiragana = (s: string) =>
  s.replace(/[\u30a1-\u30f6]/g, c =>
    String.fromCharCode(c.charCodeAt(0) - 0x60),
  );

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * One token as HTML: kana stays as it is; a word with kanji becomes
 * <ruby>, with any kana it shares with its reading at either end left
 * outside, so 食べる reads た over 食 only.
 */
const rubyOf = (surface: string, reading: string) => {
  if (!KANJI.test(surface) || !reading) return escape(surface);
  let head = 0;
  while (
    head < surface.length &&
    !KANJI.test(surface[head]) &&
    surface[head] === reading[head]
  )
    head++;
  let tail = 0;
  while (
    tail < surface.length - head &&
    !KANJI.test(surface[surface.length - 1 - tail]) &&
    surface[surface.length - 1 - tail] === reading[reading.length - 1 - tail]
  )
    tail++;
  const base = surface.slice(head, surface.length - tail);
  const rt = reading.slice(head, reading.length - tail);
  if (!rt || rt === base) return escape(surface);
  return (
    escape(surface.slice(0, head)) +
    `<ruby>${escape(base)}<rt data-pagefind-ignore>${escape(rt)}</rt></ruby>` +
    escape(surface.slice(surface.length - tail))
  );
};

/**
 * Japanese text as HTML, with a hidden reading on every word that has kanji.
 * kuromoji guesses some readings wrong (港町 as みなとちょう); `known` maps
 * words whose reading is certain, such as the lesson's own word list, and
 * wins over the guess when a token matches one exactly.
 */
export async function furigana(
  text: string,
  known: ReadonlyMap<string, string> = new Map(),
): Promise<string> {
  if (!KANJI.test(text)) return escape(text);
  const t = await getTokenizer();
  return t
    .tokenize(text)
    .map(tok =>
      rubyOf(
        tok.surface_form,
        known.get(tok.surface_form) ??
          (tok.reading && tok.reading !== "*" ? hiragana(tok.reading) : ""),
      ),
    )
    .join("");
}
