// Classic script: load gsap, three, robot-dims, motion, cad-look, drive-base and cad-stage first, then call window.buildOmniWheelShot(...).
(() => {
  const AXLE = -45; // degrees from above: the axle points to the front right, so rolling and sliding run at the same slant
  const ELEVATION = 24; // low, so that the roller on the floor is in sight
  const ROLL = [[0.6, 2.9], [6.2, 8.5]]; // there and back
  const SLIDE = [[3.5, 5.7], [9.1, 11.3]];
  const TURN = 4 / 5; // of a full turn: the wheel stops with a single roller straight down
  const ROLLER_TURNS = 2; // whole turns, so that the last frame matches the first

  /** One wheel goes round a square: rolls, slides along its axle on one roller, and does both again backwards. */
  async function buildOmniWheelShot({ root, canvas, area }) {
    const { THREE, ROBOT, MOTION, CAD_LOOK: look, gsap } = window;
    const duration = Number(root.dataset.duration);
    const { robot, wheel, outline, follow } = window.buildOmniWheel(AXLE);

    const a = (AXLE * Math.PI) / 180;
    const along = (mm) => ({ x: Math.cos(a) * mm, y: Math.sin(a) * mm });
    const across = (mm) => ({ x: -Math.sin(a) * mm, y: Math.cos(a) * mm });
    const roll = TURN * Math.PI * ROBOT.WHEEL_D;
    const slide = ROLLER_TURNS * 2 * Math.PI * wheel.rollerRadius(0);
    const place = MOTION.legs([
      { time: ROLL[0], by: across(roll) },
      { time: SLIDE[0], by: along(slide) },
      { time: ROLL[1], by: across(-roll) },
      { time: SLIDE[1], by: along(-slide) },
    ]);
    const show = follow(place, duration);
    // On the floor between the wheel and the camera, where the wheel never hides it: the way it is going.
    const heading = look.arrow("ink", 5);
    const flat = new THREE.Group();
    flat.rotation.x = -Math.PI / 2;
    flat.add(heading.group);
    robot.add(flat);
    const NEARER = 50;
    const LONGEST = 44;
    const corners = [0, 3.2, 6, 8.8].map((t) => place(t)).map(({ x, y }) => new THREE.Vector3(x, 0, -y));
    const stage = await window.createCadStage({
      canvas, subject: robot, outline, path: corners, area, elevation: ELEVATION, extras: [look.floorLines(50)],
      width: Number(root.dataset.width), height: Number(root.dataset.height),
    });

    const clock = { t: 0 };
    const draw = () => {
      show(clock.t);
      const sliding = SLIDE.some(([from, to]) => clock.t >= from - 0.4 && clock.t <= to + 0.2);
      for (const roller of wheel.rollers) {
        const picked = sliding && wheel.contact(roller, wheel.spin.rotation.x) !== null;
        roller.highlight(picked);
        roller.marks.visible = picked;
      }
      const [p, q] = [place(clock.t - 0.01), place(clock.t + 0.01)];
      const v = new THREE.Vector2(q.x - p.x, q.y - p.y).multiplyScalar(1 / 0.02);
      const direction = v.angle();
      const length = LONGEST * Math.min(1, v.length() / 30);
      heading.group.position.set((-Math.cos(direction) * length) / 2, -NEARER - (Math.sin(direction) * length) / 2, 1);
      heading.group.rotation.z = direction;
      heading.set(length);
      stage.render();
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildOmniWheelShot = buildOmniWheelShot;
})();
