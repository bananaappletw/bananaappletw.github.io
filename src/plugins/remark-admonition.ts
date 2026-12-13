import type { Root, RootContent, Paragraph } from "mdast";

/**
 * Docusaurus admonitions — `:::warning` … `:::` — become an aside.
 *
 * The posts came over from Docusaurus in June 2026 still carrying five of
 * these, and Astro's markdown has no directive syntax, so each one rendered as
 * a literal ":::warning" paragraph, its body, and a lone ":::". Parsed as
 * plain markdown they arrive as sibling paragraphs: an opener whose whole text
 * is `:::kind`, the body, and a closer whose whole text is `:::`. This walks
 * the top level, which is the only place the collection uses them, and wraps
 * everything between the two in `<aside class="callout" data-kind="…">` with
 * a label first. An opener with no closer is left alone rather than eating
 * the rest of the post.
 */

const LABELS: Record<string, string> = {
  note: "Note",
  tip: "Tip",
  info: "Note",
  caution: "Caution",
  warning: "Warning",
  danger: "Warning",
};

const textOf = (node: RootContent): string | undefined =>
  node.type === "paragraph" &&
  node.children.length === 1 &&
  node.children[0].type === "text"
    ? node.children[0].value.trim()
    : undefined;

export function remarkAdmonition() {
  return (tree: Root) => {
    const out: RootContent[] = [];
    const nodes = tree.children;

    for (let i = 0; i < nodes.length; i++) {
      const kind = textOf(nodes[i])
        ?.match(/^:::(\w+)$/)?.[1]
        ?.toLowerCase();
      const close = kind
        ? nodes.findIndex((n, j) => j > i && textOf(n) === ":::")
        : -1;

      if (!kind || close === -1) {
        out.push(nodes[i]);
        continue;
      }

      const label: Paragraph = {
        type: "paragraph",
        children: [{ type: "text", value: LABELS[kind] ?? "Note" }],
        data: { hProperties: { className: ["callout-label"] } },
      };

      out.push({
        type: "blockquote",
        children: [label, ...(nodes.slice(i + 1, close) as Paragraph[])],
        data: {
          hName: "aside",
          hProperties: { className: ["callout"], dataKind: kind },
        },
      });
      i = close;
    }

    tree.children = out;
  };
}
