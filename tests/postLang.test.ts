import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { postLang } from "../src/utils/postLang";

describe("postLang", () => {
  it("leaves English prose as the site language", () => {
    expect(postLang("A post about Kubernetes and the scheduler.")).toBe(
      undefined,
    );
  });

  it("marks prose that is mostly Chinese", () => {
    expect(postLang("這篇文章介紹 Rails 的 N+1 問題，以及如何避免它。")).toBe(
      "zh-Hant",
    );
  });

  it("ignores code, which is English even in a Chinese post", () => {
    const body = [
      "簡單說明一下用法。",
      "```ruby",
      "class User < ApplicationRecord; has_many :posts; end",
      "User.includes(:posts).where(active: true).each { |u| puts u.name }",
      "```",
    ].join("\n");
    expect(postLang(body)).toBe("zh-Hant");
  });

  it("tags exactly the thirteen Chinese posts in the collection", () => {
    const dir = "src/content/posts";
    const zh = readdirSync(dir).filter(
      f => postLang(readFileSync(`${dir}/${f}`, "utf8")) === "zh-Hant",
    );
    expect(zh).toHaveLength(13);
  });
});
