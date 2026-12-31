// Classic script: load gsap, three, robot-dims, motion, cad-look, drive-base and cad-stage first, then call window.buildOmniAnyShot(...).
(() => {
  const CAMERA = { azimuth: 180, elevation: 89.9 }; // from straight above, the robot's front at the top
  const SIDE = 200; // mm
  // Forward, sideways, and aslant back to the start. The slanted leg is longer and gets more time, so the speed is the same.
  const LEGS = [
    { time: [0.8, 3.4], by: { x: 0, y: -SIDE } },
    { time: [4.0, 6.6], by: { x: -SIDE, y: 0 } },
    { time: [7.2, 10.67], by: { x: SIDE, y: SIDE } },
  ];
  const TOP = SIDE / (2.6 - 0.5); // mm/s, the steady speed (0.5 s is the ramp in motion.js)
  const LONGEST = 100; // mm, the arrow of a wheel whose rim runs at the robot's own speed

  /** Seen from above: the robot goes forward, sideways and aslant without turning. Arrows show how fast each wheel turns. */
  async function buildOmniAnyShot({ root, canvas, area }) {
    const { THREE, ROBOT, MOTION, CAD_LOOK: look, gsap } = window;
    const duration = Number(root.dataset.duration);
    const base = window.buildDriveBase();
    const place = MOTION.legs(LEGS);
    const show = base.follow(place, duration);

    const cad = new THREE.Group();
    cad.rotation.x = -Math.PI / 2;
    base.robot.add(cad);
    const wheels = Object.values(ROBOT.WHEEL_DEG).map((deg) => {
      const a = (deg * Math.PI) / 180;
      const one = look.arrow("accent", 9);
      const r = ROBOT.R + ROBOT.WHEEL_W / 2 + 16;
      one.group.position.set(Math.cos(a) * r, Math.sin(a) * r, ROBOT.MOUNT_Z + 20);
      one.group.rotation.z = a + Math.PI / 2; // the way the rim runs
      cad.add(one.group);
      return { a, one };
    });
    const heading = look.arrow("ink", 9);
    heading.group.position.z = ROBOT.MOUNT_Z + 20;
    cad.add(heading.group);

    // Room for the arrows around the wheels.
    const outline = [...base.outline];
    for (const x of [-1, 1]) for (const z of [-1, 1]) outline.push(new THREE.Vector3(x * 175, 0, z * 165));
    const stage = await window.createCadStage({
      canvas, subject: base.robot, outline, fit: outline,
      path: [0, 3.7, 6.9].map(place).map(({ x, y }) => new THREE.Vector3(x, 0, -y)),
      area, ...CAMERA, extras: [look.floorLines(100)],
      width: Number(root.dataset.width), height: Number(root.dataset.height),
    });

    const clock = { t: 0 };
    const draw = () => {
      const { t } = clock;
      show(t);
      const h = 1 / 240;
      const [p, q] = [place(t - h), place(t + h)];
      const v = { x: (q.x - p.x) / (2 * h * TOP), y: (q.y - p.y) / (2 * h * TOP) };
      for (const { a, one } of wheels) one.set(LONGEST * (-Math.sin(a) * v.x + Math.cos(a) * v.y)); // as wheelMmps() in robot.ino
      heading.group.rotation.z = Math.atan2(v.y, v.x);
      heading.set(LONGEST * Math.hypot(v.x, v.y));
      stage.render();
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildOmniAnyShot = buildOmniAnyShot;
})();
