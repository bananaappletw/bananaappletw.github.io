# Torchlight — Design System

A theme for a personal technical blog, built on FromSoftware's design language rather than on a palette.

**Kindled** is Anor Londo: white ground, gold leaf, lapis ultramarine, a warm shaft falling as through a clerestory window. **Hollowed** is Lordran with the fire burning low: warm sepia off the Dark Souls Remastered ramp, biscuit gold, ornament dimmed to bone. The pairing is Souls' own — the Age of Fire against the Abyss.

Torchlight is a constraint system, not a component library. Where a rule and a whim disagree, the rule wins.

**North star.** _Story through environment, not chrome. Space is the primary material. One light source, and falloff. Gold is rare relief._

- Color lives in [`tokens.json`](./tokens.json) and nowhere else.
- `scripts/build-tokens.mjs` generates `src/styles/tokens.css` from it; `tests/tokens.test.ts` enforces the rules below.

---

## 0. The direction — Ash

Three directions were prototyped rather than argued about, and a fourth and fifth added later: **A — Item Description** (the page as a Souls menu panel), **B — Ash**, **C — Illuminated** (the manuscript), **D — Datasheet** (darksouls.jp's own product page), **E — Stained Glass** (an arched header inside a shaft of light). All five are in [`prototypes/five-directions.html`](./prototypes/five-directions.html), each shown in both worlds.

**B — Ash was chosen, on 16 August 2026.**

Ash is the absence of chrome. No panels, no frames, no borders around content, no backdrop blur, no drop shadows, no corner marks. A narrow column of text in a dark room, lit from above; gold arrives only under the cursor. The atmosphere layers (§3) and the type scale (§5) carry the theme by themselves — if a device has to be drawn to make the page read as Torchlight, it is the wrong device.

The branch had previously hedged between B and A, keeping the panel recipe and the inscription while otherwise following Ash. That hedge is why it never settled. The A and C devices have been removed, not merely unused:

| Removed                                | Was                                                     |
| -------------------------------------- | ------------------------------------------------------- |
| `.panel` recipe                        | fill, border, blur, top-edge highlight, downward shadow |
| `Inscription.astro` and `.inscription` | the Souls item panel, one per post                      |
| `--blur`, `--edge`, `--shadow` tokens  | existed only to build panels                            |
| Framed code blocks                     | now one rule on the left, the same mark blockquote uses |

Anything that reintroduces a lifted surface is a regression against this section, not a new idea.

---

## 1. The four principles

Taken from how FromSoftware actually builds, not from how Souls looks in a screenshot.

**1. Story through environment, not text.** Miyazaki tells the story through the world rather than through explanation. The interface follows: almost nothing on screen explains itself. The header is an 11px corner HUD; there are no icon rows, no share buttons shaped like buttons, no decorative chips. Structure carries the meaning.

**2. Verticality.** The player is pushed up to take in scale, or down into the dark. Pages open on a tall, near-empty gate — up to 230px of nothing above the title — and section headings get up to 128px of clearance. Space is the material, not the gap between components.

**3. One light source, and falloff.** Only the path ahead is lit. A single shaft enters above the content, haze fills three depths, and the vignette drains the edges. Film grain sits over all of it, because a dark page without grain reads as clean vector art rather than as a photographed room.

**4. Gold is rare relief.** Lordran is muted brown and grey; Anor Londo's golden sunlight lands _because_ it is scarce. Gold appears three times on a page — the flame, the focus ring, and a link under the cursor. Listing titles, tags, nav items and section marks are all deliberately not gold. This is the rule most easily lost: distributing the accent turns relief into wallpaper.

---

## 2. Ten invariants

1. Grounds are warm sepia `#100f0d` (hollowed) and white `#ffffff` (kindled). Hollowed always carries the atmosphere layers of §3 — flat black reads as an empty page, not a dark room.
2. **Gold appears at most three times in a viewport.** Not a percentage — a count (§4).
3. Three hues total: gold, arcane, ember. A fourth is how a theme becomes a costume.
4. All neutrals are warm in both worlds. Hollowed is _desaturated_, which is a different axis from _cold_: the world is dying, not refrigerated.
5. Display type is engraved serif; body is a separate reading serif; mono appears only inside code.
6. Chrome body copy sits at `--text-2`, not `--text`. Post prose is the exception: it reads at `--text`, matched to jamesclear.com's article contrast (24 Nov 2026).
7. Contrast has a ceiling as well as a floor: `--text` targets 8–13:1 and never exceeds 14:1 (§12).
8. Ornament reads `--ornament`, never `--torch`, so it goes out with the world.
9. **Nothing is elevated.** The theme is Ash (§0): no panels, no frames, no drop shadows, no backdrop blur. Depth is the room's light and falloff, never a surface lifted off the page.
10. Two ornament types per viewport, maximum. Space and light do the work that marks would otherwise do.

---

## 3. The two worlds

### What changes

|                 | Kindled                                  | Hollowed                                          |
| --------------- | ---------------------------------------- | ------------------------------------------------- |
| Ground          | White `#ffffff`                          | Warm sepia `#100f0d`                              |
| Ink             | `#332f26` (13.3:1)                       | Parchment `#dbd4c7` (13.0:1)                      |
| Neutrals        | Warm ivory                               | Desaturated sepia                                 |
| Gold            | Gold leaf `#96631a`                      | Biscuit `#cda76b`                                 |
| Arcane register | Lapis ultramarine `#2f5296`              | Dulled teal `#659091`                             |
| `--ornament`    | **equals gold** — ornament is gilded     | **equals `--text-4`** — ornament has gone to bone |
| Light layers    | Warm shaft from above, parchment falloff | Warm glow at the centre, black falloff            |

### The arcane register changes character

This is the one token whose _meaning_ shifts between worlds rather than just its value. Hollowed, `--arcane` is frost teal — cold, dulled, magic that has gone out with everything else. Kindled, it is lapis ultramarine `#2f5296`: stained glass and the ultramarine of illuminated manuscripts, the most expensive pigment a medieval scriptorium owned and the one reserved for the sacred.

The register it marks is unchanged — code, diagrams, footnotes, asides, the sideways step out of the prose. What changes is whether that step reads as dead or as divine.

### The air

The hollowed world is a hall with a fire still burning in it, not a switched-off page. Four fixed layers plus grain produce that, applied once at page level and never to a component.

```css
.air {
  z-index: 0;
  pointer-events: none;
  background:
    radial-gradient(46% 42% at 50% -6%, var(--shaft), transparent 72%),
    radial-gradient(110% 52% at 50% 4%, var(--haze), transparent 70%),
    radial-gradient(140% 60% at 50% 108%, var(--haze), transparent 68%),
    radial-gradient(130% 100% at 50% 40%, transparent 32%, var(--vignette) 100%);
}

.grain {
  z-index: 0; /* behind the content — at 2 it renders every glyph through noise */
  opacity: var(--grain);
  background-image: url("data:image/svg+xml,…feTurbulence…");
}
```

`--shaft` is the single source, narrow so most of the page is not lit by it. `--haze` fills at two further depths — one under the shaft, one rising from the bottom — so the dark has volume rather than being a flat fill. `--vignette` drains the edges.

Grain is the layer people forget. At 5.5% over a dark page it is the difference between a photographed room and clean vector art. It is static; animated grain is nauseating.

Kindled runs the same layers to the opposite end: the shaft is a clerestory window at 42% warm white, the haze is parchment, and grain drops to 1.2%. Neither world gets a bespoke rule — the layers always render and the tokens decide what they mean.

**Implementation note.** `position: fixed` and `inset: 0` are applied as Tailwind utilities in the markup, not in these rules. Tailwind hoists those two declarations into `.fixed` / `.inset-0` and strips them from hand-written rules, which silently shipped the whole atmosphere unpositioned.

### The ornament channel

`--ornament` is what makes the flip a world change rather than a palette swap. Rune bullets and any structural mark read from it — never from `--torch` directly, which is the anti-pattern that would leave ornament lit in a dead world.

It equals `--text-4` in both worlds: bone on the dark ground, warm grey on paper. A mark carries the world's quietest ink, so nothing moves and nothing is removed when the world hollows — the light has simply gone out of the room.

**It was gold when kindled until the light world was actually looked at, on 19 August 2026.** The about page sets twenty rune bullets, and twenty gilded marks in one viewport is precisely the failure the three-times rule below exists to prevent; the bonfire, whose own comment says only the flame is gold, had a gilded sword and pyre to go with it. Gilding is for the thing that is rare, and a bullet is the least rare mark on the site. `tests/tokens.test.ts` asserts the equality in both worlds, and asserts that ornament is never `--torch`.

> **This rule and §4 used to disagree, and §4 won.** The rune bullet is the one ornament that repeats, so gilding the channel gilded it once per list item: a kindled post scrolled into a bulleted list painted ten gold marks in a viewport where §2 invariant 2 allows three. The channel is bone in both worlds now, asserted in both directions; §15 keeps the numbers that decided it.

```css
.app-prose ul > li::before {
  background: var(--ornament);
}
```

`ornament.css` carries a second, identical rule for `.rune-list`, but **no
markup in `src/` applies that class** — the prose rule above is the only live
bullet in the theme. Anything that changes bullets changes one line.

### The transition

**Flipping worlds is instant.** No wash, no veil, no fade — the attribute changes on the click and the page is simply in the other world.

This was arrived at in three steps, and the middle one is the instructive part. The flip originally ran a full-viewport wash carrying the world's name in Display caps, `--blood` going hollow and `--torch` kindling, and held the actual swap behind a 300ms timer so the change happened unseen beneath it. That was a button that did nothing for a third of a second followed by a 1400ms loading screen. Making the swap instant and shortening the wash to 620ms fixed the lie but not the complaint: **the flip is a control, not a moment.** It is used repeatedly, and anything animated on it is something the reader has to sit through again each time.

The general rule, which is worth more than the flourish was: **a control answers immediately, and if a flourish cannot play over that answer without delaying it, the flourish loses.**

This is the theme's one permitted flourish. It is spent here because the world change is the theme's central idea; nothing else in the page gets an equivalent moment.

### Token wiring

`scripts/build-tokens.mjs` emits this shape from `tokens.json`; it is never hand-written. The complete hollowed palette lands on bare `:root`, and only token values are redefined for kindled. Never define a color inside a media query or `[data-theme]` block with no bare-`:root` counterpart — that is how a page renders one world's text on the other world's ground.

```css
:root {
  --ground: #100f0d;
  --torch: #cda76b;
  --ornament: #6d5f4c; /* …hollowed… */
}

@media (prefers-color-scheme: light) {
  :root:not([data-theme="dark"]):not([data-theme="hollowed"]) {
    /* …kindled… */
  }
}
:root[data-theme="light"],
:root[data-theme="kindled"] {
  /* …kindled… */
}
```

Host stamps map onto worlds: `dark` → hollowed, `light` → kindled. The explicit world names are accepted as aliases so the site's own control can set them directly.

---

## 4. Color

Values are in [`tokens.json`](./tokens.json). This section covers how they are spent.

### The three hues

| Hue    | Token      | Means                                                                                        | Never used for                                      |
| ------ | ---------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Gold   | `--torch`  | Rare relief: the flame, an inscription heading, a link under the cursor                      | Listing titles, tags, nav, section marks, body text |
| Arcane | `--arcane` | A sideways step: code, diagrams, footnotes, inline code. Dulled teal hollowed, lapis kindled | Primary navigation, buttons                         |
| Ember  | `--blood`  | Danger, removed, deprecated, breaking                                                        | Any decorative use                                  |

Three hues is the ceiling. A fourth is how a fantasy theme becomes a costume.

### Gold appears three times

The 8% area budget an earlier draft used was too permissive: it allowed gold on every link, tag and nav item and still passed. The rule that actually holds is a count.

**Gold appears at most three times in a viewport.** On a post page that is the flame in the HUD, an inscription heading, and whatever link the cursor happens to be over. Everything else — listing titles, tags, breadcrumbs, pagination, section headings, rules, bullets — is a neutral.

**Amendment, 20 August 2026 — `--blood` in the scene layer.** `--blood` is semantic in the interface and never decorative: danger, removed, deprecated, breaking. Inside a scene it carries no state, because nothing in that layer is clickable, labelled or live, so the question the rule protects against — does red mean danger here — cannot arise. It is therefore free in the scene layer and **no scene but Court may use it** (`scenes.md` §4). A royal house's colour going from blood to brick is this theme's own subject; refusing it would protect the letter of the rule at the cost of its point.

Links are the sharp edge of this. They sit in `--text` with a `--text-4` underline and only turn gold on hover. A page of gold links is the failure mode: Anor Londo's sunlight lands because Lordran is brown.

### Text levels

Four levels per world. `--text-4` sits near 3.0:1 on ground and is legal for ornament and disabled controls, illegal for anything a reader must read.

---

## 5. Typography

### Faces

**One family: Literata**, for display and for body alike, since 13 December 2026. Drawn by TypeTogether for Google Play Books — for long reading on screens at body size, which is the job here. It is sturdy, open and even: a large x-height, low stroke contrast, and none of the calligraphic irregularity that made its predecessor read as texture over a long page.

Display sits at **400**: Literata at regular weight is already substantial at title size, and the theme's own rule is that space and size carry hierarchy, not weight. Bold is **700**. Tailwind's prose defaults `strong` to 600; that is overridden to 700 rather than left to a weight the static family does not ship.

Dropping the second family is deliberate rather than thrifty. A display face exists to contrast with a body face; this theme argues that _space_ creates hierarchy, and running two faces to say what clearance already says is the same duplication as putting a rule under a heading that has 90px above it. Mono still appears, but only inside code.

**Nothing on this site is set in capitals.** Not titles, not the HUD, not eyebrows, dates or footers. This replaced a scheme where titles were small caps and every label was uppercase at `0.14em`, and it was decided on one criterion: reading. Capitals are slower to read than lowercase because word shapes collapse to rectangles, and a blog is a thing to read rather than a thing to look at.

Three faces preceded it. **Cinzel** — the open relative of Trajan, and the closest thing to what Dark Souls uses — was replaced because it is a **capitals** face: its lowercase sprawls at display size, which is why every title had to be forced into small caps to hide it. **A workaround that load-bearing is a sign the face is wrong for the job**, not a sign the job needs a workaround. **Marcellus** replaced it briefly and reads well, but is architectural where this blog wanted something scholarly. **Cardo**, a Bembo descendant cut for medievalists, held the job from August until 8 September 2026 and was right about register and wrong about medium — see below.

**Why Cardo came off, and the rule it leaves behind: a face has to survive the ground it is set on.** Cardo's stroke contrast, the width of the `o` at its thickest over its width at its thinnest, measured by scanline across the shipped outline, is **2.45:1**, and its thin stroke is **0.0333em**. A Renaissance book face runs high like that because it was cut for metal type, where ink spreads on damp paper and _fattens_ the thin strokes. A screen does the reverse, and a light stroke on a dark ground thins further still, because a bright edge bleeds outward into the dark rather than the dark into it.

At the 30px prose the theme carried until 8 September, that thin stroke was **1.00px** — exactly on the edge, and holding. Bringing the scale down to a comfortable x-height that same day took it to **0.77px**. Below a pixel a stroke is not drawn, it is smeared, and the page stopped reading as type. **The size correction was right; it is what exposed the face underneath.**

Thirteen faces were measured the same way. Alegreya runs **1.49:1**, the lowest of them, and holds **1.18px** at the size that gives it the same x-height. The five that clear a 1.05px thin stroke at that x-height are Alegreya (1.20), Faustina (1.19), Literata (1.16), Source Serif 4 (1.13) and Vollkorn (1.07). Alegreya wins on more than the number: it is a literature face, which is the register §5 asked for in the first place.

**The check to run before adopting any face here:** thin stroke, in CSS pixels, at the size that gives the intended x-height. Under 1.0px it will not hold on `--ground`. Contrast alone is not the test and neither is x-height alone; it is the two together, resolved into pixels.

**Why Alegreya came off, 13 December 2026.** Alegreya passed the stroke check below and was chosen for register — a literature face, Renaissance-rooted and a little irregular by design. Read at length, that irregularity was the problem: the reader's verdict was that the site's type was not good for reading. Eight serifs were measured from the files Google serves, by the same scanline method for all of them, with the thin stroke resolved at the x-height prose is set to:

| Face           | x-height | thin stroke | contrast | thin stroke vs Alegreya at equal x-height |
| -------------- | -------- | ----------- | -------- | ----------------------------------------- |
| **Literata**   | 0.507em  | 0.0580em    | 1.76:1   | **+7%**                                   |
| Faustina       | 0.494em  | 0.0579em    | 1.55:1   | +11%                                      |
| Alegreya (was) | 0.456em  | 0.0485em    | 1.69:1   | —                                         |
| Source Serif 4 | 0.492em  | 0.0520em    | 1.90:1   | −1%                                       |
| Vollkorn       | 0.460em  | 0.0482em    | 2.10:1   | −1%                                       |
| Merriweather   | 0.556em  | 0.0569em    | 2.04:1   | −3%                                       |
| PT Serif       | 0.500em  | 0.0442em    | 2.17:1   | −16%                                      |
| Lora           | 0.500em  | 0.0380em    | 2.69:1   | −28%                                      |

Faustina edges it on the number, but it is a compact newspaper face; Literata was drawn for exactly this — long-form reading on screen — and is the one reading-focused face that also clears the stroke check with room. (These x-heights are the `x` glyph's bounding box, so Alegreya reads 0.456 here against 0.452 below; compare within a table, not across.)

**Chinese: Noto Serif TC, second in the stack.** Thirteen posts are Traditional Chinese, and the Latin face has no Han glyphs, so until 13 December 2026 their text fell to whatever the reader's system called `serif` — usually a sans such as Microsoft JhengHei beside the Latin serif. Noto Serif TC (思源宋體) is a Ming face, the Han counterpart of the book register the Latin face carries, and is the usual pick for long Chinese reading on screen.

- **Order is the whole trick.** `--font-display` and `--font-body` are composed in `global.css` as Literata, then Noto Serif TC, then Palatino, Georgia, `serif`. Literata is registered with **no fallbacks**, because a generic family ends the search: browsers resolve `serif` per script, so it always has a Han glyph and Noto would never be reached. Noto must come second, not first — Google's most common slice carries basic Latin, and first it would set every English word in Noto.
- **Cost on English pages is zero.** Google slices the face into ~100 woff2 files by `unicode-range`; a page fetches only the slices for characters it holds. A Chinese post loads about 14.
- **Chinese posts are found by counting, not by frontmatter.** `src/utils/postLang.ts` compares Han characters against Latin words with code stripped, and tags the post's gate and article `lang="zh-Hant"`. The split is clean: every Chinese post is above 0.6 Han, every English post is at 0.
- **`:lang(zh)` re-solves the prose for Han** (`typography.css`): line-height 1.85 against Latin's 1.65, since a Han character is a full em square with no ascenders or descenders to open the line; tracking 0.02em; and a measure of 34em — 33 characters, inside the 30–40 that Chinese long-form reads best at, where 52ch gave 27. Size is unchanged.
- `nctu.astro` names its own CJK stack for the projector laptop and uses `--font-latin-body` directly, ending in the webfont Noto, because the site stack's generic `serif` would stop the search before its Japanese faces.

**Mermaid reads the stack from the page; it never names a face.** It takes a
family list rather than a custom property, and for four families running it
was given a literal name — Cinzel, then Cardo, Alegreya, Literata — that
matched nothing, because Astro serves every webfont under a hashed family name
(`Literata-<hash>`). Every diagram fell back to Georgia the whole time, and
nothing failed. Since 13 December 2026 `Mermaid.astro` passes the computed
value of `--font-body`, whose `var()` references the browser has already
resolved, and loads those faces for the diagram's own text before Mermaid
measures its labels; measured in a fallback and drawn in the webfont, labels
overflow their boxes.

**Check the weights a face actually ships.** Marcellus was configured asking for 600, a weight it does not have, so the browser synthesised a fake bold for a day. The same mistake broke the build outright when the face changed: `ogTemplate.ts` looks the display font up _by weight_, and a missing weight throws. That generator now names its families by **role** rather than by typeface, so it cannot go stale the next time this changes.

Tracking came down with the capitals — `0.14em` is spacing drawn for capitals and is far too loose for lowercase, where it breaks words apart. Labels now sit near `0.06em` and are told apart from body copy by size, weight and a dimmer ink instead.

One exception, and it is deliberate: the OG social card still sets its label in capitals. A card in a timeline is glanced at, not read.

### Scale

Every step is fluid, solved for two anchors: a 375px phone and the hall's full
1024px. The scale reaches its designed size exactly at full width and steps
down cleanly below it, so the min and max below are what you actually see at
those two widths.

| Role           | 375px | Full | at full width | Tracking |
| -------------- | ----- | ---- | ------------- | -------- |
| Post title     | 33.5  | 48.5 | 37.2 asc      | +0.03em  |
| Lead paragraph | 18.5  | 22   | 11.2 x        | 0        |
| Prose          | 16.5  | 18.5 | 9.4 x         | 0        |
| Body (chrome)  | 15    | 18.5 | 9.4 x         | 0        |
| H1 / H2        | 25    | 31.5 | 24.1 asc      | +0.06em  |
| H3             | 18.5  | 21   | 10.6 x        | +0.01em  |
| H4             | 18.5  | 20   | 15.3 asc      | +0.05em  |
| Listing title  | 23    | 27   | 20.7 asc      | +0.03em  |
| Label / HUD    | 13    | 15   | 7.6 x         | +0.06em  |
| Date           | 13.5  | 13.5 | 6.8 x         | +0.1em   |
| Code (mono)    | 15.5  | 17   | 8.9 x         | 0        |
| Table          | 14.5  | 16   | 8.1 x         | 0        |
| Table head     | 14    | 14   | 7.3 x (mono)  | +0.06em  |
| Figcaption     | 14    | 14   | 7.1 x         | 0        |

The home page has no title since 16 Dec 2026: its opening is a 128px round
portrait, centred, then the post list. The motto it replaced took most of the
first screen and said nothing about the site. Menu, labels, dates and post
descriptions moved off `--text-4` (3.3:1) to reading inks at the same time,
because they are read, not glanced at.

The Face column is gone because there is only one now (§5).

**Two normalisers, and using the wrong one is how a family swap goes wrong.**
Running text is solved on **x-height**, because that is what the eye resolves
in a paragraph. Display roles are solved on **ascender height**, because a
title on this site is set in lowercase (§5: nothing is in capitals), so its
apparent size is carried by the tall letters rather than by the x-height.
The two disagree, and by a lot: going from Cardo to Alegreya, x-height parity
wants every size **3% smaller** and ascender parity wants every size **8%
larger**. Applying either one to everything would have thrown the page's
hierarchy out. Hence the table above moves prose _down_ and titles _up_ in the
same change, with no design intent altered.

**Sizes are a property of the face, not of the design, and px is the wrong
unit to argue about them in.** The reader's eye resolves x-height, not the
em box, and the em box is what `font-size` names. Literata's figures are in the eight-face table above; the September swap's two faces, measured off
their shipped outlines:

|                                                             | Alegreya (Sep–Dec 2026) | Cardo (to Sep) |
| ----------------------------------------------------------- | ----------------------- | -------------- |
| units per em                                                | 1000                    | 2048           |
| x-height                                                    | **0.4520em**            | 0.4395em       |
| cap height                                                  | 0.6370em                | 0.6885em       |
| ascender (`d`, `h`, `l`)                                    | **0.7420em**            | 0.8032em       |
| advance of `0` (the `ch` unit)                              | **0.5330em**            | 0.5122em       |
| average advance, letter-frequency weighted, spaces included | **0.4057em**            | 0.4218em       |
| stem of `l`                                                 | 0.0688em                | 0.0762em       |
| thin stroke of `o`                                          | **0.0536em**            | 0.0333em       |
| stroke contrast                                             | **1.49:1**              | 2.45:1         |

Note how little the x-heights differ and how much everything else does.
Alegreya is the compact design: a large x-height for its ascenders, a wider
zero, a narrower average advance. That is why the family swap moved the
measure by eight `ch` while barely moving prose in px.

**Measure the file, not the specimen.** The first pass at this measured
`.astro/fonts/font-body-400-normal-0912b4299bb67c50.ttf`, which is a
**Spectral** left behind in Astro's font cache from before the family
changed; the cache keys on role, not on family, so a stale face sits there
under the current name indefinitely. The build was shipping real Cardo
throughout, but every derived number was wrong by a little: x-height read
0.450 instead of 0.4395, the `ch` unit 0.5 instead of 0.5122, and the
measure came out eight characters short of what it actually set. Read the
`name` table of whatever file you measure, and prefer `dist/_astro/fonts/`
over `.astro/fonts/` — the first is what shipped.

It then went up a further 20%, came back off on 19 August, and went back on on
27 August 2026. **On 8 September 2026 the whole scale came down about 23%**,
this time solved rather than eyeballed. Comfortable screen reading sits at an
x-height of roughly 8.5 to 11px: iOS body is 8.8 (17px SF), a New York Times
article about 9.1 (19px Georgia), Medium 10.1 (21px Charter). 30px prose in
Cardo was 13.2, well above the generous end of that band, and it read as
presentation type rather than as a page. Prose now sits at **10.2**.

**That correction is what forced the family change the same day** — see §5.
Nothing else about the scale's intent moved.

Three things the old scale cost, all fixed here:

**The line was over its ceiling on desktop and far under the floor on a
phone.** `ch` is the zero's advance and nothing else, so it has to be
re-solved for every family: 66ch was 80 characters in Cardo, and the cap is
now **56ch**, which is 68 in Literata (it was 52ch in Alegreya, which is
narrower). On a 375px phone the gutters leave 330px, which at 23.5px was 32
characters a line, well below the 45 floor and a return sweep every few words.
Literata's wider set, at 17.5px, held **36** — measured on rendered prose
(symbolic-exection-introduction) by counting characters per visual line in a
375px iframe, which is lower than any estimate from average advance, because a
short line loses most of its slack to words that wrap whole. Three changes,
13 December 2026, each paid for where it costs least:

- **Gutter 22px → 16px** on a phone (`clamp(16px, 4.3vw, 40px)`; desktop
  unchanged from ~930px up).
- **Phone prose 17.5px → 16.5px**, an 8.4px x-height, the floor of the
  comfortable band. Desktop stays 18.5px.
- **`hyphens: auto` below 40rem**, never on code.

Measured after: **42** at 375px, 44 at 390px, 47 at 430px; 66 on desktop,
unchanged. The 375px line is still three short of 45 — the rest could only
come from type under the band, and that is the worse trade.

**`th` was illegible.** 15px of Cardo is a 6.6px x-height, under any floor.
It is the one place the label voice is not set in the body face: Google Sans
Code carries a 0.523em x-height and an even, open drawing that holds at that
size, and the mono register suits a column head.

**Labels sit at their floor and stay there.** 15px of Literata is a 7.6px
x-height, which is about as low as the label voice can go; it does not follow
body copy up or down. Hierarchy against a 31.5px heading carries it, and the
tracking and `--text-4` do the rest.

**One honest caveat on the 1px floor.** It is a CSS-pixel figure and therefore
a device-pixel-ratio-1 figure — a plain desktop monitor. At DPR 2 or 3 a
0.77px stroke still lands on two or three device pixels and degrades rather
than disappears, so the failure is worst on exactly the screens most likely to
be used for long reading. Alegreya cleared 1px on desktop at every role
(**1.21px** for prose, 1.10px for chrome) and sat at 0.99px for prose on a
375px phone, where DPR is never 1. Literata's thin stroke is 7% heavier at
the same x-height, so every one of those figures rose with the December swap.

**The measure never grows with the page.** Prose stays capped at 56ch, so a
wider window buys room around the text rather than longer lines: 42 characters
a line on a 375px phone, 68 at full width. It is **left-aligned inside the hall, not
centred**, so breadcrumb, title, date, tags and footer all hang off the same
left edge. Since 16 Dec 2026 the hall is only a little wider than the measure
(688px usable against a ~600px column), so left-aligned prose still sits in
the middle of the screen.
Centring the prose alone stepped it in by about 40px and the page read as two
competing left margins. The centring survived unnoticed only while the measure
and the hall happened to be the same width, which the 30px scale had made
accidentally true.

Body was 16.5px for most of the build, on the theory that a little text in a
large dark space is the point. Read on a real screen it was simply hard work.
It moved as a whole rather than one step at a time, because raising body alone
flattens the hierarchy.

Section headings stay _smaller than the lead_, but since 16 Dec 2026 they are
brighter than the text: titles and h1-h3 take `--heading` (about 17:1, matched
to midori.land), h4 takes `--text`. Size and clearance still carry the
hierarchy; the extra contrast makes a heading easy to find when scanning.

Display weight is 600 only; body is 400 and 600. Faux bold is forbidden.

---

## 6. Spacing

Base unit 4px, but the numbers that matter here are the large ones. Space is the primary material (§1).

| Region               | Clearance                                                          |
| -------------------- | ------------------------------------------------------------------ |
| Home gate            | `clamp(90px, 24vh, 230px)` above, `clamp(70px, 13vh, 140px)` below |
| Post gate            | `clamp(70px, 18vh, 180px)` / `clamp(56px, 11vh, 120px)`            |
| Section gate         | `clamp(56px, 14vh, 140px)` / `clamp(44px, 8vh, 90px)`              |
| Above an H2          | `clamp(72px, 11vh, 128px)`                                         |
| Between page regions | `clamp(50px, 9vh, 110px)`                                          |

Viewport-relative units are deliberate: on a tall screen the gate should grow, because the emptiness _is_ the design.

**The proximity law.** The gap below a heading is at most half the gap above it. An H2 takes 128px above and 26px below.

**Measure.** Prose holds at 52ch; the page shell at 46rem.

---

## 7. Ornament

Ornament is scarce here. Souls tells its story through environment, so most of the work is done by space and light; marks are the exception, not the texture.

### Vocabulary

| Ornament        | Form                                                   | Means                             | Legal on                                 | Illegal on                         |
| --------------- | ------------------------------------------------------ | --------------------------------- | ---------------------------------------- | ---------------------------------- |
| **Eroded rule** | 1px line fading to transparent at both ends            | A boundary crossed                | Between page regions, footer edge        | Around content, between list items |
| **Rune bullet** | 5px square rotated 45°, `--ornament`                   | An item in a set                  | Unordered lists                          | Ordered lists, navigation          |
| **Flame**       | `◆` in `--torch`, flickering on a 5.5s cycle           | The fire, and the site's identity | The HUD, once                            | Anywhere else                      |
| **Label**       | Display 11px, `0.24em` tracking, uppercase, `--text-4` | The HUD voice                     | Metadata, eyebrows, breadcrumbs, footers | Body copy, headings                |

Rules fade at both ends because nothing in Lordran is intact. It is the one decorative liberty in the system, and it encodes decay rather than taste.

### Legality

1. **Two ornament types per viewport, maximum.**
2. **The flame appears once**, in the HUD. It is the only element on the page that moves on its own.
3. **No ornament in navigation.** Nav is wayfinding, and ornament slows scanning.
4. **Nothing reads `--torch` for a mark.** Marks take `--ornament` so they go out with the world.
5. **No mark may enclose content.** Ash draws no box: a rule separates, it never surrounds (§0).

### Excluded

Drop caps, section marks on headings, corner-bracketed frames, parchment textures, torn edges, faux-metal gradients, gemstone bullets, sword and shield glyphs, blackletter, sparkles, and `text-shadow` glows. Earlier drafts of this spec carried the first three; they were cut because with the ornament budget at two, space and light do the work better than marks do. The inscription — the Souls item panel, one per post — went with them when Ash was chosen (§0).

---

## 8. Components

**HUD** (`Header.astro`) — Display 13px at `0.14em` in `--text-4`, the soul first, nav pushed right, the world control last. No mobile menu, no logo lockup.

Three marks, and the families are deliberate. The **sigil** is the site's mark: a stem, a lozenge and a foot, cut rather than drawn, in `--torch`. It is the same vocabulary as the edit rune (below) and deliberately unlike it — centred and closed where that one is asymmetric and open, so two runes on one page cannot be confused. The **world control** is a moon when hollowed and a sun when kindled — chosen over a torch precisely because a torch is also a flame, and two gold flames in one header read as two marks rather than as a mark and a control. The moon carries the HUD's own ink, so hollowed spends no gold on the control at all.

All are drawn at 14–17px, which is the size that decides them. Two earlier versions failed on geometry rather than taste: thin wisps and a 1.25px stroke fall below the pixel grid and dissolve. A third failed on **family** — a smooth symmetrical teardrop reads as water, belongs to no other mark on the page, and is the shape an icon set would have given you.

**Edit link** (`EditPost.astro`) — a **rune**: four cut strokes, asymmetric, the mark carved beside a door to say the place is tended. It replaces the words "Edit page".

The reasoning generalises. An icon costs the reader a thing to learn, and that cost is paid for by how often they use the control — which is why the world toggle gets a sun and a moon that need no explaining, and why this one can afford to be opaque. **Almost nobody but the author clicks it**, so the goal is not discoverability but getting out of the way, and an icon that explains itself is explaining to an audience that does not need it. The words survive as the accessible name and the tooltip.

**Gate** — every page type opens with one: eyebrow label, large Display title, then metadata. Home gets up to 230px of clearance above the title, posts 180px, section pages 140px.

**Listing entry** (`Card.astro`) — Display 19px in `--text-3`, rising to `--text` on hover. Never gold. Date and description below in `--text-4`, separated by a 1px border.

**Tag** — a label with a bottom border. No chip, no fill, no gold.

**Pagination** — words at the edges, the count in the middle, spent directions dimmed to 45% rather than removed.

**Code block** — `--panel` fill and a single 1px `--border-recess` rule on the left, the same mark blockquote carries. No frame, no blur, no shadow, no radius: a darker patch of the same room rather than a surface laid on top of it (§0). The rule reads `--border-recess` rather than `--border` because it lands on the panel instead of on the ground; blockquote, whose rule sits on the ground, keeps `--border`. Both tokens are the same hairline — see §12.

**Prose** — 52ch measure, 16.5px at 1.85. Headings are small, wide-tracked and dim: a marker you pass, not a banner. The first paragraph steps up to `--text` at 19px.

**Adjacent post nav** — "Further In", then titles in Display, bordered rows.

**Bonfire** (`BackToTopButton.astro`) — a coiled sword driven point-down into a mound of ash with the fire above it, because a Souls bonfire is where you rest and return and that is what the control does. The flame is the theme's one gold on the page; sword and mound read `--ornament`. It is the largest mark at 24px and still the tightest, because a pixel is four units of its box: **two tongues sharing one base, one gap of at least eight units, no body under eight units, and a guard wider than the fire it carries.** The first drawing had three tongues, three-unit gaps and tapers over half of every stroke, and delivered as a gold leaf on a stem — [`prototypes/bonfire-five.html`](./prototypes/bonfire-five.html) has the five candidates and why B won.

**404** — an eyebrow reading "Hollowed", a huge dim numeral, one line, one link home.

**Search** — Pagefind's UI repointed at Torchlight custom properties; its primary is `--text-2`, not gold.

**Diagrams** — Mermaid built from `tokens.json → diagram`, redrawn from source on a world flip so stale SVG cannot accumulate.

### Preserved behaviour

RSS, sitemap, dynamic OG images, Pagefind search, tags, archives and pagination all survive the theme swap. OG cards render in the hollowed world — a dark card stands out in a timeline of light ones.

---

## 9. Layout

Single column, centered, inside **the hall** — `--hall`, one custom property at `48rem` (768px) that `app-layout` and the atmosphere both read, so the content width and the room built around it cannot drift apart.

**The hall and the measure are different things, and this is the rule that matters:** the hall widened from 46rem to 60rem and then to 64rem in August 2026 — first because at 736px the page occupied under a third of a large monitor, then because the measure outgrew it. On 16 Dec 2026 it came back down to 48rem: at 64rem the left-aligned column left about 480px of empty screen on the left and 840px on the right of a 1920px window, and the page read as off-centre. 48rem is the narrowest hall that keeps the header's menu on one line, and close to jamesclear.com's 730px and midori.land's column. The reading measure did **not** widen with the earlier changes. `.app-prose` stays capped at 52ch and sits against the hall's left edge, so a wider window buys more room around the text and never longer sentences. Gutters `clamp(22px, 6vw, 40px)`.

**The hall is borderless.** It has no edges of its own; the only thing marking where the content ends is the falloff in `.air`. Vertical hairlines at its edges were built and removed the same day — even as two rules rather than four, they gave the column a container, and Ash does not put the reader inside a box (§0). If the page feels unmoored on a wide screen the lever is the atmosphere, not an edge.

No sidebar — it competes with the measure and there is nothing to put in one.

Listing pages stack; they do not grid. A grid of cards would demand frames on every card, which §6 rule 4 forbids.

---

## 10. Depth

Ash has one z-axis device and it is the room, not the components. **Nothing in the theme casts a shadow, and nothing is lifted off the page.** The atmosphere layers of §3 — shaft, haze at three depths, vignette, grain — are the entire depth system, applied once at page level and never to a component.

```css
/* The only surface tone in the theme: recessed, not raised. */
pre {
  background: var(--panel);
  border: 0;
  border-left: 1px solid var(--border); /* the same mark blockquote uses */
}

/* Ring: focus and active states only. The one gold that is not a hover. */
outline: 1px solid var(--torch);
outline-offset: 4px;
```

**The rules that keep this from drifting back into card design:**

1. **No `box-shadow` anywhere.** A drop shadow implies a surface above the page, and in a room lit by one distant shaft nothing is close enough to the reader to cast one.
2. **No `backdrop-filter`.** Blur exists to make a panel read as floating in air; with no panels there is nothing to float.
3. **A rule separates, it never surrounds.** Left rules and bottom rules are legal. Four sides is a frame, and a frame is direction A.
4. **`--panel` is a recess, not an elevation.** It reads as a darker patch of the same ground — code and diagrams only. Asserted: the panel stays under 1.3:1 against its own ground in both worlds, so it can never quietly become a slab.
5. **A mark on the panel is measured against the panel.** A hairline tuned against `--ground` vanishes on a surface that is itself only a point off the ground, which is exactly how the light world shipped a code block with no left rule at all. `--border-recess` exists for that one case.
6. **Depth is spacing.** Where an interface would reach for elevation to say "this is a different thing", Ash reaches for the clearance in §6 instead.

The shaft and vignette remain the one exception to "no gradients": they are the room's lighting, not a component's decoration.

---

## 11. Motion

- **One ambient animation:** the bonfire's flame on post pages, an irregular flicker. Irregular because a clean sine reads as a pulsing UI element rather than as fire. It moved here from the HUD when the site's mark became a carved sigil — **fire flickers and stone does not**, and a mark that pulses for no reason is a tic. The budget is unchanged; what spends it did.
- **No flourish.** The world flip used to be one and was removed (§3): it is a control, and controls answer instantly.
- Hover and focus: 180ms `ease-out`, colour only. Never transform, never scale.
- No scroll-triggered reveals. Content that appears only on scroll fails without JavaScript.
- Grain is static. Animated grain is nauseating.
- Everything animated sits inside `@media (prefers-reduced-motion: no-preference)`, including the flicker and the flip.

---

## 12. Accessibility

- **Contrast floors.** Body ≥ 7:1 against its ground. Secondary text and links ≥ 4.5:1. `--text-4` is ~3.0:1 and is therefore restricted to ornament and disabled states.
- **Verified pairs**, measured against each world's flat `--ground`:

  | Token                       | Hollowed | Kindled | Floor         |
  | --------------------------- | -------- | ------- | ------------- |
  | `--heading`                 | 17.02:1  | 17.51:1 | 16:1          |
  | `--text`                    | 13.00:1  | 13.33:1 | 7:1           |
  | `--text-2`                  | 10.03:1  | 10.52:1 | 4.5:1         |
  | `--text-3`                  | 7.02:1   | 7.05:1  | 4.5:1         |
  | `--text-4`                  | 2.81:1   | 3.31:1  | ornament only |
  | `--torch`                   | 7.23:1   | 5.13:1  | 4.5:1         |
  | `--arcane`                  | 4.93:1   | 7.59:1  | 4.5:1         |
  | `--blood` on `--blood-tint` | 4.60:1   | 5.60:1  | 4.5:1         |

  Re-verify any token you change, in both worlds. An earlier hollowed `--blood` sat at 2.99:1 on its own tint — a danger callout nobody could read — which is the concrete reason these floors are a test rather than a note.

### Contrast has a ceiling as well as a floor

Body text is held **near 13:1 in both worlds, not at the maximum the palette allows.** Raised on 16 Dec 2026 from 10.2:1 hollowed and 12.2:1 kindled, matched to midori.land (`#333` on white, 12.6:1), because the hollowed text read as dim. Headings got their own `--heading` step at about 17:1 (midori's are 18:1); body text stays at 13:1, because that contrast at paragraph length glares. An earlier revision ran bone `#f4efde` at 15.1:1 and near-black `#14130e` at 18.6:1; both were legible and both were wrong. Maximum-contrast text detaches from the page — it reads as glowing rather than as printed, and every hard edge in the layout starts to buzz.

The rule that follows: **`--text` targets 8–13:1, never above 14:1.** Borders are held deliberately low against the ground (around 1.3:1) for the same reason — a hairline at high contrast reads as harshly as glaring type. Nothing here relaxes a floor; the floors are unchanged and still met with margin.

- The hollowed glow raises effective background luminance under the content by roughly 0.01 and the vignette lowers it at the edges. Both shifts move ratios in the safe direction against a light foreground; measure against the flat `--ground` value and treat the result as the floor.
- **Never color alone.** Callouts carry a label word; diffs carry `+`/`-`. Semantic hue is reinforcement, never the sole signal.
- **Focus always visible:** 2px gold ring at 2px offset. Never `outline: none` without a replacement.
- The world control is a real `<button>` with a text label, not an icon.
- Decorative ornament glyphs are `aria-hidden`.

---

## 13. Anti-patterns

Listed so they can be caught in review. Several were committed during this theme's own construction.

| Anti-pattern                                        | Why it breaks                                                                                                                            |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Gold on links, tags, nav or listing titles          | Turns relief into wallpaper; §4                                                                                                          |
| A fourth hue                                        | Three hues is what keeps this a system rather than a costume                                                                             |
| Cool grey anywhere                                  | Souls is desaturated _brown_; cool grey reads as a rendering bug                                                                         |
| Flat black hollowed ground                          | Reads as an empty page rather than a lit room                                                                                            |
| Pushing `--text` to maximum contrast                | Above ~14:1 text detaches and glows instead of sitting in the page                                                                       |
| High-contrast borders                               | A hard hairline buzzes exactly as much as glaring type                                                                                   |
| Ornament reading `--torch`                          | Leaves ornament lit in a dead world, killing the central idea                                                                            |
| A dark page with no grain                           | Reads as clean vector art, not a photographed room                                                                                       |
| `position: fixed` in a hand-written rule            | Tailwind hoists it into a utility and strips it — the atmosphere ships unpositioned                                                      |
| A panel, frame, card or drop shadow                 | Ash lifts nothing; that is direction A, and the hedge is what stalled the theme                                                          |
| `black` stops in an SVG `<mask>`                    | SVG masks are luminance by default, so black hides — CSS `mask-image` is alpha                                                           |
| A scene whose stone is brighter than its mist       | The light is behind the castle; bright stone reads as clear weather, and flat                                                            |
| Category colours (movie / anime / manga)            | Four decorative hues, and colour as the only signal                                                                                      |
| Drop caps and section marks                         | Cut: with two ornaments per viewport, space and light do it better                                                                       |
| A second ambient animation                          | §11 permits exactly one, and it is the flame                                                                                             |
| A mark built from primitives                        | An exact circle and eight identical rays read as clip art beside a pen drawing                                                           |
| Taper measured as a fraction of stroke length       | A short stroke becomes all taper — rays turn into petals; taper over a distance                                                          |
| A filled flame                                      | Fire reads through the dark gaps between tongues, not through the gold                                                                   |
| Judging a 15px mark from its path data              | Rasterise it at delivered size over the real ground, or you are guessing                                                                 |
| A gap or a body under one delivered pixel           | At 24px one pixel is four units of the 96 box. A three-unit sliver closes, and the mark loses the negative space it was built on         |
| A zoom that redraws the vector                      | Enlarging the path data shows the intention. Only the delivered raster, enlarged with smoothing off, shows the mark                      |
| An animation origin left behind by a redraw         | `transform-origin` is geometry too: the flicker scales the flame about its foot, and a foot that moved lifts the fire off the sword      |
| Checking a token's contrast only against `--ground` | Two of kindled's marks land on `--panel` and on a composited scene layer; both are illegible where every test is green                   |
| Comparing the two worlds by hex value               | Kindled's `--scene-ink` was for a year the _lighter_ hex and the _weaker_ drawing. Only the ratio against each world's own ground counts |
| Two dials doing one job                             | A per-world difference put in the layer's opacity leaves opacity meaning "distance" in one world and "presence" in the other             |
| Counting gold without pseudo-elements               | The rune bullets are `::before` backgrounds, and they are most of the gold on a kindled post                                             |
| Counting gold from the cascade, or in one viewport  | The bonfire is `opacity: 0` until the reader scrolls; the header scrolls away. Walk the opacity chain, and measure at rest AND scrolled  |

---

## 14. Decided and closed

**The direction is B — Ash.** See §0 for what that removed. A, C, D and E were prototyped and declined; the prototypes stay in the repository as the record of the choice, not as options still open.

**The roguelike layer stays out.** An earlier direction framed the site as a terminal dungeon crawl: mono chrome for all metadata and navigation, plus an ASCII glyph vocabulary (`>` stairs down, `#` corridor wall, `[ ]` inventory, `@` you are here). It was considered again after the Souls direction landed and declined.

The two share a root — carrying a light through a dark place — and that shared root is already expressed here: torch as the only light source, the dark world as the true state, and ornament that dims when the light goes. What the roguelike layer adds on top is the _terminal_ framing, not the _dungeon_ one. Adding it would put two costumes on one page and would spend an ornament budget (§6) that has room for one.

If it ever returns, the smallest honest version is a single glyph: `>` before "read more" and older-post links, meaning stairs down. Nothing else from that vocabulary earns its place.

---

## 15. Not yet decided

> **Two of the three items below have since been decided.** They are kept, with
> their numbers, because the numbers are the reason — and because both were
> decided against a written rule that had looked settled from its own section.

- **Gold on kindled ornament — §3 against §2/§4. DECIDED: option 2.** Kindled
  `--ornament` reads `--text-4`, exactly as hollowed does, and
  `tests/tokens.test.ts` asserts it in both directions. §3 carries the rule and
  the reasoning.

  What made it a real question: two written rules collided. §3 gilded the
  ornament channel when kindled, while §4 says in so many words that bullets are
  a neutral. Both readings are defensible from their own section, which is why
  it survived until someone rendered a bulleted post in the light world and
  counted. Hollowed never exceeded one mark, because `--ornament` is bone there
  and the moon takes the HUD's own ink.

  Re-measured 25 August 2026 (`STATUS.md` §6b), counting only marks that are
  actually painted, at the gate and scrolled into a list. The 20 August figure
  of 7 counted the bonfire while it was still `opacity: 0`, and measured only
  the page's cheapest viewport:

  |       | Change                                                                                                         | Gate | Scrolled | Costs                                                                                                  |
  | ----- | -------------------------------------------------------------------------------------------------------------- | ---- | -------- | ------------------------------------------------------------------------------------------------------ |
  | **1** | Leave it                                                                                                       | 5    | **10**   | Invariant 2 is not an invariant                                                                        |
  | **2** | Kindled `--ornament` → `--text-4`, as hollowed                                                                 | 2    | 1        | §3's gilded ornament goes; the channel stops distinguishing the worlds and the test at line 58 changes |
  | **3** | Rune bullets leave the channel and read `--text-4` directly; ornament stays gilded for the once-per-page marks | 2    | 2        | §7 legality 4 ("marks take `--ornament`") gains an exception                                           |
  | **4** | Option 2, and the sun reads the HUD's own ink like the moon                                                    | 1    | 1        | The world control stops reading as a control — see below                                               |

  Add one to any cell where the cursor is on a prose link; that is the slot §4
  reserves for it.

  Options 2, 3 and 4 all satisfied the count, so the choice was never
  arithmetic — an earlier draft of this section said option 2 was the only one
  that did, which was an artefact of the gate-only numbers. What decided it was
  that the gilded channel bought less than §3 implied: with `.rune-list` applied
  to nothing in `src/`, the only mark still reading the channel in a kindled
  viewport under option 3 is the bonfire's ash.

  Two arguments lived only in the renders, and both held. Gilding the ash
  **costs the bonfire**: at delivered size the flame and its mound merge into
  one gold blob, and bone ash is what lets the flame read as a flame. And option
  4's neutral sun sits at the weight of the nav word beside it and **stops
  reading as a control**, which is the case §8 makes for giving it the one
  control-gold in the theme — so option 4 was not taken and the sun keeps its
  gold.

- **Kindled page scenes. DECIDED: one drawing, both worlds** —
  [`scenes.md`](./scenes.md) §5. Once the scenes were line drawings rather than
  paintings, the bright-world version stopped being a second asset to pay for:
  every scene is `currentColor` reading `--scene-ink`, and the world recolours
  it from one declaration.

  **The calibration that left is finished, 27 August 2026: the dial is the
  ink.** `--scene-opacity` is 0.62 in both worlds — it means "how far back the
  picture sits", and the picture sits equally far back in both — and the whole
  per-world difference is `--scene-ink`, kindled `#756955` against hollowed
  `#8a7c64`. Both composite to **~2.53:1** against their own ground, where
  kindled read 2.03:1 with the opacity carrying the difference and 1.50:1
  before that. Asserted in `tests/tokens.test.ts`, along with the equality of
  the two opacities, so neither can drift back.

  Two numbers, not one, and it is worth keeping both. The token ratio is a
  ceiling the drawing never reaches — no stroke in a scene is drawn at full
  ink — so the strongest line actually delivered measures **2.22:1** kindled
  against **2.18:1** hollowed. A test can only hold the first; only a
  screenshot gives you the second.

- **The code block's left rule in kindled. DECIDED: a second hairline token,
  `--border-recess`.** Kindled's rule now reads `#cbc6b8` where hollowed keeps
  `#33302a`, and both land at **~1.53:1 against their own panel** — the surface
  the mark is actually on. `tests/tokens.test.ts` asserts it in both worlds and
  fails if either drifts back.

  The other two ways out are arithmetically closed, which is why this one was
  taken without a prototype page. Darkening `--panel` until the existing border
  reads against it needs `#b6b3ae`, which is 2.09:1 off white — a grey slab, and
  §10 rule 4 says the panel is a recess. Mirroring hollowed's mechanism and
  making the kindled panel translucent black over white makes it **worse**:
  panel and border darken together, so at `rgba(0, 0, 0, 0.06)` the rule falls
  from 1.22:1 to 1.14:1. Only the rule itself can move.

  One correction to the numbers this section carried: hollowed's rule reads
  **1.53:1** on its panel, not the 1.60 quoted before. The target was set from
  the measurement rather than the other way round.

- **Illustration policy.** No rule yet for post header images; a full-bleed photo would flatten the atmosphere and needs its own treatment before one is introduced.
- **The `list` page.** Its filter buttons still use a generic pill treatment inherited from before the theme; the category colours were neutralised but the layout has not been reconsidered.
- **`about` page.** Renders through the shared gate but its prose has not been reviewed against the 52ch measure.
- **Reduced-motion grain.** Grain is static so it is safe, but it has not been tested against high-contrast or forced-colours modes.
