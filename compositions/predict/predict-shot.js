// Classic script: load gsap, motion and throw-data first and link explainer.css, then call window.buildPredictShot(...). Drawn as 2D SVG.
(() => {
  const SVG = "http://www.w3.org/2000/svg";
  const RIM_H = 0.37;
  // How far the predicted place was off, as measured (medians): [seconds left until the rim, metres].
  // The first is for the moment a throw is found; after 0.3 s before the rim nothing was measured, so it stays.
  const OFF = [[0.77, 0.17], [0.6, 0.08], [0.5, 0.07], [0.4, 0.05], [0.3, 0.05]];
  const SETTLE = 0.05; // s of flight the band takes to reach the next width

  const FLY = [0.6, 9.4]; // the film's seconds for the flight: about ten times slower
  const RESET = [11.0, 11.5];

  /** Seen from the side: with every picture the predicted path is drawn anew, and the place where it will land narrows down. */
  async function buildPredictShot({ root, svg, area }) {
    const { MOTION, PREDICT_DATA: data, gsap } = window;
    const duration = Number(root.dataset.duration);
    const [width, height] = [Number(root.dataset.width), Number(root.dataset.height)];
    const box = { left: -0.12, right: data.landing + 0.32, top: 1.62, bottom: 0 };
    const scale = Math.min(((area.right - area.left) * width) / (box.right - box.left), ((area.bottom - area.top) * height) / box.top);
    const px = (x) => ((area.left + area.right) * width) / 2 + (x - (box.left + box.right) / 2) * scale;
    const py = (y) => area.bottom * height - y * scale;

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const make = (name, attributes) => {
      const el = document.createElementNS(SVG, name);
      for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
      svg.append(el);
      return el;
    };
    const join = (points) => points.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" ");
    make("line", { x1: 0, x2: width, y1: py(0), y2: py(0), stroke: "var(--part)", "stroke-width": 3 });
    make("line", { x1: px(box.left), x2: px(box.right), y1: py(RIM_H), y2: py(RIM_H), stroke: "var(--part)", "stroke-width": 3, "stroke-dasharray": "12 10" });
    const words = (x, y, fill, text = "") => {
      const el = make("text", { x, y, fill: `var(--${fill})`, "font-size": 40, "font-family": "IBM Plex Sans JP", "font-weight": 500 });
      el.textContent = text;
      return el;
    };
    words(px(box.left), py(RIM_H) + 56, "ink", "ゴミ箱の口の高さ");

    const moving = make("g", {});
    const inside = (name, attributes) => {
      const el = make(name, attributes);
      moving.append(el);
      return el;
    };
    const old = data.fits.map((fit) => inside("polyline", { points: join(fit.curve), fill: "none", stroke: "#d2d2d2", "stroke-width": 3 }));
    const path = inside("polyline", { fill: "none", stroke: "var(--ink)", "stroke-width": 4, "stroke-dasharray": "14 10" });
    const dots = data.points.map(([, x, y]) => inside("circle", { cx: px(x), cy: py(y), r: 6, fill: "var(--ink)" }));
    const band = inside("line", { y1: py(RIM_H), y2: py(RIM_H), stroke: "var(--accent)", "stroke-width": 16 });
    const can = inside("rect", { width: 0.066 * scale, height: 0.122 * scale, rx: 5, fill: "var(--ink)" });
    const off = words(0, py(RIM_H) + 62, "accent");
    moving.append(off);

    const place = (t) => {
      const i = Math.min(Math.max(t / 0.01, 0), data.path.length - 1.001);
      const [a, b] = [data.path[Math.floor(i)], data.path[Math.floor(i) + 1]];
      return a.map((q, k) => q + (b[k] - q) * (i % 1));
    };
    const halfWidth = (left) => {
      let value = OFF[0][1];
      for (const [when, metres] of OFF.slice(1)) value += (metres - value) * Math.min(Math.max((when - left) / SETTLE, 0), 1);
      return value;
    };

    const clock = { t: 0 };
    const draw = () => {
      const { t } = clock;
      const starting = t >= RESET[1];
      const flown = starting ? 0 : data.cross * MOTION.glide(t, FLY, 0.05);
      const [x, y] = place(flown);
      can.setAttribute("x", px(x) - (0.066 * scale) / 2);
      can.setAttribute("y", py(y) - (0.122 * scale) / 2);
      const count = data.fits.filter((fit) => fit.t <= flown).length;
      dots.forEach((dot, i) => dot.setAttribute("opacity", data.points[i][0] <= flown ? 1 : 0));
      old.forEach((line, i) => line.setAttribute("opacity", i < count - 1 ? 1 : 0));
      const fit = data.fits[count - 1];
      for (const el of [path, band, off]) el.setAttribute("opacity", fit ? 1 : 0);
      if (fit) {
        const half = halfWidth(data.cross - flown);
        const [landing] = fit.curve.at(-1);
        path.setAttribute("points", join(fit.curve));
        band.setAttribute("x1", px(landing - half));
        band.setAttribute("x2", px(landing + half));
        off.setAttribute("x", px(landing + half) + 12);
        const measured = OFF.filter(([when], i) => i === 0 || data.cross - flown <= when).at(-1)[1];
        off.textContent = `約${Math.round(measured * 100)}cm`;
      }
      moving.setAttribute("opacity", 1 - MOTION.glide(t, RESET, 0.1) + (starting ? MOTION.glide(t, [RESET[1], RESET[1] + 0.35], 0.05) : 0));
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    await document.fonts.load('500 40px "IBM Plex Sans JP"', "ゴミ箱の口の高さ約0123456789cm");
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildPredictShot = buildPredictShot;
})();
