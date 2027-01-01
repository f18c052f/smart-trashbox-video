// Classic script: load gsap, three, motion, throw and depth-room first and link explainer.css, then call window.buildFindBlobsShot(...).
(() => {
  const SVG = "http://www.w3.org/2000/svg";
  // The three pictures, in frame pixels; 848 : 480 each
  const SIZE = { width: 680, height: 385 };
  const BEFORE = { x: 250, y: 96, ...SIZE };
  const NOW = { x: 990, y: 96, ...SIZE };
  const LEFT = { x: 250, y: 632, ...SIZE };

  const FROM = -0.42; // s after letting go
  const LOOKED_AT = 0.14; // the hand and the can are apart
  const ON_WALL = { x: 0.72, y: 0.24 }; // a place to compare, as shares of the picture; the other is the thrower's chest

  // The film, in seconds
  const PERSON_IN = [0.5, 0.8];
  const THROW = [0.8, 2.4]; // the throw, slowed down, up to the moment that is looked at
  const COMPARE = [[2.9, 4.8], [5.0, 6.9]]; // one place after the other
  const ANSWER = 0.8; // s after a comparison starts
  const FILL = [7.1, 7.5]; // every pixel at once
  const DROP_LARGE = [8.5, 9.0]; // the large blob goes
  const PICK = [9.1, 9.4]; // what is left turns to the accent colour
  const RESET = [11.1, 11.8];

  /**
   * The picture of the empty room beside the one of now: the same place is compared in both, and only what has come nearer is
   * kept below. Then the large blob goes, and the small ones stay.
   */
  async function buildFindBlobsShot({ root, canvas, svg }) {
    const { MOTION, gsap } = window;
    const duration = Number(root.dataset.duration);
    const [width, height] = [Number(root.dataset.width), Number(root.dataset.height)];
    const scene = window.createDepthRoom({ canvas, width, height });

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const make = (name, attributes) => {
      const el = document.createElementNS(SVG, name);
      for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
      svg.append(el);
      return el;
    };
    const words = (x, y, text, anchor = "start") => {
      const el = make("text", { x, y, fill: "var(--ink)", "text-anchor": anchor, "font-size": 40, "font-family": "IBM Plex Sans JP", "font-weight": 500 });
      el.textContent = text;
      return el;
    };
    for (const p of [BEFORE, NOW, LEFT]) make("rect", { ...p, fill: "none", stroke: "var(--part)", "stroke-width": 3 });
    words(BEFORE.x, BEFORE.y - 24, "先に撮った部屋");
    words(NOW.x, NOW.y - 24, "いまの画像");
    const title = words(LEFT.x, LEFT.y - 24, "");

    scene.render({ t: LOOKED_AT, into: NOW });
    const [r, f, z] = window.THROW.SHOULDER;
    const onChest = scene.project([r, f + 0.14, z - 0.22]);
    const compared = [ON_WALL, onChest].map((place) => {
      const { before, now } = scene.measure(place);
      const kept = before - now >= 0.25;
      const colour = kept ? "var(--accent)" : "var(--ink)";
      const spot = (p) => ({ x: p.x + place.x * p.width, y: p.y + place.y * p.height });
      const rings = [BEFORE, NOW, LEFT].map((p) => {
        const { x, y } = spot(p);
        return make("circle", { cx: x, cy: y, r: 17, fill: "none", stroke: colour, "stroke-width": 6 });
      });
      const distances = [[BEFORE, before], [NOW, now]].map(([p, metres]) => {
        const { x, y } = spot(p);
        const what = kept && p === NOW ? "人" : "壁";
        // Beside the thrower's chest, and above the place on the wall, where the picture has room
        const el = kept ? words(x + 32, y + 14, `${what}まで ${metres.toFixed(1)}m`) : words(x, y - 34, `${what}まで ${metres.toFixed(1)}m`, "middle");
        el.style.cssText = "paint-order: stroke; stroke: var(--paper); stroke-width: 10px; stroke-linejoin: round";
        return el;
      });
      const lines = kept
        ? [`壁 ${before.toFixed(1)}m → 人 ${now.toFixed(1)}m`, `${(before.toFixed(1) - now.toFixed(1)).toFixed(1)}m 近くなった`, "25cm以上なので、残す"]
        : [`壁 ${before.toFixed(1)}m → 壁 ${now.toFixed(1)}m`, "変わらない", "25cm未満なので、消す"];
      const answer = lines.map((text, i) => {
        const el = words(LEFT.x + LEFT.width + 60, LEFT.y + 140 + i * 66, text);
        el.setAttribute("fill", colour);
        return el;
      });
      const at = spot(LEFT);
      const pixel = kept ? make("rect", { x: at.x - 6, y: at.y - 6, width: 12, height: 12, fill: "var(--ink)" }) : null;
      return { early: [rings[0], rings[1], ...distances], late: [rings[2], ...answer, ...(pixel ? [pixel] : [])] };
    });

    const clock = { t: 0 };
    const draw = () => {
      const { t } = clock;
      const part = (span, ramp = 0.15) => MOTION.glide(t, span, ramp);
      const reset = part(RESET);
      scene.render({ t: 0, thrower: false, into: BEFORE });
      const filled = part(FILL) * (1 - reset);
      const blob = { shown: filled, accent: part(PICK) };
      const time = FROM + (LOOKED_AT - FROM) * MOTION.glide(t, THROW, 0.01);
      scene.render({ t: time, thrower: t >= PERSON_IN[0], without: t >= RESET[0] ? reset : 1 - part(PERSON_IN), into: NOW });
      scene.render({ t: LOOKED_AT, room: 0, person: filled * (1 - part(DROP_LARGE)), hand: blob, can: blob, into: LEFT });
      compared.forEach(({ early, late }, i) => {
        const [from, to] = COMPARE[i];
        const gone = MOTION.glide(t, [to - 0.15, to], 0.05);
        for (const el of early) el.setAttribute("opacity", MOTION.glide(t, [from, from + 0.2], 0.05) - gone);
        for (const el of late) el.setAttribute("opacity", MOTION.glide(t, [from + ANSWER, from + ANSWER + 0.2], 0.05) - gone);
      });
      title.textContent = t >= DROP_LARGE[0] && t < RESET[1] ? "その中の、小さな塊" : "25cm以上 近くなった所";
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    await document.fonts.load('500 40px "IBM Plex Sans JP"', "先に撮った部屋いまの画像以上近くなった所その中の、小さな塊壁人まで変わらない未満ので残す消す→0123456789.cm");
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildFindBlobsShot = buildFindBlobsShot;
})();
