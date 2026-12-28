// Classic script: load gsap, three, robot-dims, cad-look, drive-base and cad-stage first, then call window.buildOmniShot(...).
(() => {
  const MOVE_START = 2; // s
  const MOVE_END = 9;
  const RAMP = 1; // speeding up and slowing down
  const BACK_WHEEL = 1; // number in WHEEL_DEG

  /** Share of the move done at time t: speed ramps up, holds, ramps down. */
  function progress(t) {
    const length = MOVE_END - MOVE_START;
    const s = Math.min(Math.max(t - MOVE_START, 0), length);
    const top = 1 / (length - RAMP);
    if (s < RAMP) return (top * s * s) / (2 * RAMP);
    if (s > length - RAMP) return 1 - (top * (length - s) ** 2) / (2 * RAMP);
    return top * (s - RAMP / 2);
  }

  /**
   * The omni shot: the robot stands, moves straight sideways without turning, and stops.
   * Robot, colours, light and timing are the same in every format. What differs:
   *
   * area        the part of the frame the robot stays in (see createCadStage)
   * backTurns   turns of the back wheel over the whole move, which sets how far the robot travels;
   *             the two front wheels always turn half as much
   *
   * Frame size and duration come from the composition root's data attributes.
   *
   * Resolves to { timeline }, the paused timeline to register on window.__timelines.
   */
  async function buildOmniShot({ root, canvas, area, backTurns = 2.25 }) {
    const { THREE, ROBOT, gsap } = window;
    const base = window.buildDriveBase();
    const travel = backTurns * Math.PI * ROBOT.WHEEL_D;
    const stage = await window.createCadStage({
      canvas,
      subject: base.robot,
      outline: base.outline,
      path: [new THREE.Vector3(-travel / 2, 0, 0), new THREE.Vector3(travel / 2, 0, 0)],
      area,
      width: Number(root.dataset.width),
      height: Number(root.dataset.height),
    });

    const clock = { t: 0 };
    const draw = () => {
      base.drive(travel * progress(clock.t));
      base.robot.position.x -= travel / 2; // every mark is on top at the start, the path is centred in the frame
      base.wheels[BACK_WHEEL].highlight(clock.t >= MOVE_START);
      stage.render();
    };
    const duration = Number(root.dataset.duration);
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildOmniShot = buildOmniShot;
})();
