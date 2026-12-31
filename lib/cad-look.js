// Classic script: load three.bundle.min.js first and link explainer.css. Everything here is on window.CAD_LOOK.
// How every film shows the robot or its parts in 3D: camera angle, light, shadow and the way parts are drawn.
// Colours come from explainer.css. Change the look here, not in a film.
(() => {
  const { THREE } = window;

  /** A colour from explainer.css, e.g. themeColor("accent"). */
  const themeColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

  /** Seen from the subject's front side and above, in degrees. A move along X runs level across the frame. */
  const camera = { azimuth: 0, elevation: 42, fov: 24 };

  /** All neutral white. The key light stands on the camera's left, behind the subject; its place is in subject radii. */
  const light = {
    fill: { sky: "#ffffff", floor: "#bdbdbd", intensity: 1.6 },
    key: { color: "#ffffff", intensity: 2.4, right: -2, up: 3, front: -1.2 },
    shadow: { opacity: 0.1, blur: 4 },
  };

  const PALE_OPACITY = 0.25;
  // The camera sees the shaded side of the parts: most of the accent is unlit, so it stays close to the colour asked for.
  const ACCENT_LIT = 0.5;
  const ACCENT_UNLIT = 0.65;

  // Solid parts and marks stamp the stencil; pale parts skip those pixels, so they never tint them.
  const stamp = { stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp };
  const skipStamped = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc };

  const shaded = (options) => new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...options });
  const meshesIn = (group) => {
    const meshes = [];
    group.traverse((o) => o.isMesh && meshes.push(o));
    return meshes;
  };

  /**
   * The parts the film is about, in a colour from explainer.css. Only these cast a shadow, unless `shadow` is false.
   * Returns highlight(on), which switches the accent colour.
   */
  function solid(group, { colour = "part-light", shadow = true } = {}) {
    const material = shaded({ color: themeColor(colour), ...stamp });
    for (const mesh of meshesIn(group)) Object.assign(mesh, { material, castShadow: shadow, receiveShadow: shadow });
    return function highlight(on) {
      material.color.set(themeColor(on ? "accent" : colour)).multiplyScalar(on ? ACCENT_LIT : 1);
      material.emissive.set(on ? themeColor("accent") : "#000000").multiplyScalar(on ? ACCENT_UNLIT : 1);
    };
  }

  /** Whole parts in the accent colour, without a shadow. More light than in highlight(), so that top and sides can be told apart. */
  function accent(group) {
    const material = shaded({ color: themeColor("accent"), emissive: themeColor("accent"), ...stamp });
    material.color.multiplyScalar(0.62);
    material.emissive.multiplyScalar(0.33);
    for (const mesh of meshesIn(group)) mesh.material = material;
  }

  /** Parts that would hide the solid ones: one even see-through layer, however many overlap, without a shadow. */
  function pale(group) {
    const material = shaded({ color: themeColor("part"), transparent: true, opacity: PALE_OPACITY, ...skipStamped });
    const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
    for (const mesh of meshesIn(group)) {
      Object.assign(mesh, { material, receiveShadow: true, renderOrder: 2 });
      const first = new THREE.Mesh(mesh.geometry, depthOnly);
      first.renderOrder = 1;
      mesh.add(first);
    }
  }

  /** Marks on solid parts: unlit, so they read the same in shadow as in light. */
  function mark(group) {
    const material = new THREE.MeshBasicMaterial({ color: themeColor("part-mark"), ...stamp });
    for (const mesh of meshesIn(group)) mesh.material = material;
  }

  /** Large parts shown by their outline only. `loop`: Vector3 corners of a closed line, in millimetres. */
  function outline(loop) {
    const edge = new THREE.CurvePath();
    loop.forEach((p, i) => {
      const next = loop[(i + 1) % loop.length];
      if (p.distanceTo(next) > 1e-6) edge.add(new THREE.LineCurve3(p, next));
    });
    const material = new THREE.MeshBasicMaterial({ color: themeColor("part") });
    return new THREE.Mesh(new THREE.TubeGeometry(edge, 800, 0.6, 8, true), material);
  }

  /** A flat arrow from the origin along +x, lying in the xy plane. set(length) in millimetres; below zero it points the other way. */
  function arrow(colour, width) {
    const material = new THREE.MeshBasicMaterial({ color: themeColor(colour), side: THREE.DoubleSide });
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, width).translate(0.5, 0, 0), material);
    const h = width * 1.5;
    const tip = new THREE.Shape([new THREE.Vector2(0, -h), new THREE.Vector2(h * 1.6, 0), new THREE.Vector2(0, h)]);
    const head = new THREE.Mesh(new THREE.ShapeGeometry(tip), material);
    group.add(shaft, head);
    const set = (length) => {
      const size = Math.abs(length);
      group.visible = size > 2;
      const k = Math.min(1, size / (h * 3)); // a short arrow gets a smaller head
      const body = Math.max(size - h * 1.6 * k, 0.01);
      shaft.scale.set(body, k, 1);
      head.scale.setScalar(k);
      head.position.x = body;
      group.scale.x = Math.sign(length) || 1;
    };
    return { group, set };
  }

  /** Thin lines on the floor, `gap` millimetres apart, so that a move can be seen on the plain ground. */
  function floorLines(gap, reach = 1500) {
    const material = new THREE.MeshBasicMaterial({ color: "#dcdcdc" });
    const group = new THREE.Group();
    const width = gap / 50;
    for (let at = -Math.floor(reach / gap) * gap; at <= reach; at += gap) {
      const across = new THREE.Mesh(new THREE.PlaneGeometry(reach * 2, width).rotateX(-Math.PI / 2), material);
      const along = new THREE.Mesh(new THREE.PlaneGeometry(width, reach * 2).rotateX(-Math.PI / 2), material);
      across.position.set(0, -2, at);
      along.position.set(at, -2, 0);
      group.add(across, along);
    }
    return group;
  }

  window.CAD_LOOK = { themeColor, camera, light, solid, accent, pale, mark, outline, arrow, floorLines };
})();
