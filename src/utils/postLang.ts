/**
 * The language a post is written in, when it is not the site's.
 *
 * Thirteen posts are Traditional Chinese and nothing in their frontmatter
 * says so. Counted rather than declared, so a new post cannot forget it:
 * Han characters against Latin words, with code stripped first, because a
 * Chinese post about Rails is still mostly code-shaped English inside its
 * fences. In the collection the split is clean — every Chinese post is
 * above 0.6 Han, every English post is at 0.
 *
 * Returns undefined for the site language, so the attribute is omitted.
 */
export function postLang(body: string): "zh-Hant" | undefined {
  const prose = body
    .replace(/^---[\s\S]*?\n---/, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`\n]*`/g, "");
  const han = prose.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = prose.match(/[A-Za-z]+/g)?.length ?? 0;
  return han > words ? "zh-Hant" : undefined;
}
