// Classic script: load three.bundle.min.js, robot-dims.js and cad-look.js first, then call window.buildDriveBase(...).
(() => {
  const { THREE, ROBOT: D, CAD_LOOK: look } = window;
  const DEG = Math.PI / 180;
  const R_WHEEL = D.WHEEL_D / 2;

  // The centre plate as an outline only (top and bottom edge), so it hides nothing.
  function plateOutline() {
    const h = D.PLATE_SIZE / 2;
    const r = D.PLATE_CORNER_R;
    const shape = new THREE.Shape();
    shape.moveTo(-h + r, -h);
    shape.lineTo(h - r, -h).absarc(h - r, -h + r, r, -Math.PI / 2, 0);
    shape.lineTo(h, h - r).absarc(h - r, h - r, r, 0, Math.PI / 2);
    shape.lineTo(-h + r, h).absarc(-h + r, h - r, r, Math.PI / 2, Math.PI);
    shape.lineTo(-h, -h + r).absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5);
    const outline = new THREE.Group();
    for (const z of [D.MOUNT_Z, D.MOUNT_Z + D.PLATE_T]) {
      const line = look.outline(shape.getPoints(12).map((p) => new THREE.Vector3(p.x, p.y, 0)));
      line.position.z = z;
      outline.add(line);
    }
    return outline;
  }

  // One wheel about its own x axis (the axle). Roller count and shape are simplified; outer size is from params.py.
  function wheel() {
    const spin = new THREE.Group();
    const body = new THREE.Group();
    const marks = new THREE.Group();
    spin.add(body, marks);
    const disc = (radius, width) => new THREE.CylinderGeometry(radius, radius, width, 64).rotateZ(Math.PI / 2);
    const row = D.WHEEL_W / 4; // each of the two roller rows is half the wheel's width
    body.add(new THREE.Mesh(disc(R_WHEEL - row, D.WHEEL_OUT - D.WHEEL_IN)));

    const count = 5;
    const half = 12;
    const axisR = R_WHEEL - row;
    const profile = [new THREE.Vector2(0, -half)];
    for (let i = 0; i <= 16; i++) {
      const s = -half + (2 * half * i) / 16;
      profile.push(new THREE.Vector2(Math.sqrt(R_WHEEL ** 2 - s ** 2) - axisR, s)); // together the rollers form the circle
    }
    profile.push(new THREE.Vector2(0, half));
    const roller = new THREE.LatheGeometry(profile, 24);
    for (const side of [-1, 1])
      for (let k = 0; k < count; k++) {
        const holder = new THREE.Group();
        const mesh = new THREE.Mesh(roller);
        mesh.position.set(side * row, 0, axisR);
        holder.rotation.x = ((k + (side > 0 ? 0.5 : 0)) / count) * Math.PI * 2;
        holder.add(mesh);
        body.add(holder);
      }

    // The mark: one line at one angle, running over the tread and down both faces.
    const line = 5;
    const face = D.WHEEL_W / 2 + 0.3;
    const top = R_WHEEL + 0.5;
    const bottom = R_WHEEL - D.GROUND_HUB; // hub radius
    const box = (x, z, w, h) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, line, h));
      mesh.position.set(x, 0, z);
      marks.add(mesh);
    };
    const deep = 3.5; // sunk into the wheel, so the line never floats over the gaps between rollers
    box(0, top - 4, face * 2, 8);
    for (const side of [-1, 1]) box(side * (face - deep / 2), (top + bottom) / 2, deep, top - bottom);
    look.mark(marks);
    return { spin, marks, highlight: look.solid(body) };
  }

  function driveUnit(paint) {
    const unit = new THREE.Group(); // x = outwards from the robot's centre
    const flange0 = D.INNER_ROW_R - D.FLANGE_BACK;
    const flange1 = flange0 + D.FLANGE_L;
    const under = D.MOUNT_Z - D.FLANGE_T;
    const box = (x0, x1, z0, z1) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, D.FLANGE_W, z1 - z0));
      mesh.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      unit.add(mesh);
    };
    const rod = (x0, x1, z, radius) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, x1 - x0, 48).rotateZ(Math.PI / 2));
      mesh.position.set((x0 + x1) / 2, 0, z);
      unit.add(mesh);
    };
    box(flange0, flange1, under, D.MOUNT_Z);
    box(flange1 - D.FLANGE_T, flange1, D.GROUND_MOTOR, under);
    rod(D.INNER_ROW_R - D.MOTOR_BACK_MAX, flange1 - D.FLANGE_T, D.GROUND_MOTOR + D.MOTOR_D / 2, D.MOTOR_D / 2);
    rod(flange1, D.R, R_WHEEL, R_WHEEL - D.GROUND_HUB);
    paint(unit);
    return unit;
  }

  /**
   * The drive base: centre plate, three drive units, three omni wheels. Three.js axes: X right, Y up, -Z back.
   *
   * drive(x)     puts the robot x mm to the right of the origin, with every wheel rolled by the matching angle
   * wheels[i]    { spin, highlight }, i as in WHEEL_DEG; highlight(true) gives the wheel the accent colour
   * outline      points around the robot, for fitting the camera
   *
   * plate        false leaves the centre plate out, for a film that shows the printed one
   * marks        false hides the line on each wheel that shows it turning
   * motors       how the drive units are drawn: pale, because they would hide the wheels, unless they are the subject
   */
  function buildDriveBase({ plate = true, marks = true, motors = look.pale } = {}) {
    const robot = new THREE.Group();
    const cad = new THREE.Group(); // CAD axes, Z up
    cad.rotation.x = -Math.PI / 2;
    robot.add(cad);
    if (plate) cad.add(plateOutline());

    const outline = [];
    const wheels = {};
    for (const [i, deg] of Object.entries(D.WHEEL_DEG)) {
      const arm = new THREE.Group();
      arm.rotation.z = deg * DEG;
      cad.add(arm);
      wheels[i] = wheel();
      wheels[i].spin.position.set(D.R, 0, R_WHEEL);
      wheels[i].marks.visible = marks;
      arm.add(driveUnit(motors), wheels[i].spin);
      for (const x of [-D.WHEEL_W / 2, D.WHEEL_W / 2])
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const p = new THREE.Vector3(D.R + x, R_WHEEL * Math.sin(a), R_WHEEL + R_WHEEL * Math.cos(a));
          outline.push(p.applyAxisAngle(new THREE.Vector3(0, 0, 1), deg * DEG));
        }
    }
    const h = D.PLATE_SIZE / 2;
    for (const x of [-h, h]) for (const y of [-h, h]) outline.push(new THREE.Vector3(x, y, D.MOUNT_Z + D.PLATE_T));
    outline.forEach((p) => p.applyAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));

    function drive(x) {
      robot.position.x = x;
      for (const [i, deg] of Object.entries(D.WHEEL_DEG)) {
        const rolled = -Math.sin(deg * DEG) * x; // rim travel for a move along X: 0.5, -1, 0.5
        wheels[i].spin.rotation.x = -rolled / R_WHEEL; // rolls without slipping on the floor
      }
    }
    return { robot, wheels, drive, outline };
  }

  window.buildDriveBase = buildDriveBase;
})();
