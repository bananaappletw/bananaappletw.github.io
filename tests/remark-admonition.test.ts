import { describe, it, expect } from "vitest";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import { remarkAdmonition } from "../src/plugins/remark-admonition";

const render = (md: string) =>
  String(
    unified()
      .use(remarkParse)
      .use(remarkAdmonition)
      .use(remarkRehype)
      .use(rehypeStringify)
      .processSync(md),
  );

describe("remarkAdmonition", () => {
  it("wraps a Docusaurus admonition in a labelled aside", () => {
    const html = render(":::warning\n\nLock your desktop.\n\n:::\n");
    expect(html).toContain('<aside class="callout" data-kind="warning">');
    expect(html).toContain('<p class="callout-label">Warning</p>');
    expect(html).toContain("<p>Lock your desktop.</p>");
    expect(html).not.toContain(":::");
  });

  it("keeps several paragraphs and inline markup inside one aside", () => {
    const html = render(":::info\n\nOne `code`.\n\nTwo [link](/x).\n\n:::\n");
    expect(html.match(/<aside/g)).toHaveLength(1);
    expect(html).toContain("<code>code</code>");
    expect(html).toContain('<a href="/x">link</a>');
    expect(html).toContain('<p class="callout-label">Note</p>');
  });

  it("leaves an opener with no closer alone", () => {
    const html = render(":::warning\n\nNo end.\n");
    expect(html).not.toContain("<aside");
    expect(html).toContain(":::warning");
  });

  it("leaves no admonition unconverted in the collection", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const dir = "src/content/posts";
    for (const f of readdirSync(dir)) {
      const body = readFileSync(`${dir}/${f}`, "utf8").replace(
        /^---[\s\S]*?\n---/,
        "",
      );
      if (!body.includes(":::")) continue;
      expect(render(body), f).not.toMatch(/<p>:::/);
    }
  });
});
