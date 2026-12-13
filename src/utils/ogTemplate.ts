import satori from "satori";
import sharp from "sharp";
import { fontData, experimental_getFontFileURL } from "astro:assets";
import { getFontPathByWeight } from "@/utils/getFontPathByWeight";
import { tokens } from "@/utils/tokens";

/**
 * Social cards always render in the hollowed world. It is the site's true
 * state, and a dark card stands out in a timeline of light ones.
 *
 * satori supports no gradients here, so the atmosphere layers are omitted;
 * a flat ground is correct at 1200x630.
 */
const c = tokens.hollowed;

type Child = Record<string, unknown>;

/**
 * Han characters, and the CJK punctuation and full-width forms that travel
 * with them. Literata has none of these, so without a second face satori
 * draws each one as an empty box.
 */
const CJK = /[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/gu;

/**
 * A Noto Serif TC holding exactly the CJK characters on this card, or null
 * when there are none. Google Fonts subsets by `text=` and, to a client that
 * does not announce woff2 support, serves TrueType, which is what satori
 * reads; a card's worth of characters is a few KB rather than the face's
 * 10MB. It fails the build rather than ship a card of empty boxes.
 */
async function hanFace(content: string): Promise<ArrayBuffer | null> {
  const chars = [...new Set(content.match(CJK) ?? [])].join("");
  if (!chars) return null;

  const css = await fetch(
    `https://fonts.googleapis.com/css2?family=Noto+Serif+TC&text=${encodeURIComponent(chars)}`,
  ).then(res => res.text());
  const src = css.match(/url\((https:[^)]+)\)/)?.[1];
  if (!src) {
    throw new Error(`No Noto Serif TC subset for the OG card: ${chars}`);
  }
  return fetch(src).then(res => res.arrayBuffer());
}

const text = (
  content: string,
  style: Record<string, string | number>,
): Child => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children: content },
});

export async function renderOgImage(
  title: string,
  subtitle: string,
  hostname: string,
  url: URL,
): Promise<Response> {
  // `--font-og` rather than `--font-display`: it is the same face at the same
  // weight, registered separately so that TrueType is emitted for satori
  // without also being declared to the browser. See astro.config.ts.
  //
  // 400, because that is the weight the face actually ships. This lookup
  // silently fails the whole build if the requested weight is absent.
  const fontPath = getFontPathByWeight(fontData["--font-og"], 400);

  if (fontPath === undefined) {
    throw new Error("Cannot find the font path for the OG template.");
  }

  const fontBytes = await fetch(
    experimental_getFontFileURL(fontPath, url),
  ).then(res => res.arrayBuffer());

  const han = await hanFace(title + subtitle);

  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: c["--ground"],
          padding: "72px 80px",
          fontFamily: "Body, Han",
        },
        children: [
          // The carved rule, in the ornament channel — bone, not gold.
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                width: "56px",
                height: "3px",
                background: c["--ornament"],
              },
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                flexDirection: "column",
                gap: "26px",
                maxWidth: "900px",
              },
              children: [
                text(title, {
                  fontFamily: "Display, Han",
                  fontSize: 62,
                  lineHeight: 1.12,
                  letterSpacing: "0.015em",
                  color: c["--text"],
                }),
                text(subtitle, {
                  fontSize: 27,
                  lineHeight: 1.5,
                  color: c["--text-3"],
                }),
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
              },
              children: [
                text(hostname, {
                  fontFamily: "Display",
                  fontSize: 20,
                  letterSpacing: "0.24em",
                  textTransform: "uppercase",
                  color: c["--text-4"],
                }),
                // The single gold moment on the card.
                text("◆", { fontSize: 22, color: c["--torch"] }),
              ],
            },
          },
        ],
      },
    },
    {
      width: 1200,
      height: 630,
      embedFont: true,
      fonts: [
        { name: "Display", data: fontBytes, weight: 400, style: "normal" },
        { name: "Body", data: fontBytes, weight: 400, style: "normal" },
        ...(han
          ? [
              {
                name: "Han",
                data: han,
                weight: 400 as const,
                style: "normal" as const,
              },
            ]
          : []),
      ],
    },
  );

  const png = await sharp(Buffer.from(svg)).png().toBuffer();

  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
}
