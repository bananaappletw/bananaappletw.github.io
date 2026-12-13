/**
 * Diagrams as slides, shared by /arc, /terraform and /ansible.
 *
 * Without this script a deck's diagram shows every mark at once and its
 * cards sit below it as a list. With it, each `[data-deck]` fits one screen:
 * step n draws the marks of steps 1 to n, lights step n's marks and the
 * boxes they join, and writes card n into the caption inside the diagram's
 * frame. Hovering or focusing a box with a `data-about` note shows it;
 * clicking pins it until it is clicked again or Escape is pressed.
 *
 * The markup a deck needs:
 *
 *   [data-deck]                 the root; gets the class `deck`
 *     .stage                    the frame, positioned for the note
 *       svg[data-deck-svg]
 *         [data-hop="n"]        a mark drawn at step n (an arrow, a wire);
 *                               data-from / data-to name the boxes it lights,
 *                               data-head the marker id it swaps to `-on`
 *         [data-node="id"]      a box; data-step="n" hides it before step n
 *                               and lights it at step n
 *         [data-lit="5 6"]      on a mark or box: further steps that light it
 *         [data-about]          a box with a note; aria-label is its title
 *       [data-deck-caption]     hidden until the script runs
 *         [data-deck-text]
 *         [data-deck-nav]       buttons data-go="prev" / "next", [data-deck-at]
 *       [data-deck-tip]
 *     [data-deck-cards]         hidden once the deck runs
 *       [data-deck-card] ...    one per step, in order; anything inside
 *                               marked data-deck-omit stays out of the caption
 */
export const initDecks = () => {
  for (const root of document.querySelectorAll<HTMLElement>("[data-deck]")) {
    const stage = root.querySelector<HTMLElement>(".stage");
    const svg = root.querySelector<SVGSVGElement>("[data-deck-svg]");
    const caption = root.querySelector<HTMLElement>("[data-deck-caption]");
    const text = root.querySelector<HTMLElement>("[data-deck-text]");
    const nav = root.querySelector<HTMLElement>("[data-deck-nav]");
    const at = root.querySelector<HTMLElement>("[data-deck-at]");
    const tip = root.querySelector<HTMLElement>("[data-deck-tip]");
    const cards = [...root.querySelectorAll<HTMLElement>("[data-deck-card]")];
    const total = cards.length;
    if (!stage || !svg || !caption || !text || !nav || !tip || !total) {
      continue;
    }
    const marks = [...svg.querySelectorAll<SVGElement>("[data-hop]")];
    const nodes = [...svg.querySelectorAll<SVGElement>("[data-node]")];
    let current = 1;
    const litAt = (el: SVGElement) =>
      (el.dataset.lit ?? "").split(" ").includes(String(current));

    /* the diagram takes whatever height the caption leaves on screen */
    const fit = () => {
      stage.style.setProperty("--cap-h", `${caption.offsetHeight}px`);
    };

    const show = (n: number) => {
      current = Math.min(Math.max(n, 1), total);
      const lit = new Set<string>();
      for (const mark of marks) {
        const step = Number(mark.dataset.hop);
        const on = step === current || litAt(mark);
        mark.classList.toggle("on", on);
        mark.classList.toggle("later", step > current);
        const head = mark.dataset.head;
        if (head) {
          mark
            .querySelector("[marker-end]")
            ?.setAttribute("marker-end", `url(#${head}${on ? "-on" : ""})`);
        }
        if (on) {
          if (mark.dataset.from) lit.add(mark.dataset.from);
          if (mark.dataset.to) lit.add(mark.dataset.to);
        }
      }
      for (const node of nodes) {
        const step = Number(node.dataset.step ?? 0);
        node.classList.toggle(
          "on",
          lit.has(node.dataset.node ?? "") || step === current || litAt(node),
        );
        node.classList.toggle("later", step > current);
      }
      text.innerHTML = cards[current - 1].innerHTML;
      for (const omit of text.querySelectorAll("[data-deck-omit]")) {
        omit.remove();
      }
      if (at) at.textContent = `${current} / ${total}`;
      nav
        .querySelector('[data-go="prev"]')
        ?.toggleAttribute("disabled", current === 1);
      nav
        .querySelector('[data-go="next"]')
        ?.toggleAttribute("disabled", current === total);
      fit();
    };

    root.classList.add("deck");
    caption.hidden = false;
    show(1);
    new ResizeObserver(fit).observe(caption);

    nav.addEventListener("click", event => {
      const go = (event.target as HTMLElement).closest("button")?.dataset.go;
      if (go === "next") show(current + 1);
      if (go === "prev") show(current - 1);
    });

    /* ── what each box is ── */
    let pinned: SVGElement | null = null;
    const place = (node: SVGElement) => {
      tip.innerHTML =
        `<b>${node.getAttribute("aria-label") ?? ""}</b>` +
        (node.dataset.about ?? "");
      tip.hidden = false;
      const box = node.getBoundingClientRect();
      const frame = stage.getBoundingClientRect();
      const width = Math.min(340, frame.width - 16);
      tip.style.width = `${width}px`;
      const left = Math.min(
        Math.max(box.left - frame.left, 8),
        frame.width - width - 8,
      );
      /* a stage that scrolls sideways on a phone moves its note with it */
      tip.style.left = `${left + stage.scrollLeft}px`;
      const below = box.bottom - frame.top + 8;
      const above = box.top - frame.top - 8 - tip.offsetHeight;
      tip.style.top = `${
        below + tip.offsetHeight > frame.height && above > 0 ? above : below
      }px`;
    };
    const hide = () => {
      if (!pinned) tip.hidden = true;
    };
    const unpin = () => {
      pinned?.classList.remove("pinned");
      pinned = null;
      tip.hidden = true;
    };
    for (const node of svg.querySelectorAll<SVGElement>("[data-about]")) {
      node.addEventListener("mouseenter", () => {
        if (!pinned) place(node);
      });
      node.addEventListener("mouseleave", hide);
      node.addEventListener("focus", () => {
        if (!pinned) place(node);
      });
      node.addEventListener("blur", hide);
      const toggle = () => {
        if (pinned === node) return unpin();
        pinned?.classList.remove("pinned");
        pinned = node;
        node.classList.add("pinned");
        place(node);
      };
      node.addEventListener("click", event => {
        event.stopPropagation();
        toggle();
      });
      node.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          toggle();
        }
      });
    }

    /* a drawn mark jumps to its step; anywhere else closes a note */
    svg.addEventListener("click", event => {
      const mark = (event.target as Element).closest<SVGElement>("[data-hop]");
      if (mark) show(Number(mark.dataset.hop));
      unpin();
    });

    /* arrow keys turn the slides of whichever deck is on screen. The
       listener captures, so a page's own arrow keys (the /ansible run)
       do not also fire while a deck has them */
    let inView = false;
    new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
      },
      { threshold: 0.5 },
    ).observe(svg);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") return unpin();
      if (!inView || event.altKey || event.metaKey || event.ctrlKey) return;
      const tag = (event.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === "ArrowRight") show(current + 1);
      else if (event.key === "ArrowLeft") show(current - 1);
      else return;
      event.preventDefault();
      event.stopPropagation();
    };
    document.addEventListener("keydown", onKey, { capture: true });
    document.addEventListener(
      "astro:before-swap",
      () => document.removeEventListener("keydown", onKey, { capture: true }),
      { once: true },
    );
  }
};
