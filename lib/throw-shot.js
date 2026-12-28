// Classic script: load gsap first and link explainer.css, then call window.buildThrowShot(...). Drawn as 2D SVG.
(() => {
  // The throw, in metres and seconds: the values trial 04 measured (medians of 11 throws), and the same model with air
  // drag as smart-trashbox-trial/trials/05-simulation/sim.mjs (2026-12-22). Keep the two in step.
  const G = 9.81;
  const DRAG = 0.42; // 1/m; acceleration = gravity - DRAG * |v| * v
  const RELEASE_H = 0.92;
  const APEX_H = 1.55;
  const RIM_H = 0.37;
  const DISTANCE = 1.13; // from the hand to the bin's centre
  const DELAY = 0.24; // from letting go until the robot starts to move; its last 0.05 s is not measured yet

  const STEP = 0.002;

  /** Flies a throw (RK4) down to the floor: its places every STEP, its highest point, and when and where it passes the rim. */
  function fly(vx, vy) {
    const acc = (u, w) => {
      const drag = DRAG * Math.hypot(u, w);
      return [-drag * u, -G - drag * w];
    };
    const places = [{ x: 0, y: RELEASE_H }];
    let [x, y, u, w] = [0, RELEASE_H, vx, vy];
    let apex = y;
    let rim = null;
    while (y > 0) {
      const [a1, b1] = acc(u, w);
      const [a2, b2] = acc(u + (a1 * STEP) / 2, w + (b1 * STEP) / 2);
      const [a3, b3] = acc(u + (a2 * STEP) / 2, w + (b2 * STEP) / 2);
      const [a4, b4] = acc(u + a3 * STEP, w + b3 * STEP);
      const nextX = x + STEP * u + ((STEP * STEP) / 6) * (a1 + a2 + a3);
      const nextY = y + STEP * w + ((STEP * STEP) / 6) * (b1 + b2 + b3);
      u += (STEP / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
      w += (STEP / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
      if (y > RIM_H && nextY <= RIM_H) {
        const part = (y - RIM_H) / (y - nextY);
        rim = { t: (places.length - 1 + part) * STEP, x: x + part * (nextX - x) };
      }
      [x, y] = [nextX, nextY];
      places.push({ x, y });
      apex = Math.max(apex, y);
    }
    return { places, apex, rim };
  }

  /** The value between low and high at which the rising function f reaches goal. */
  function solve(f, goal, low, high) {
    for (let i = 0; i < 32; i++) {
      const middle = (low + high) / 2;
      if (f(middle) < goal) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  }

  // The one throw that peaks at APEX_H and passes the rim at DISTANCE.
  const riseFor = (vx) => solve((vy) => fly(vx, vy).apex, APEX_H, 0, 15);
  const speedX = solve((vx) => fly(vx, riseFor(vx)).rim.x, DISTANCE, 0, 15);
  const flight = fly(speedX, riseFor(speedX));
  const FLIGHT = flight.rim.t; // until the can's centre is level with the rim

  const CAN = { d: 0.066, h: 0.122, neck: 0.054, slope: 0.01 };
  const BIN = { mouth: 0.215, base: 0.18 }; // measured; drawn standing on the floor, without the robot under it

  // The film, in seconds
  const THROW_START = 0.6; // the throw at its real speed
  const REPLAY_START = 2; // the same throw, slowly, with its path
  const REPLAY_END = 9;

  /** Where the can's centre is, t seconds after it left the hand. */
  function at(t) {
    const step = Math.min(t / STEP, flight.places.length - 1);
    const [a, b] = [flight.places[Math.floor(step)], flight.places[Math.ceil(step)]];
    const part = step % 1;
    return { x: a.x + (b.x - a.x) * part, y: a.y + (b.y - a.y) * part };
  }

  /** The same, but the can stays inside the bin and comes to rest on its base. */
  function land(t) {
    const p = at(t);
    if (t <= FLIGHT) return p;
    const y = Math.max(p.y, CAN.h / 2);
    const half = (BIN.base + ((BIN.mouth - BIN.base) * Math.max(y - CAN.h / 2, 0)) / RIM_H) / 2; // at the can's lower edge
    return { x: Math.min(p.x, DISTANCE + half - CAN.d / 2), y };
  }

  /**
   * The throw shot: a can seen from the side flies into a bin at its real speed; then the same throw runs slowly and
   * leaves its path behind, grey until the robot starts to move and in the accent colour after that.
   *
   * area     the part of the frame the drawing stays in, as shares from the top left; one scale for both axes
   * labels   [{ element, x, y }]: x is the text's left edge and y its middle, in metres from the floor below the hand.
   *          When they show is set by their own data-start: the grey part is complete at 3.92 s, the accent part at 9 s.
   *
   * Frame size and duration come from the composition root's data attributes.
   * Resolves to { timeline }, the paused timeline to register on window.__timelines.
   */
  async function buildThrowShot({ root, svg, area, labels }) {
    const width = Number(root.dataset.width);
    const height = Number(root.dataset.height);
    const duration = Number(root.dataset.duration);

    const box = { left: -CAN.d / 2, right: DISTANCE + BIN.mouth / 2, top: APEX_H + CAN.h / 2, bottom: 0 };
    const scale = Math.min(
      ((area.right - area.left) * width) / (box.right - box.left),
      ((area.bottom - area.top) * height) / (box.top - box.bottom),
    ); // pixels per metre
    const originX = ((area.left + area.right) * width) / 2 - ((box.left + box.right) / 2) * scale;
    const px = (x) => originX + x * scale;
    const py = (y) => area.bottom * height - y * scale;

    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const line = (points, color, thickness) => {
      const el = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
      const show = (list) => el.setAttribute("points", list.map((p) => `${px(p.x).toFixed(2)},${py(p.y).toFixed(2)}`).join(" "));
      el.style.cssText = `fill: none; stroke: var(--${color}); stroke-width: ${thickness}px; stroke-linejoin: round`;
      show(points);
      svg.append(el);
      return show;
    };
    const THIN = 3;
    const PATH = 10;
    line([{ x: -originX / scale, y: 0 }, { x: (width - originX) / scale, y: 0 }], "part", THIN);
    line(
      [
        { x: DISTANCE - BIN.mouth / 2, y: RIM_H },
        { x: DISTANCE - BIN.base / 2, y: 0 },
        { x: DISTANCE + BIN.base / 2, y: 0 },
        { x: DISTANCE + BIN.mouth / 2, y: RIM_H },
      ],
      "part",
      THIN,
    );
    const showWait = line([], "part", PATH);
    const showMove = line([], "accent", PATH);

    const can = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    const [r, h, neck, shoulder] = [CAN.d / 2, CAN.h / 2, CAN.neck / 2, CAN.h / 2 - CAN.slope].map((v) => v * scale);
    const side = [[neck, -h], [r, -shoulder], [r, shoulder], [neck, h]];
    can.setAttribute("points", [...side, ...side.map(([x, y]) => [-x, y]).reverse()].map((p) => p.join(",")).join(" "));
    can.style.fill = "var(--ink)";
    svg.append(can);

    for (const { element, x, y } of labels) {
      element.style.left = `${px(x)}px`;
      element.style.top = `${py(y)}px`;
    }

    const path = (from, to) => {
      const steps = 120;
      return to > from ? Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps)) : [];
    };
    const clock = { t: 0 };
    const draw = () => {
      const replay = clock.t >= REPLAY_START;
      const flown = replay
        ? Math.min((clock.t - REPLAY_START) / (REPLAY_END - REPLAY_START), 1) * FLIGHT
        : Math.max(clock.t - THROW_START, 0);
      const p = replay ? at(flown) : land(flown);
      can.setAttribute("transform", `translate(${px(p.x).toFixed(2)} ${py(p.y).toFixed(2)})`);
      showWait(replay ? path(0, Math.min(flown, DELAY)) : []);
      showMove(replay ? path(DELAY, flown) : []);
    };
    const tl = window.gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    await document.fonts.ready;
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildThrowShot = buildThrowShot;
})();
