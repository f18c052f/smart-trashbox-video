// Classic script: load gsap, three, robot-dims, cad-look, drive-base, chassis and cad-stage first, then call window.buildExplodeShot(...).
(() => {
  // Lower than in the other films: from 42 degrees the lifted layers would cover each other.
  const ELEVATION = 20;

  // One layer moves at a time: up from the top layer, down again in the reverse order. Seconds; `up` in millimetres.
  const MOVES = [
    { layer: "bin", up: 335, apart: [1.5, 2.7], together: [9.9, 11.1] },
    { layer: "binPlate", up: 225, apart: [2.7, 3.6], together: [9.0, 9.9] },
    { layer: "electronics", up: 140, apart: [3.6, 4.4], together: [8.2, 9.0] },
    { layer: "centrePlate", up: 70, apart: [4.4, 5.0], together: [7.6, 8.2] },
  ];

  // The lifted bin runs out of the top of the frame, so that the printed parts are larger. This much of it must stay in, in millimetres.
  const BIN_IN_FRAME = 95;

  const smooth = (t, [from, to]) => {
    const s = Math.min(Math.max((t - from) / (to - from), 0), 1);
    return s * s * (3 - 2 * s);
  };
  const height = (move, t) => move.up * (smooth(t, move.apart) - smooth(t, move.together));

  /**
   * The robot stands, comes apart into its layers, holds, and goes back together.
   *
   * area   the part of the frame the robot stays in (see createCadStage)
   *
   * Frame size and duration come from the composition root's data attributes.
   *
   * Resolves to { timeline }, the paused timeline to register on window.__timelines.
   */
  async function buildExplodeShot({ root, canvas, area }) {
    const { THREE, gsap } = window;
    const { robot, layers, spans } = await window.buildChassis();
    const corners = ([low, high, half], lift) =>
      [low, high].flatMap((y) =>
        [-1, 1].flatMap((x) => [-1, 1].map((z) => new THREE.Vector3(x * half, y + lift, z * half))),
      );
    const outline = corners(spans.base, 0);
    for (const { layer, up } of MOVES) {
      const [low, high, half] = spans[layer];
      outline.push(...corners([low, layer === "bin" ? low + BIN_IN_FRAME : high, half], up));
    }
    outline.push(...corners(spans.bin, 0));

    const stage = await window.createCadStage({
      canvas,
      subject: robot,
      outline,
      fit: outline,
      elevation: ELEVATION,
      area,
      width: Number(root.dataset.width),
      height: Number(root.dataset.height),
    });

    const clock = { t: 0 };
    const draw = () => {
      for (const move of MOVES) layers[move.layer].position.y = height(move, clock.t);
      stage.render();
    };
    const duration = Number(root.dataset.duration);
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildExplodeShot = buildExplodeShot;
})();
