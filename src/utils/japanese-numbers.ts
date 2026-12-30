/**
 * Readings of numbers with their counters. The tokenizer reads each part on
 * its own (一人 as いち + にん), which loses the irregular forms and the
 * sound changes, so they are worked out here instead.
 */

const DIGITS = "〇一二三四五六七八九";
const ONES = [
  "",
  "いち",
  "に",
  "さん",
  "よん",
  "ご",
  "ろく",
  "なな",
  "はち",
  "きゅう",
];

const toNumber = (s: string): number => {
  if (/^\d+$/.test(s)) return Number(s);
  // Written digit by digit, as years are: 一九九五
  if (/^[〇一二三四五六七八九]{2,}$/.test(s) || s === "〇") {
    return Number([...s].map(c => DIGITS.indexOf(c)).join(""));
  }
  let total = 0;
  let section = 0;
  let digit = 0;
  for (const c of s) {
    const d = DIGITS.indexOf(c);
    if (d >= 0) digit = d;
    else if (c === "万" || c === "億") {
      total += (section + digit || 1) * (c === "万" ? 1e4 : 1e8);
      section = digit = 0;
    } else {
      section += (digit || 1) * { 十: 10, 百: 100, 千: 1000 }[c]!;
      digit = 0;
    }
  }
  return total + section + digit;
};

const below10000 = (n: number): string => {
  const [th, h, t, o] = [1000, 100, 10, 1].map(u => Math.floor(n / u) % 10);
  const thousand = ["", "せん", "にせん", "さんぜん"][th] ?? "";
  const hundred = ["", "ひゃく", "にひゃく", "さんびゃく"][h] ?? "";
  return (
    (th === 8 ? "はっせん" : thousand || (th ? `${ONES[th]}せん` : "")) +
    (h === 6
      ? "ろっぴゃく"
      : h === 8
        ? "はっぴゃく"
        : hundred || (h ? `${ONES[h]}ひゃく` : "")) +
    (t ? `${t > 1 ? ONES[t] : ""}じゅう` : "") +
    ONES[o]
  );
};

const plain = (n: number): string => {
  if (n === 0) return "ゼロ";
  const oku = Math.floor(n / 1e8);
  const man = Math.floor(n / 1e4) % 1e4;
  return (
    (oku ? `${below10000(oku)}おく` : "") +
    (man ? `${below10000(man)}まん` : "") +
    below10000(n % 1e4)
  );
};

/** Days of the month and counts of days that are not number + にち */
const DAYS: Record<number, string> = {
  2: "ふつか",
  3: "みっか",
  4: "よっか",
  5: "いつか",
  6: "むいか",
  7: "なのか",
  8: "ようか",
  9: "ここのか",
  10: "とおか",
  14: "じゅうよっか",
  20: "はつか",
  24: "にじゅうよっか",
};

/** Counters read with ひと and ふた for one and two */
const NATIVE: Record<string, string> = {
  晩: "ばん",
  組: "くみ",
  皿: "さら",
  箱: "はこ",
  桁: "けた",
  家族: "かぞく",
  通り: "とおり",
};

/** The reading of each counter that takes part in no irregular form */
const COUNTERS: Record<string, string> = {
  分の: "ぶんの",
  か月: "かげつ",
  か所: "かしょ",
  か国: "かこく",
  世紀: "せいき",
  種類: "しゅるい",
  周年: "しゅうねん",
  週間: "しゅうかん",
  時間: "じかん",
  回: "かい",
  階: "かい",
  軒: "けん",
  個: "こ",
  局: "きょく",
  曲: "きょく",
  句: "く",
  冊: "さつ",
  歳: "さい",
  週: "しゅう",
  点: "てん",
  頭: "とう",
  着: "ちゃく",
  通: "つう",
  本: "ほん",
  匹: "ひき",
  杯: "はい",
  泊: "はく",
  分: "ふん",
  歩: "ほ",
  時: "じ",
  年: "ねん",
  人: "にん",
  日: "にち",
  月: "がつ",
  円: "えん",
  度: "ど",
  倍: "ばい",
  枚: "まい",
  台: "だい",
  番: "ばん",
  秒: "びょう",
  割: "わり",
  位: "い",
  名: "めい",
  号: "ごう",
  代: "だい",
  面: "めん",
  語: "ご",
  世帯: "せたい",
  ...NATIVE,
};

const NUMERAL =
  "[何数][十百千万億]+|[〇一二三四五六七八九十百千万億]+|[何数]|\\d+";
const COUNTER = Object.keys(COUNTERS)
  .sort((a, b) => b.length - a.length)
  .join("|");

/**
 * Matches a number and the counter after it, if any. 三分の一 is a third,
 * but 三分の間 is three minutes, so 分の counts only before a number. 一つ is
 * a word of its own, which the tokenizer knows.
 */
export const NUMBER = new RegExp(
  `(?<![〇一二三四五六七八九十百千万億何数\\d.．])(${NUMERAL})(?![\\d.．つ])((?!分の(?![一二三四五六七八九十]))(?:${COUNTER})|分)?`,
  "g",
);

const voiced = (s: string) =>
  String.fromCharCode(s.charCodeAt(0) + 1) + s.slice(1);
const plosive = (s: string) =>
  String.fromCharCode(s.charCodeAt(0) + 2) + s.slice(1);

/** いち + かい → いっかい, さん + ほん → さんぼん, and so on */
const join = (n: string, counter: string, c: string): string => {
  const first = c[0];
  const k = "かきくけこ".includes(first);
  const h = "はひふへほ".includes(first);
  const st = "さしすせそたちつてと".includes(first);
  if (!k && !h && !st) return n + c;

  // The last sound of the number becomes っ
  const geminate =
    /(いち|はち|じゅう)$/.test(n) || ((k || h) && /(ろく|ひゃく)$/.test(n));
  if (geminate) {
    const stem = n.replace(/じゅう$/, "じゅ").replace(/[ちく]$/, "");
    return `${stem}っ${h ? plosive(c) : c}`;
  }
  if (h && /(さん|なん)$/.test(n)) {
    return n + ("分歩泊".includes(counter) ? plosive(c) : voiced(c));
  }
  if (/よん$/.test(n) && "分泊".includes(counter)) return n + plosive(c);
  if (/(さん|なん)$/.test(n) && "階軒".includes(counter)) return n + voiced(c);
  return n + c;
};

/** The reading of a number as written, with the counter that follows it */
export function numberReading(numeral: string, counter = ""): string {
  const prefix = /^[何数]/.exec(numeral)?.[0];
  const digits = prefix ? numeral.slice(1) : numeral;
  const c = COUNTERS[counter] ?? "";

  if (numeral === "数" && counter === "日") return "すうじつ";
  if (prefix) {
    let n = prefix === "何" ? "なん" : "すう";
    if (digits) {
      const rest = plain(toNumber(digits));
      n +=
        prefix === "何" && /^(ひゃく|せん)/.test(rest)
          ? rest.replace(/^ひ/, "び").replace(/^せ/, "ぜ")
          : digits[0] === "万" || digits[0] === "億"
            ? rest.replace(/^いち/, "")
            : rest;
    }
    return join(n, counter, c);
  }

  const n = toNumber(digits);
  if (counter === "人" && n === 1) return "ひとり";
  if (counter === "人" && n === 2) return "ふたり";
  if (counter === "日" && DAYS[n]) return DAYS[n];
  if (counter === "歳" && n === 20) return "はたち";
  if (counter === "月" && n === 4) return "しがつ";
  if (counter === "月" && n === 7) return "しちがつ";
  if (counter === "時" && n % 10 === 7) {
    return `${plain(n).replace(/なな$/, "しち")}じ`;
  }
  if (NATIVE[counter] && n === 1) return `ひと${c}`;
  if (NATIVE[counter] && n === 2) return `ふた${c}`;

  let reading = plain(n);
  if (["人", "年", "時", "時間"].includes(counter)) {
    reading = reading.replace(/よん$/, "よ");
  }
  if (["時", "時間", "月"].includes(counter)) {
    reading = reading.replace(/きゅう$/, "く");
  }
  return join(reading, counter, c);
}
