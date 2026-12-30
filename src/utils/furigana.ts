import kuromoji from "kuromoji";
import { dirname, join } from "node:path";
import { createRequire } from "node:module";
import { NUMBER, numberReading } from "./japanese-numbers";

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
 * Readings the tokenizer gets wrong, with as much context as it takes to
 * tell them apart. Each covers the matched text only; use lookarounds for
 * the context. Earlier entries win.
 */
const FIXES: [RegExp, string][] = [
  // Time
  [/(?<=月)一日/g, "ついたち"],
  [/(?<=[日晩年])中(?!華|国|学)/g, "じゅう"],
  [
    /(?<![何数一二三四五六七八九])十分(?=ほど|後|ぐら|くら|ばか|近く|間|前|以内|おき|の間)/g,
    "じゅっぷん",
  ],
  [/(?<=[一毎]日)十分/g, "じゅっぷん"],
  [/(?<=あと)十分|(?<=日に)十分(?=だけ)/g, "じゅっぷん"],
  [/(?<=年)二組/g, "にくみ"],
  [
    /(?<!あっという|いつの|つかの|床の|らぬ)(?<=[のいるたなう])間(?!を置|も無|もな|が空)/g,
    "あいだ",
  ],
  [/(?<=[のた])(?<!その)後(?=[、にはもで])/g, "あと"],
  [/夜(?=が明|が更|も更)/g, "よ"],
  [/日(?=の光)/g, "ひ"],
  // One spelling, two words
  [/(?<=(?:が|は|も|から|で|時まで))開い/g, "あい"],
  [/(?<=(?:おなか|お腹)(?:が|は|も))空い/g, "すい"],
  [/(?<=雨が)降ろ/g, "ふろ"],
  [/(?<=気持ちを)抱い/g, "いだい"],
  [/(?<=体を)捩っ/g, "よじっ"],
  [/分別(?=が細|の方法|の手引)/g, "ぶんべつ"],
  [/(?<=この)辺(?!り)/g, "へん"],
  [/(?<=の|、|と)角(?=[のにをが])/g, "かど"],
  [/(?<=の)数(?=[はがをに、])/g, "かず"],
  [/(?<=の)札/g, "ふだ"],
  [/表(?=に出)/g, "おもて"],
  [/(?<=机の|街の)端/g, "はし"],
  [/他(?=の)/g, "ほか"],
  [/(?<=高校の)出(?=で)/g, "で"],
  [/弾(?=[きけ])/g, "ひ"],
  [/(?<=「)退い/g, "どい"],
  [/(?<=を)開く/g, "ひらく"],
  [/怒り(?=ません|っぽ|やす|出|だ)/g, "おこり"],
  [/下り(?=[てた])/g, "おり"],
  [/(?<=ご飯を)盛り/g, "もり"],
  [/強い(?=られ)/g, "しい"],
  [/(?<=の)方々/g, "かたがた"],
  // Plain mistakes
  [/一月(?=の)/g, "いちがつ"],
  [/万人(?=[にの向受])/g, "ばんにん"],
  [/入り口/g, "いりぐち"],
  [/港町/g, "みなとまち"],
  [/日本人/g, "にほんじん"],
  [/宝物/g, "たからもの"],
  [/夜市/g, "よいち"],
  [/山道/g, "やまみち"],
  [/干物/g, "ひもの"],
  [/荒野/g, "こうや"],
  [/館内/g, "かんない"],
  [/交通網/g, "こうつうもう"],
  [/黄金色/g, "こがねいろ"],
  [/もち米/g, "もちごめ"],
  [/微笑み/g, "ほほえみ"],
  [/灌漑/g, "かんがい"],
  [/出講/g, "しゅっこう"],
  [/埋もれ/g, "うもれ"],
  [/甘かっ/g, "あまかっ"],
  [/懐き/g, "なつき"],
  [/預け/g, "あずけ"],
  [/築け/g, "きずけ"],
  [/お茶摘み/g, "おちゃつみ"],
  [/打て(?=と)/g, "うて"],
  [/着こ/g, "きこ"],
  [/来(?=ら)/g, "こ"],
  [/獲(?=れ)/g, "と"],
  [/咥/g, "くわ"],
  [/霰/g, "あられ"],
  [/馴々しい/g, "なれなれしい"],
  [/偶(?=に)/g, "たま"],
  [/精々/g, "せいぜい"],
  [/柵/g, "さく"],
  [/隙(?=に)/g, "すき"],
  [/獣/g, "けもの"],
  [/甲(?=で)/g, "こう"],
  [/章/g, "しょう"],
  [/声(?=を上げ)/g, "こえ"],
  [/素(?=の言葉)/g, "す"],
  [/街(?=の人)/g, "まち"],
  [/雨(?=が[降続])/g, "あめ"],
  // The stem before a blank in a question
  [/帰(?=（)/g, "かえ"],
  [/重(?=（)/g, "おも"],
  [/高(?=（)/g, "たか"],
  [/勝(?=（)/g, "か"],
  [/思(?=（)/g, "おも"],
  [/語(?=（)/g, "かた"],
];

type Token = { text: string; reading: string };

/** The readings settled by FIXES and by number rules, by position */
const settled = (text: string) => {
  const spans: { start: number; end: number; reading: string }[] = [];
  const add = (start: number, end: number, reading: string) => {
    if (spans.every(s => end <= s.start || start >= s.end)) {
      spans.push({ start, end, reading });
    }
  };
  for (const [pattern, reading] of FIXES) {
    for (const m of text.matchAll(pattern)) {
      add(m.index, m.index + m[0].length, reading);
    }
  }
  for (const m of text.matchAll(NUMBER)) {
    const [whole, numeral, counter] = m;
    // 何 alone is なに or なん by context, which the tokenizer knows
    if (!counter && /^[何数]$/.test(numeral)) continue;
    // 十分 with no sign of time is じゅうぶん
    if (whole === "十分") continue;
    add(m.index, m.index + whole.length, numberReading(numeral, counter));
  }
  return spans.sort((a, b) => a.start - b.start);
};

/**
 * Puts the settled readings in place of the tokens they cover. A span that
 * would cut through the kanji of a word is left out: 一 in 一緒 is no number.
 */
const settle = (tokens: Token[], text: string): Token[] => {
  const out: Token[] = [];
  const spans = settled(text);
  let at = 0;
  let i = 0;
  while (i < tokens.length) {
    const span = spans.find(
      s => s.start >= at && s.start < at + tokens[i].text.length,
    );
    if (!span) {
      at += tokens[i].text.length;
      out.push(tokens[i++]);
      continue;
    }
    let j = i;
    let end = at;
    while (end < span.end) end += tokens[j++].text.length;
    const before = text.slice(at, span.start);
    const after = text.slice(span.end, end);
    if (KANJI.test(before + after)) {
      spans.splice(spans.indexOf(span), 1);
      continue;
    }
    if (before) out.push({ text: before, reading: before });
    out.push({
      text: text.slice(span.start, span.end),
      reading: span.reading,
    });
    // What is left of the last token may hold the next span
    if (after) tokens.splice(j, 0, { text: after, reading: after });
    at = span.end;
    i = j;
  }
  return out;
};

const VOICED: Record<string, string> = Object.fromEntries(
  [..."かきくけこさしすせそたちつてとはひふへほ"].map(c => [
    c,
    String.fromCharCode(c.charCodeAt(0) + 1),
  ]),
);

/**
 * The listed reading of a word, given the tokenizer's guess. The guess still
 * decides between two listed readings (まいねん・まいとし), and where it only
 * voices the first sound, as in 仕事帰り, it has seen the word before.
 */
const listed = (reading: string | undefined, guess: string) => {
  if (!reading) return guess;
  const options = reading.split("・");
  if (options.includes(guess)) return guess;
  const [first] = options;
  const isVoiced = guess === (VOICED[first[0]] ?? "") + first.slice(1);
  return isVoiced ? guess : first;
};

/** Joins tokens that together make a word on the list */
const joinKnown = (
  tokens: Token[],
  known: ReadonlyMap<string, string>,
): Token[] => {
  const out: Token[] = [];
  for (let i = 0; i < tokens.length; i++) {
    let found: Token | undefined;
    let last = i;
    let text = tokens[i].text;
    // 人目 in 三人目 is not the word 人目
    const inNumber = /[〇一二三四五六七八九十百千万何数\d]$/.test(
      tokens[i - 1]?.text ?? "",
    );
    for (let j = i + 1; !inNumber && j < Math.min(tokens.length, i + 4); j++) {
      text += tokens[j].text;
      const reading = known.get(text);
      if (reading) {
        found = { text, reading: listed(reading, "") };
        last = j;
      }
    }
    out.push(found ?? tokens[i]);
    if (found) i = last;
  }
  return out;
};

/**
 * Japanese text as HTML, with a hidden reading on every word that has kanji.
 * kuromoji guesses the readings. `known` maps words whose reading is
 * certain, such as the course's word lists, and wins over the guess; FIXES
 * and the number rules win over both.
 */
export async function furigana(
  text: string,
  known: ReadonlyMap<string, string> = new Map(),
): Promise<string> {
  if (!KANJI.test(text)) return escape(text);
  const t = await getTokenizer();
  const guessed = t.tokenize(text).map(tok => ({
    text: tok.surface_form,
    reading: listed(
      known.get(tok.surface_form),
      tok.reading && tok.reading !== "*" ? hiragana(tok.reading) : "",
    ),
  }));
  return joinKnown(settle(guessed, text), known)
    .map(tok => rubyOf(tok.text, tok.reading))
    .join("");
}
