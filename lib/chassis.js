// Classic script: load three.bundle.min.js, robot-dims.js, cad-look.js and drive-base.js first, then call window.buildChassis().
// The whole robot in layers that can be lifted apart. The printed parts are the STL files that were printed;
// everything bought is a simple shape from the measured sizes.
(() => {
  const { THREE, ROBOT: D, CAD_LOOK: look } = window;
  const PLATE_TOP = D.MOUNT_Z + D.PLATE_T;
  const BIN_PLATE_Z = PLATE_TOP + D.POST_L;
  const BIN_Z = BIN_PLATE_Z + D.BIN_PLATE_T;
  const RIM_IN = 107.5; // inner radius at the top, measured (smart-trashbox-tribute, docs/img/robot.svg: 215 mm)

  const add = (group, geometry, x, y, z) => {
    const mesh = new THREE.Mesh(geometry);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const block = (group, [x0, x1], [y0, y1], [z0, z1]) =>
    add(group, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const rod = (group, x, y, [z0, z1], radius) =>
    add(group, new THREE.CylinderGeometry(radius, radius, z1 - z0, 48).rotateX(Math.PI / 2), x, y, (z0 + z1) / 2);

  async function printed(name) {
    const geometry = await new THREE.STLLoader().loadAsync(`assets/cad/${name}.stl`);
    return THREE.toCreasedNormals(geometry, Math.PI / 6); // round faces smooth, edges sharp
  }

  function bin() {
    const group = new THREE.Group();
    const wall = D.BIN_TOP_R - RIM_IN;
    const lip = 7;
    const profile = [
      [0, 0],
      [D.BIN_BOTTOM_R, 0],
      [D.BIN_TOP_R - 3, D.BIN_H - lip],
      [D.BIN_TOP_R, D.BIN_H - lip],
      [D.BIN_TOP_R, D.BIN_H],
      [RIM_IN, D.BIN_H],
      [D.BIN_BOTTOM_R - wall, wall],
      [0, wall],
    ].map(([r, z]) => new THREE.Vector2(r, z));
    const shell = new THREE.LatheGeometry(profile, 128).rotateX(Math.PI / 2);
    add(group, THREE.toCreasedNormals(shell, Math.PI / 6), 0, 0, BIN_Z);
    return group;
  }

  // The board seen in robot axes. Places come from the hole numbers in smart-trashbox-tribute/hardware/board/layout.mjs
  // (its columns run to the back, its rows to the right). Small parts and wires are left out; heights are approximate.
  function board() {
    const group = new THREE.Group();
    const pitch = 2.54;
    const across = (row) => (D.BOARD_W - 29 * pitch) / 2 + row * pitch - D.BOARD_W / 2;
    const along = (column) => (D.BOARD_H - 47 * pitch) / 2 + column * pitch - D.BOARD_H / 2;
    const under = PLATE_TOP + D.BOARD_SPACER;
    const top = under + D.BOARD_T;
    block(group, [-D.BOARD_W / 2, D.BOARD_W / 2], [-D.BOARD_H / 2, D.BOARD_H / 2], [under, top]);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) rod(group, (x * D.BOARD_W) / 2 - x * 5, (y * D.BOARD_H) / 2 - y * 5, [PLATE_TOP, under], 3);

    const parts = new THREE.Group();
    const part = (c0, r0, c1, r1, height, lift = 0) =>
      block(parts, [across(r0), across(r1)], [along(c0), along(c1)], [top + lift, top + lift + height]);
    for (const column of [14, 24, 34]) {
      part(column - 0.5, 5.55, column + 7.5, 6.45, 21); // motor driver, standing
      part(column + 4, 0.5, column + 8, 3.5, 10); // its terminal
    }
    part(-0.9, 8, 2.1, 12, 10); // battery terminal
    part(-0.9, 14, 2.1, 20, 10); // LED terminal
    for (const column of [1, 9, 17]) part(column - 1, 26.5, column + 7, 29.5, 10); // encoder terminals
    part(6.75, 2.1, 11.25, 3.9, 16); // 5 V supply
    for (const column of [6, 45]) rod(parts, across(10), along(column), [top, top + 25], 6.25); // capacitors
    part(25.6, 16.49, 47.8, 27.51, 1.6, 8.5); // ESP32 board on its sockets
    part(27.5, 16.7, 46.5, 17.3, 8.5);
    part(27.5, 26.7, 46.5, 27.3, 8.5);
    part(27.5, 18.5, 35, 25.5, 3, 10.1); // its radio module
    return { group, parts };
  }

  // Between the plates, beside the board. There is no drawing of its place; the owner confirmed this side.
  function battery() {
    const group = new THREE.Group();
    const x = D.BOARD_W / 2 + 4;
    block(group, [x, x + D.BATT_T], [-D.BATT_L / 2, D.BATT_L / 2], [PLATE_TOP, PLATE_TOP + D.BATT_W]);
    return group;
  }

  /**
   * The robot as five layers, bottom to top: base, centrePlate, electronics, binPlate (with its posts), bin.
   * Three.js axes: X right, Y up, -Z back; a layer is lifted with layers.<name>.position.y.
   * The printed parts are in the accent colour, everything bought is neutral.
   *
   * spans   for each layer its lowest and highest point and its half width, in millimetres, for fitting the camera
   */
  async function buildChassis() {
    const [centre, plate, post] = await Promise.all(["center-plate", "bin-plate", "post"].map(printed));
    const robot = new THREE.Group();
    const layers = {};
    const layer = (name, ...groups) => {
      const cad = new THREE.Group(); // CAD axes, Z up
      cad.rotation.x = -Math.PI / 2;
      cad.add(...groups);
      layers[name] = new THREE.Group();
      layers[name].add(cad);
      robot.add(layers[name]);
    };

    const drive = window.buildDriveBase({ plate: false, marks: false, motors: (unit) => look.solid(unit, { shadow: false }) });
    layers.base = drive.robot;
    robot.add(drive.robot);

    const centrePlate = new THREE.Group();
    add(centrePlate, centre, 0, 0, D.MOUNT_Z);
    layer("centrePlate", centrePlate);

    const electronics = board();
    const cell = battery();
    layer("electronics", electronics.group, electronics.parts, cell);

    const binPlate = new THREE.Group();
    add(binPlate, plate, 0, 0, BIN_PLATE_Z);
    // The post file lies on its side: stand it up, nut slots facing outwards.
    const standing = post.clone().translate(0, 0, -D.POST_W / 2).rotateY(-Math.PI / 2);
    for (const [x, y] of D.POSTS) add(binPlate, standing, x, y, PLATE_TOP).rotation.z = x > 0 ? Math.PI : 0;
    layer("binPlate", binPlate);

    const shell = bin();
    layer("bin", shell);

    // Only the wheels cast a shadow: those of lifted layers would wander over the floor and the plates.
    look.accent(centrePlate);
    look.accent(binPlate);
    look.solid(electronics.group, { colour: "part", shadow: false });
    for (const bought of [electronics.parts, cell, shell]) look.solid(bought, { shadow: false });

    const half = D.PLATE_SIZE / 2;
    const spans = {
      base: [0, D.MOUNT_Z, D.R + D.WHEEL_W / 2],
      centrePlate: [D.MOUNT_Z, PLATE_TOP, half],
      electronics: [PLATE_TOP, BIN_PLATE_Z, half],
      binPlate: [PLATE_TOP, BIN_PLATE_Z + 45, half], // 45: the stops on the plate
      bin: [BIN_Z, BIN_Z + D.BIN_H, D.BIN_TOP_R],
    };
    return { robot, layers, spans };
  }

  window.buildChassis = buildChassis;
})();
