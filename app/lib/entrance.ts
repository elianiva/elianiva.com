/**
 * The home page's opening. The frame draws itself, construction guides run across
 * the screen, every cell is outlined and then unfolds from the hero outward, and what is inside each
 * cell plays its own entrance: the name scrambles into place, the barcode rises, the counts run up,
 * the receipt prints, the project icons are stamped on. A cell whose island still waits on Kiku or
 * GitHub (`data-pending`) stays under scaffolding until its data is in, so the loading reads as part
 * of the build.
 *
 * `index.html` sets `data-fx="intro"` on `<html>` before the first paint, which hides the page
 * (`panda/global.ts`). This sets it to `run` once every element is held by its animation, and to
 * `done` at the end. Any click, key or scroll finishes it at once.
 */

const EASE = "cubic-bezier(0.23, 1, 0.32, 1)";
const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";
const PINK_400 = "#f472b6";
const PINK_500 = "#ec4899";
const INK = "rgb(80 7 36 / 0.6)";
const MONO = '"IBM Plex Mono", monospace';
/** The longest a cell waits for its data before it opens anyway. */
const WAIT_CAP = 3500;
const REVEAL = 620;

/** Which service each island waits on, and what its scaffolding says meanwhile. */
const SOURCES: Record<string, string> = {
  StatusTile: "GitHub",
  LastPushTag: "GitHub",
  ListeningCell: "Kiku",
};
const SCAFFOLD: Record<string, string> = {
  StatusTile: "Pulling GitHub",
  ListeningCell: "Tuning in ♪",
};
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#*+/";

/** The cells of a box: `display: contents` wrappers (islands, the md row) drop out. */
const cellsOf = (root: Element): HTMLElement[] =>
  [...root.children].flatMap((child) => {
    if (!(child instanceof HTMLElement)) return [];
    if (child.hasAttribute("data-cells") || getComputedStyle(child).display === "contents") {
      return cellsOf(child);
    }
    return [child];
  });

export const runEntrance = () => {
  const html = document.documentElement;
  if (html.dataset.fx !== "intro") return;

  const anims: Animation[] = [];
  const finishers: Array<() => void> = [];
  const timers = new Set<number>();
  let over = false;

  const play = (el: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation = el.animate(frames, { fill: "backwards", easing: EASE, ...options });
    anims.push(animation);
    return animation;
  };
  const later = (ms: number, run: () => void) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!over) run();
    }, ms);
    timers.add(id);
  };
  /** Calls `step` every frame with the time since the call until it returns false. */
  const loop = (step: (t: number) => boolean) => {
    const start = performance.now();
    const tick = (now: number) => {
      if (!over && step(now - start)) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // The layer the guides, outlines and scaffolding are drawn on, over the page.
  const origin = document.body.getBoundingClientRect();
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  Object.assign(layer.style, {
    position: "absolute",
    left: "0",
    top: "0",
    width: "100%",
    height: `${html.scrollHeight}px`,
    zIndex: "40",
    pointerEvents: "none",
    overflow: "hidden",
  });
  document.body.appendChild(layer);
  const draw = (
    style: Partial<CSSStyleDeclaration>,
    text?: string,
    parent: HTMLElement = layer,
  ) => {
    const node = document.createElement("div");
    Object.assign(node.style, { position: "absolute" }, style);
    if (text) node.textContent = text;
    parent.appendChild(node);
    return node;
  };
  const at = (r: DOMRect) => ({
    left: `${r.left - origin.left}px`,
    top: `${r.top - origin.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
  });

  // The frame, drawn clockwise from the top left, then its paper tabs drop in.
  const frame = (name: string) => document.querySelectorAll(`[data-frame="${name}"]`);
  const edges: Array<[string, string, string]> = [
    ["top", "scaleX(0)", "left"],
    ["right", "scaleY(0)", "top"],
    ["bottom", "scaleX(0)", "right"],
    ["left", "scaleY(0)", "bottom"],
  ];
  edges.forEach(([name, from, pivot], i) => {
    for (const edge of frame(name)) {
      play(
        edge,
        [
          { transform: from, transformOrigin: pivot },
          { transform: "none", transformOrigin: pivot },
        ],
        { delay: i * 140, duration: 320, easing: "cubic-bezier(0.77, 0, 0.175, 1)" },
      );
    }
  });
  frame("tab").forEach((tab, i) =>
    play(tab, [{ transform: "translateY(-120%)" }, { transform: "none" }], {
      delay: 620 + i * 90,
      duration: 520,
      easing: SPRING,
    }),
  );

  // The cells on the first screen, timed by how far each sits from the hero.
  const cells = [...document.querySelectorAll(".cells-enter")]
    .flatMap(cellsOf)
    .map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0);
  const heroEl = document.getElementById("hero-heading")?.closest("section");
  const hero = (cells.find((c) => c.el === heroEl) ?? cells[0])?.r;
  if (!hero) {
    layer.remove();
    html.dataset.fx = "done";
    return;
  }
  const hx = hero.left + hero.width / 2;
  const hy = hero.top + hero.height / 2;
  const reach = Math.max(
    1,
    ...cells.map(({ r }) => Math.hypot(r.left + r.width / 2 - hx, r.top + r.height / 2 - hy)),
  );

  // Construction guides along every cell edge, run across the whole screen and gone again.
  const unique = (values: number[]) =>
    values
      .map(Math.round)
      .sort((a, b) => a - b)
      .filter((v, i, all) => i === 0 || v - all[i - 1]! > 2);
  const xs = unique(cells.flatMap(({ r }) => [r.left, r.right]));
  const ys = unique(cells.flatMap(({ r }) => [r.top, r.bottom]).filter((y) => y < innerHeight));
  const top = -origin.top;
  const guide = (node: HTMLElement, axis: "X" | "Y", i: number) =>
    play(
      node,
      [
        { transform: `scale${axis}(0)`, opacity: 1 },
        { transform: `scale${axis}(1)`, opacity: 0.8, offset: 0.3 },
        { transform: `scale${axis}(1)`, opacity: 0.8, offset: 0.65 },
        { transform: `scale${axis}(1)`, opacity: 0 },
      ],
      { delay: i * 35, duration: 1500, fill: "both" },
    );
  const dashes = (dir: string) =>
    `repeating-linear-gradient(${dir}, ${PINK_400} 0 4px, transparent 4px 9px)`;
  const tag = { fontFamily: MONO, fontSize: "9px", letterSpacing: "0.1em", color: PINK_500 };
  xs.forEach((x, i) => {
    const left = `${x - origin.left}px`;
    guide(
      draw({
        left,
        top: `${top}px`,
        width: "1px",
        height: `${innerHeight}px`,
        background: dashes("to bottom"),
        transformOrigin: i % 2 ? "bottom" : "top",
      }),
      "Y",
      i,
    );
    guide(draw({ ...tag, left, top: `${top + 12}px`, paddingLeft: "4px" }, `x${x}`), "Y", i);
  });
  ys.forEach((y, i) => {
    if (y < 40) return;
    const at = `${y - origin.top}px`;
    guide(
      draw({
        left: "0",
        top: at,
        width: "100%",
        height: "1px",
        background: dashes("to right"),
        transformOrigin: i % 2 ? "right" : "left",
      }),
      "X",
      i,
    );
    guide(draw({ ...tag, left: "6px", top: at, transformOrigin: "left" }, `y${y}`), "X", i);
  });

  /** What plays inside a cell once it is open, `delay` ms from now. */
  const contents = (root: Element, delay: number) => {
    for (const el of root.querySelectorAll<HTMLElement>("[data-fx]")) {
      const kids = [...el.children];
      switch (el.dataset.fx) {
        case "type": {
          const n = Math.max(1, el.textContent?.length ?? 1);
          play(el, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
            delay,
            duration: n * 26,
            easing: `steps(${n})`,
          });
          break;
        }
        case "rise":
          play(
            el,
            [
              { transform: "translateY(0.45em) skewY(3deg)", opacity: 0 },
              { transform: "none", opacity: 1 },
            ],
            { delay: delay + 120, duration: 760 },
          );
          // The word's own hop and squiggle ran while it was hidden: a fresh copy runs them again.
          later(delay + 520, () => {
            const letters = document.querySelector("[data-delight] > [aria-hidden]");
            letters?.replaceWith(letters.cloneNode(true));
          });
          break;
        case "lines":
          kids.forEach((kid, i) =>
            play(
              kid,
              [
                { transform: "translateY(12px)", opacity: 0 },
                { transform: "none", opacity: 1 },
              ],
              {
                delay: delay + 300 + i * 130,
                duration: 600,
              },
            ),
          );
          break;
        case "deal":
          kids.forEach((kid, i) =>
            play(
              kid,
              [
                { transform: `translateY(-110%) rotate(${i % 2 ? 5 : -5}deg)`, opacity: 0 },
                { transform: "none", opacity: 1 },
              ],
              { delay: delay + 420 + i * 90, duration: 560, easing: SPRING },
            ),
          );
          break;
        case "bars":
          kids.forEach((kid, i) =>
            play(
              kid,
              [
                { transform: "scaleY(0)", transformOrigin: "bottom" },
                { transform: "scaleY(1)", transformOrigin: "bottom" },
              ],
              { delay: delay + 80 + i * 14, duration: 520, easing: SPRING },
            ),
          );
          break;
        case "slide":
          kids.forEach((kid, i) =>
            play(
              kid,
              [
                { transform: "translateX(32px)", opacity: 0 },
                { transform: "none", opacity: 1 },
              ],
              {
                delay: delay + 100 + i * 100,
                duration: 600,
              },
            ),
          );
          break;
        case "stamp": {
          // Slammed on: it drops from above the page, and the cell takes the knock.
          const impact = delay + 150 + 300;
          play(
            el,
            [
              {
                transform: "scale(2.6) rotate(16deg)",
                opacity: 0,
                easing: "cubic-bezier(0.55, 0, 1, 0.45)",
              },
              { transform: "scale(0.92)", opacity: 1, offset: 0.6 },
              { transform: "none", opacity: 1 },
            ],
            { delay: delay + 150, duration: 500 },
          );
          const cell = el.closest("section");
          if (cell) {
            play(
              cell,
              [
                { transform: "none" },
                { transform: "translateY(3px) rotate(0.35deg)", offset: 0.3 },
                { transform: "none" },
              ],
              { delay: impact, duration: 280, fill: "none" },
            );
          }
          break;
        }
        case "branch":
          play(el, [{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], {
            delay: delay + 60,
            duration: 700,
          });
          kids.forEach((kid, i) =>
            play(
              kid,
              [
                { transform: "translateX(-14px)", opacity: 0 },
                { transform: "none", opacity: 1 },
              ],
              {
                delay: delay + 160 + i * 120,
                duration: 500,
              },
            ),
          );
          break;
        case "print":
          // Fed out of a till: in jerks, top first.
          play(
            el,
            [
              { clipPath: "inset(0 0 100% 0)", transform: "translateY(-8px)" },
              { clipPath: "inset(0 0 0 0)", transform: "none" },
            ],
            { delay: delay + 80, duration: 1000, easing: "steps(14, end)" },
          );
          break;
        case "sky":
          el.querySelectorAll(".star").forEach((star, i) =>
            play(
              star,
              [
                { transform: "scale(0)" },
                { transform: "scale(1.8)", offset: 0.6 },
                { transform: "none" },
              ],
              { delay: delay + 100 + i * 30, duration: 460 },
            ),
          );
          // The constellation flashes once, as on hover.
          el.querySelectorAll("line").forEach((line, i) =>
            play(
              line,
              [
                { strokeDashoffset: "1" },
                { strokeDashoffset: "0", offset: 0.35 },
                { strokeDashoffset: "0", offset: 0.7 },
                { strokeDashoffset: "1" },
              ],
              { delay: delay + 250 + i * 18, duration: 1500, fill: "none" },
            ),
          );
          break;
        case "board":
          kids.forEach((kid, i) =>
            play(kid, [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], {
              delay: delay + i * 150,
              duration: 520,
              easing: "steps(20)",
            }),
          );
          break;
        case "tickets":
          kids.forEach((kid, i) =>
            play(
              kid,
              [
                { transform: `translateY(120%) rotate(${i % 2 ? -8 : 8}deg)` },
                { transform: "none" },
              ],
              { delay: delay + i * 70, duration: 620, easing: SPRING },
            ),
          );
          break;
      }
    }
    root.querySelectorAll("[data-bar]").forEach((bar, i) =>
      play(bar, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], {
        delay: delay + 150 + i * 80,
        duration: 650,
      }),
    );
    root.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => countUp(el, delay + 120));
    root.querySelectorAll<HTMLElement>("[data-scramble]").forEach((el) => scramble(el, delay));
  };

  const countUp = (el: HTMLElement, delay: number) => {
    const text = el.textContent ?? "";
    const target = Number(text.replace(/\D/g, ""));
    if (!target) return;
    finishers.push(() => (el.textContent = text));
    el.textContent = "0";
    later(delay, () =>
      loop((t) => {
        const p = Math.min(1, t / 1000);
        el.textContent = Math.round(target * (1 - (1 - p) ** 4)).toLocaleString("en-US");
        return p < 1;
      }),
    );
  };

  /** Each letter cycles through random glyphs until its turn comes, left to right. */
  const scramble = (el: HTMLElement, delay: number) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes: Array<[Text, string]> = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      nodes.push([node as Text, node.nodeValue ?? ""]);
    }
    const total = nodes.reduce((sum, [, text]) => sum + text.length, 0);
    finishers.push(() => nodes.forEach(([node, text]) => (node.nodeValue = text)));
    loop((t) => {
      let k = 0;
      for (const [node, text] of nodes) {
        node.nodeValue = text
          .split("")
          .map((char) => {
            const due = delay + 120 + (k++ / total) * 650;
            return char === " " || t >= due
              ? char
              : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          })
          .join("");
      }
      return t < delay + 800;
    });
  };

  // Islands on the first screen still waiting on their data. One further down only loads once it
  // is scrolled to, so the opening does not wait on it.
  const waits = [...document.querySelectorAll<HTMLElement>("[data-island]")].filter(
    (w) =>
      SOURCES[w.dataset.island ?? ""] && cells.some(({ el }) => el.contains(w) || w.contains(el)),
  );
  const pending = (w: HTMLElement) => w.querySelector("[data-pending]") !== null;
  type Scaffold = { wrapper: HTMLElement; node: HTMLElement; opensAt: number; done: boolean };
  const scaffolds: Scaffold[] = [];

  const openings: number[] = [];
  cells.forEach(({ el, r }) => {
    const cx = r.left + r.width / 2 - hx;
    const cy = r.top + r.height / 2 - hy;
    const d = Math.hypot(cx, cy) / reach;
    const delay = 360 + d * 700;
    openings.push(delay);

    // Outline first, with a registration mark at its corner, as if marked out on the bench.
    const outline = draw({ ...at(r), border: `1px dashed ${PINK_400}`, boxSizing: "border-box" });
    play(
      outline,
      [
        { clipPath: "inset(0 100% 100% 0)", opacity: 1 },
        { clipPath: "inset(0 0 0 0)", opacity: 1, offset: 0.4 },
        { clipPath: "inset(0 0 0 0)", opacity: 1, offset: 0.75 },
        { clipPath: "inset(0 0 0 0)", opacity: 0 },
      ],
      { delay: delay - 260, duration: 1000, fill: "both" },
    );
    const mark = draw(
      {
        ...tag,
        fontSize: "15px",
        lineHeight: "1",
        left: `${r.left - origin.left - 5}px`,
        top: `${r.top - origin.top - 8}px`,
      },
      "+",
    );
    play(
      mark,
      [
        { transform: "scale(0) rotate(-90deg)", opacity: 1 },
        { transform: "none", opacity: 1, offset: 0.3 },
        { transform: "none", opacity: 1, offset: 0.75 },
        { transform: "none", opacity: 0 },
      ],
      { delay: delay - 300, duration: 1100, fill: "both" },
    );

    // The cell unfolds from the side that faces the hero; the hero opens from its middle.
    const clip =
      el === heroEl
        ? "inset(50% 50% 50% 50%)"
        : Math.abs(cx) > Math.abs(cy)
          ? cx > 0
            ? "inset(0 100% 0 0)"
            : "inset(0 0 0 100%)"
          : cy > 0
            ? "inset(0 0 100% 0)"
            : "inset(100% 0 0 0)";
    const shift =
      el === heroEl
        ? "scale(0.985)"
        : `translate(${Math.sign(cx) * 14}px, ${Math.sign(cy) * 10}px)`;
    const open: Keyframe[] = [
      { clipPath: clip, transform: shift },
      { clipPath: "inset(0 0 0 0)", transform: "none" },
    ];
    play(el, open, { delay, duration: REVEAL });

    const wrapper = waits.find((w) => SCAFFOLD[w.dataset.island ?? ""] && w.contains(el));
    if (wrapper && pending(wrapper)) {
      const node = draw({
        ...at(r),
        display: "grid",
        placeItems: "center",
        boxSizing: "border-box",
        border: `1px dashed ${PINK_400}`,
        background: `repeating-linear-gradient(135deg, rgb(244 114 182 / 0.16) 0 1px, transparent 1px 10px), #fff8f4`,
        ...tag,
        fontSize: "10px",
        letterSpacing: "0.25em",
        textTransform: "uppercase",
        color: PINK_500,
      });
      draw({ position: "static" }, SCAFFOLD[wrapper.dataset.island ?? ""], node);
      const scan = draw(
        { left: "0", right: "0", top: "0", height: "2px", background: PINK_400, opacity: "0.5" },
        undefined,
        node,
      );
      scan.animate([{ top: "0%" }, { top: "100%" }], { duration: 1100, iterations: Infinity });
      play(node, open, { delay, duration: REVEAL });
      scaffolds.push({ wrapper, node, opensAt: delay + REVEAL, done: false });
    } else {
      contents(el, delay + 220);
    }
  });

  const peel = (s: Scaffold) => {
    s.done = true;
    play(s.node, [{ clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 100%)" }], {
      duration: 560,
      fill: "forwards",
      easing: "cubic-bezier(0.77, 0, 0.175, 1)",
    });
    // The island may have replaced its nodes since: read the cell again.
    const cell = cellsOf(s.wrapper)[0];
    if (cell) contents(cell, 180);
  };

  // A readout in the corner: the cells built so far and each source's state, and a timecode.
  const hudStyle = {
    position: "fixed",
    zIndex: "60",
    fontFamily: MONO,
    fontSize: "10px",
    lineHeight: "1.8",
    letterSpacing: "0.2em",
    textTransform: "uppercase",
    whiteSpace: "pre",
    color: INK,
    pointerEvents: "none",
    padding: "6px 10px",
    background: "rgb(255 248 244 / 0.92)",
    border: `1px dashed ${PINK_400}`,
  };
  const hud = draw({ ...hudStyle, left: "24px", bottom: "24px" }, undefined, document.body);
  const clock = draw({ ...hudStyle, right: "24px", top: "24px" }, undefined, document.body);
  hud.setAttribute("aria-hidden", "true");
  // On a phone the readout would sit over the hero's links.
  if (innerWidth < 768) hud.style.display = "none";
  clock.setAttribute("aria-hidden", "true");
  const sources = [...new Set(waits.map((w) => SOURCES[w.dataset.island ?? ""]!))];
  const lastOpen = Math.max(...openings);
  const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

  const end = lastOpen + REVEAL + 900;
  loop((t) => {
    for (const s of scaffolds) {
      if (!s.done && t >= s.opensAt && (!pending(s.wrapper) || t > WAIT_CAP)) peel(s);
    }
    const shown = openings.filter((delay) => t >= delay + REVEAL / 2).length;
    hud.textContent = [
      "elianiva.com // build",
      `cells ${pad(shown)}/${pad(cells.length)}`,
      ...sources.map((name) => {
        const late = waits.some((w) => SOURCES[w.dataset.island ?? ""] === name && pending(w));
        return `${name.padEnd(8, "·")} ${late ? (t > WAIT_CAP ? "late" : "wait") : "ok"}`;
      }),
    ].join("\n");
    clock.textContent = `tc 00:00:${pad(t / 1000)}:${pad(((t % 1000) / 1000) * 60)}`;
    if (t >= end && scaffolds.every((s) => s.done)) {
      later(560, finish);
      for (const node of [layer, hud, clock]) {
        node.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" });
      }
      return false;
    }
    return true;
  });

  const skip = () => finish();
  const events = ["pointerdown", "keydown", "wheel", "touchmove", "resize"] as const;
  for (const name of events) addEventListener(name, skip, { passive: true });

  function finish() {
    if (over) return;
    over = true;
    for (const name of events) removeEventListener(name, skip);
    timers.forEach((id) => clearTimeout(id));
    for (const animation of anims) animation.finish();
    for (const run of finishers) run();
    for (const node of [layer, hud, clock]) node.remove();
    html.dataset.fx = "done";
  }

  // Every element is held at its first frame now: show the page.
  html.dataset.fx = "run";
};
