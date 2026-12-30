import { describe, it, expect } from "vitest";
import { furigana } from "../src/utils/furigana";
import { numberReading } from "../src/utils/japanese-numbers";

/** The text as it is read aloud: each kanji run replaced by its reading */
const read = async (s: string, known?: Map<string, string>) =>
  (await furigana(s, known)).replace(
    /<ruby>[^<]*<rt[^>]*>([^<]*)<\/rt><\/ruby>/g,
    "$1",
  );

describe("numberReading", () => {
  it.each([
    ["一", "人", "ひとり"],
    ["二", "人", "ふたり"],
    ["四", "人", "よにん"],
    ["十四", "人", "じゅうよにん"],
    ["何", "人", "なんにん"],
    ["二", "日", "ふつか"],
    ["二十", "日", "はつか"],
    ["二十四", "日", "にじゅうよっか"],
    ["三十", "分", "さんじゅっぷん"],
    ["四", "分", "よんぷん"],
    ["五", "分", "ごふん"],
    ["何", "分", "なんぷん"],
    ["九", "時", "くじ"],
    ["四", "年", "よねん"],
    ["三", "本", "さんぼん"],
    ["一", "匹", "いっぴき"],
    ["六", "杯", "ろっぱい"],
    ["三", "階", "さんがい"],
    ["何", "回", "なんかい"],
    ["一", "冊", "いっさつ"],
    ["二十", "歳", "はたち"],
    ["三百", "円", "さんびゃくえん"],
    ["八千", "", "はっせん"],
    ["何十", "軒", "なんじゅっけん"],
    ["一九九五", "年", "せんきゅうひゃくきゅうじゅうごねん"],
    ["15", "日", "じゅうごにち"],
    ["数", "日", "すうじつ"],
    ["三", "分の", "さんぶんの"],
  ])("reads %s%s as %s", (n, counter, reading) => {
    expect(numberReading(n, counter)).toBe(reading);
  });
});

describe("furigana", () => {
  it("reads numbers with their counters", async () => {
    expect(await read("妹が二人います。")).toBe("いもうとがふたりいます。");
    expect(await read("四月一日に")).toBe("しがつついたちに");
    expect(await read("一日休みます")).toBe("いちにちやすみます");
    expect(await read("一日中寝た")).toBe("いちにちじゅうねた");
    expect(await read("三分の一")).toBe("さんぶんのいち");
  });

  it("leaves 一つ, 二つ and the like to the tokenizer", async () => {
    expect(await read("一つください")).toBe("ひとつください");
    expect(await read("一つひとつ見る")).toBe("ひとつひとつみる");
    expect(await read("りんごが三つある")).toBe("りんごがみっつある");
    expect(await read("何一つない")).toBe("なにひとつない");
  });

  it("tells ten minutes from enough", async () => {
    expect(await read("十分ほど歩く")).toBe("じゅっぷんほどあるく");
    expect(await read("これで十分です")).toBe("これでじゅうぶんです");
  });

  it("joins a listed word the tokenizer splits", async () => {
    const known = new Map([["落着く", "おちつく"]]);
    expect(await read("気持ちが落着く。", known)).toBe("きもちがおちつく。");
  });

  it("does not take part of a number for a listed word", async () => {
    const known = new Map([["人目", "ひとめ"]]);
    expect(await read("三人目の客", known)).toBe("さんにんめのきゃく");
  });

  it("picks one reading where the list gives two", async () => {
    const known = new Map([
      ["行く", "いく・ゆく"],
      ["毎年", "まいねん・まいとし"],
      ["帰り", "かえり"],
    ]);
    expect(await read("毎年行く", known)).toBe("まいとしいく");
    expect(await read("仕事帰りの人", known)).toBe("しごとがえりのひと");
  });

  it("corrects readings by context", async () => {
    expect(await read("古い港町")).toBe("ふるいみなとまち");
    expect(await read("授業の後、")).toBe("じゅぎょうのあと、");
    expect(await read("長い間、")).toBe("ながいあいだ、");
    expect(await read("あっという間に")).toBe("あっというまに");
    expect(await read("窓が開いて")).toBe("まどがあいて");
    expect(await read("会を開いて")).toBe("かいをひらいて");
  });
});
