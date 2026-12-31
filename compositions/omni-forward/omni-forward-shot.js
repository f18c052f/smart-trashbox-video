// Classic script: load gsap, three, robot-dims, motion, cad-look, drive-base and cad-stage first, then call window.buildOmniForwardShot(...).
(() => {
  const REAR = 1; // number in WHEEL_DEG
  const FRONT = [0, 2];
  // From behind, unlike the other films: from the front the motor hides the roller under the rear wheel.
  const CAMERA = { azimuth: 150, elevation: 30 };
  const FORWARD = [0.6, 6.8];
  const BACK = [8.2, 11.4];
  const CLOSER = [2.6, 3.6];
  const WIDER = [7.1, 8.1];
  const ZOOM = 3;
  const DISTANCE = 300; // mm

  /** The robot drives forward on its two front wheels; the picture closes in on the rear wheel, which only slides on a roller. */
  async function buildOmniForwardShot({ root, canvas, area }) {
    const { THREE, ROBOT, MOTION, CAD_LOOK: look, gsap } = window;
    const duration = Number(root.dataset.duration);
    const base = window.buildDriveBase();
    const heading = look.arrow("ink", 9);
    heading.group.position.y = ROBOT.MOUNT_Z + 20;
    heading.group.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); // towards the robot's front
    base.robot.add(heading.group);
    const place = MOTION.legs([
      { time: FORWARD, by: { x: 0, y: -DISTANCE } },
      { time: BACK, by: { x: 0, y: DISTANCE } },
    ]);
    const show = base.follow(place, duration);
    const stage = await window.createCadStage({
      canvas, subject: base.robot, outline: base.outline,
      path: [new THREE.Vector3(), new THREE.Vector3(0, 0, DISTANCE)],
      area, ...CAMERA, extras: [look.floorLines(50)],
      width: Number(root.dataset.width), height: Number(root.dataset.height),
    });

    const clock = { t: 0 };
    const draw = () => {
      const { t } = clock;
      show(t);
      const near = MOTION.glide(t, CLOSER) - MOTION.glide(t, WIDER);
      const moving = (t >= FORWARD[0] && t < CLOSER[0] + 0.5) || (t >= BACK[0] && t < BACK[1]);
      for (const i of FRONT) base.wheels[i].highlight(moving);
      const rear = base.wheels[REAR];
      for (const roller of rear.rollers) {
        const picked = near > 0.3 && rear.contact(roller, rear.spin.rotation.x) !== null;
        roller.highlight(picked);
        roller.marks.visible = picked;
      }
      const v = (place(t - 0.01).y - place(t + 0.01).y) / 0.02; // mm/s, forward
      heading.set(100 * Math.sign(v) * Math.min(1, Math.abs(v) / 50));
      stage.closeUp(new THREE.Vector3(0, ROBOT.WHEEL_D / 2, -ROBOT.R).add(base.robot.position), 1 + (ZOOM - 1) * near, near);
      stage.render();
    };
    const tl = gsap.timeline({ paused: true });
    tl.fromTo(clock, { t: 0 }, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    draw();
    // Wrapped, because a GSAP timeline is thenable: returned bare, `await` would wait for it to finish playing.
    return { timeline: tl };
  }

  window.buildOmniForwardShot = buildOmniForwardShot;
})();
