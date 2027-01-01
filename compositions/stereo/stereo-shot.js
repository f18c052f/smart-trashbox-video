// Classic script: load gsap and motion first and link explainer.css, then call window.buildStereoShot(...). Drawn as 2D SVG.
(() => {
  const SVG = "http://www.w3.org/2000/svg";
  // The real camera, for the numbers: pixels = FOCAL * GAP / distance.
  const FOCAL = 425.6; // pixels
  const GAP = 0.05; // m between the two eyes
  const [FAR, NEAR] = [2.4, 1.2]; // m
  const COMING = [1.6, 5.2];
  const GOING = [7.4, 11];

  // The drawing, in pixels. Distances run at one scale; the gap between the eyes and the can are drawn much larger.
  const PLAN = { x: 545, y: 905, metre: 290, gap: 190, can: 26 };
  const PICTURE = { x: 905, width: 740, height: 400, top: [100, 580] };

  /** Seen from above, a can comes nearer to two eyes; beside it their two pictures, where its shift between them grows. */
  async function buildStereoShot({ root, svg }) {
    const { MOTION, gsap } = window;
    const duration = Number(root.dataset.duration);
    svg.setAttribute("viewBox", `0 0 ${root.dataset.width} ${root.dataset.height}`);
    const make = (name, attributes, text) => {
      const el = document.createElementNS(SVG, name);
      for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
      if (text) el.textContent = text;
      svg.append(el);
      return el;
    };
    const set = (el, attributes) => Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
    const label = (x, y, text, anchor = "start", fill = "ink") =>
      make("text", { x, y, fill: `var(--${fill})`, "text-anchor": anchor, "font-size": 40, "font-family": "IBM Plex Sans JP", "font-weight": 500 }, text);
    const line = (colour, width, dash) => make("line", { stroke: `var(--${colour})`, "stroke-width": width, ...(dash ? { "stroke-dasharray": dash } : {}) });

    const eyes = [PLAN.x - PLAN.gap / 2, PLAN.x + PLAN.gap / 2];
    const rays = eyes.map(() => line("part", 4));
    for (const [i, x] of eyes.entries()) {
      make("rect", { x: x - 34, y: PLAN.y, width: 68, height: 46, rx: 6, fill: "var(--part)" });
      make("rect", { x: x - 14, y: PLAN.y - 14, width: 28, height: 16, fill: "var(--part)" });
      label(x, PLAN.y + 96, ["左", "右"][i], "middle");
    }
    const can = make("circle", { r: PLAN.can, cx: PLAN.x, fill: "var(--ink)" });
    const distance = label(PLAN.x + 60, 0, "");

    const middle = PICTURE.x + PICTURE.width / 2;
    for (const [i, top] of PICTURE.top.entries()) {
      make("rect", { x: PICTURE.x, y: top, width: PICTURE.width, height: PICTURE.height, fill: "var(--paper)", stroke: "var(--part)", "stroke-width": 3 });
      label(PICTURE.x + 24, top + 58, ["左の画像", "右の画像"][i]);
    }
    const drop = line("part", 3, "12 10");
    const ghost = make("rect", { fill: "none", stroke: "var(--part)", "stroke-width": 3, "stroke-dasharray": "12 10", rx: 8 });
    const cans = PICTURE.top.map(() => make("rect", { fill: "var(--ink)", rx: 8 }));
    const shift = line("accent", 12);
    const ends = [line("accent", 12), line("accent", 12)];
    const pixels = label(0, 0, "", "middle", "accent");

    const clock = { t: 0 };
    const draw = () => {
      const { t } = clock;
      const z = FAR + (NEAR - FAR) * (MOTION.glide(t, COMING, 1) - MOTION.glide(t, GOING, 1));
      const y = PLAN.y - 14 - z * PLAN.metre;
      set(can, { cy: y });
      rays.forEach((ray, i) => set(ray, { x1: eyes[i], y1: PLAN.y - 14, x2: PLAN.x, y2: y }));
      set(distance, { y: y + 14 });
      distance.textContent = `${z.toFixed(1)}m`;

      const scale = PICTURE.width / 2 / (z * PLAN.metre); // the pictures are as wide as the eyes see: 90 degrees
      const [w, h] = [2 * PLAN.can * scale, 2 * PLAN.can * scale * 1.85];
      const at = [middle + (PLAN.gap / 2) * scale, middle - (PLAN.gap / 2) * scale];
      const row = PICTURE.top.map((top) => top + PICTURE.height * 0.56);
      cans.forEach((one, i) => set(one, { x: at[i] - w / 2, y: row[i] - h / 2, width: w, height: h }));
      set(ghost, { x: at[0] - w / 2, y: row[1] - h / 2, width: w, height: h });
      set(drop, { x1: at[0], x2: at[0], y1: row[0] + h / 2, y2: row[1] - h / 2 });
      const under = row[1] + h / 2 + 30;
      set(shift, { x1: at[1], x2: at[0], y1: under, y2: under });
      ends.forEach((end, i) => set(end, { x1: at[i], x2: at[i], y1: under - 16, y2: under + 16 }));
      set(pixels, { x: middle, y: under + 62 });
      pixels.textContent = `ずれ 約${Math.round((FOCAL * GAP) / z)}画素`;
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    await document.fonts.load('500 40px "IBM Plex Sans JP"', "左右の画像ずれ約画素0123456789.m");
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildStereoShot = buildStereoShot;
})();
