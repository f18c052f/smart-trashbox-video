// Classic script: load gsap, three, motion, throw and depth-room first, then call window.buildFindFallingShot(...).
(() => {
  const SVG = "http://www.w3.org/2000/svg";
  // Seconds after letting go. The hand and the can are apart by the first picture. The sixth point settles that the can
  // was thrown; a few more show the hand leaving its curve.
  const FIRST = 0.13;
  const POINTS = 9;
  const at = (i) => FIRST + i * window.THROW.FRAME;
  const LAST = at(POINTS - 1);

  // The film, in seconds
  const CLOSER = [0.7, 1.7];
  const STEP = [1.9, 0.42]; // the first picture, and the time from one to the next
  const CURVES = [2.9, 3.4]; // drawn through the first three points
  const WAIT = 0.6; // the fourth picture comes this much later
  const shownAt = (i) => STEP[0] + i * STEP[1] + (i > 2 ? WAIT : 0);
  const RING_LEAD = 0.22;
  const HAND_OUT = [6.5, 6.9];
  const CAN_IN = [4.7, 4.9]; // with the sixth point
  const WIDER = [7.1, 8.0];
  const FLY = [7.8, 10.5];
  const RESET = [11.2, 11.9];
  const ZOOM = 6.2;

  /** The two small blobs, picture by picture: the hand leaves the curve of a falling thing, the can stays on it and is followed. */
  async function buildFindFallingShot({ root, canvas, svg }) {
    const { MOTION, THROW, gsap } = window;
    const duration = Number(root.dataset.duration);
    const frame = { left: canvas.offsetLeft, top: canvas.offsetTop, width: canvas.offsetWidth, height: canvas.offsetHeight };
    const scene = window.createDepthRoom({ canvas, width: canvas.width, height: canvas.height });

    const tracks = {
      can: (t) => THROW.can(t).place,
      hand: (t) => THROW.onArm(t, THROW.ARM),
    };
  // The curve of a falling thing through the first three points: where the second one is, with the speed across the three.
    const falling = (track) => {
      const [a, b, c] = [0, 1, 2].map((i) => track(at(i)));
      const speed = a.map((q, k) => (c[k] - q) / (2 * THROW.FRAME));
      return (t) => THROW.fall(b, speed, t - at(1)).place;
    };
    const middle = [tracks.can(at(9)), tracks.hand(at(0))].map(scene.project);
    const focus = {
      x: (Math.min(...middle.map((q) => q.x)) + Math.max(...middle.map((q) => q.x))) / 2,
      y: (Math.min(...middle.map((q) => q.y)) + Math.max(...middle.map((q) => q.y))) / 2,
    };

    let view = { x: 0.5, y: 0.5, zoom: 1 };
    const screen = (place) => {
      const q = scene.project(place);
      return [frame.left + ((q.x - view.x) * view.zoom + 0.5) * frame.width, frame.top + ((q.y - view.y) * view.zoom + 0.5) * frame.height];
    };
    const make = (name, parent, attributes) => {
      const el = document.createElementNS(SVG, name);
      for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
      parent.append(el);
      return el;
    };
    svg.setAttribute("viewBox", `0 0 ${root.dataset.width} ${root.dataset.height}`);
    const clip = make("clipPath", svg, { id: "find-falling-clip" });
    make("rect", clip, { x: frame.left, y: frame.top, width: frame.width, height: frame.height });
    const layer = make("g", svg, { "clip-path": "url(#find-falling-clip)" });
    const curve = () => make("polyline", layer, { fill: "none", stroke: "var(--ink)", "stroke-width": 4, "stroke-dasharray": "14 10" });
    const lines = { hand: curve(), can: curve() };
    const curves = { hand: falling(tracks.hand), can: falling(tracks.can) };
    const flight = Math.floor((THROW.FLIGHT - FIRST) / THROW.FRAME);
    // A ring on each curve: where a falling thing must be in the next picture. It waits there before the point comes.
    const ring = () => make("circle", layer, { r: 24, fill: "none", stroke: "var(--ink)", "stroke-width": 5 });
    const rings = { hand: ring(), can: ring() };
    const dots = {
      hand: Array.from({ length: POINTS }, () => make("circle", layer, {})),
      can: Array.from({ length: flight + 1 }, () => make("circle", layer, {})),
    };

    const clock = { t: 0 };
    const draw = () => {
      const { t } = clock;
      const part = (span, ramp = 0.15) => MOTION.glide(t, span, ramp);
      const near = part(CLOSER, 0.4) - part(WIDER, 0.4);
      view = { x: 0.5 + (focus.x - 0.5) * near, y: 0.5 + (focus.y - 0.5) * near, zoom: 1 + (ZOOM - 1) * near };
      const reset = part(RESET);
      const seen = Array.from({ length: POINTS }, (_, i) => t >= shownAt(i)).filter(Boolean).length;
      const flown = LAST + (THROW.FLIGHT - LAST) * MOTION.glide(t, FLY, 0.1);
      const now = t >= RESET[1] - 0.35 ? FIRST : t >= FLY[0] ? flown : at(Math.max(seen - 1, 0));
      const handLeft = 1 - part(HAND_OUT);
      const found = part(CAN_IN);
      const swap = t >= RESET[1] - 0.35; // the blobs of the first picture come back while nothing is shown
      const back = MOTION.glide(t, [RESET[1] - 0.35, RESET[1]], 0.1);
      scene.render({
        t: now,
        soft: near,
        room: 0,
        person: 0,
        hand: { shown: swap ? back : handLeft, accent: 0 },
        can: { shown: swap ? back : 1 - MOTION.glide(t, [RESET[0], RESET[0] + 0.3], 0.1), accent: swap ? 0 : found },
        view,
      });
      const radius = 4 + 8 * near;
      for (const name of ["hand", "can"]) {
        const visible = (name === "hand" ? handLeft : 1) * (1 - reset);
        dots[name].forEach((dot, i) => {
          const [x, y] = screen(tracks[name](at(i)));
          dot.setAttribute("cx", x);
          dot.setAttribute("cy", y);
          dot.setAttribute("r", radius);
          const on = i < POINTS ? i < seen : at(i) <= flown;
          dot.setAttribute("opacity", on ? visible : 0);
          dot.setAttribute("fill", name === "can" && t >= CAN_IN[0] ? "var(--accent)" : "var(--ink)");
        });
        const drawn = part(CURVES);
        const next = Math.min(3 + Math.max(Math.floor((t + RING_LEAD - shownAt(3)) / STEP[1]), 0), POINTS - 1);
        const [ringX, ringY] = screen(curves[name](at(next)));
        rings[name].setAttribute("cx", ringX);
        rings[name].setAttribute("cy", ringY);
        rings[name].setAttribute("opacity", t >= shownAt(3) - RING_LEAD ? visible * near : 0);
        const end = at(11) + (name === "can" ? (THROW.FLIGHT - at(11)) * part(WIDER, 0.4) : 0);
        const points = Array.from({ length: 61 }, (_, i) => screen(curves[name](at(0) + ((end - at(0)) * drawn * i) / 60)).map((q) => q.toFixed(1)).join(","));
        lines[name].setAttribute("points", points.join(" "));
        lines[name].setAttribute("opacity", drawn > 0 ? visible : 0);
      }
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildFindFallingShot = buildFindFallingShot;
})();
