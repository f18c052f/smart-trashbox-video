// Classic script: load three.bundle.min.js and throw.js first, link explainer.css, then call window.createDepthRoom(...).
// The room as the fixed camera sees it: a depth picture, near dark and far light. The camera is placed as in
// smart-trashbox-tribute/docs/build.md (1.9 m high, 22 degrees down) and sees as wide as the real one (fx 425.6 at 848 x 480).
(() => {
  const { THREE, THROW } = window;
  const FOCAL = 425.6;
  const [WIDE, HIGH] = [848, 480];
  const NEARER = 0.25; // m; a point counts when it is this much nearer than the empty room (THR in detect.py)
  const [ROOM, PERSON, HAND, CAN, HOLE] = [0, 1, 2, 3, 4];

  // Floor coordinates to three.js: r right, z up, f away from the camera.
  const at = ([r, f, z]) => new THREE.Vector3(r, z, -f);

  /**
   * canvas       filled completely (then its shape should be 848 : 480), or in parts: see `into`
   * pixels       how many pixels wide the depth picture is; they stay visible as squares
   *
   * Returns { render, project, measure }.
   * render({ t, thrower, without, room, person, hand, can, soft, view, into }):
   *   t        seconds since the can left the hand
   *   thrower  false for the empty room
   *   without  1 shows the empty room instead of the picture, for fading the thrower in and out
   *   room     1 shows everything the camera measures; 0 leaves only what stands NEARER in front of the empty room
   *   person   how much of the big blob is shown once the room is gone
   *   hand, can   { shown, accent }, both from 0 to 1, for the two small blobs
   *   soft     1 draws the two small blobs in pale colours, for points and lines on top of them
   *   view     { x, y, zoom }: the middle of the part shown, as shares of the picture from the top left
   *   into     { x, y, width, height } in canvas pixels from the top left: draw there and leave the rest of the canvas alone
   * measure({ x, y })  the distances the camera measures at that share of the picture, in metres: { before, now }, for the
   *                    empty room and for the picture rendered last
   * project(place)  a floor place as shares of the whole picture, from the top left
   */
  function createDepthRoom({ canvas, width, height, pixels = 424 }) {
    const colour = (name) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim());
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera((2 * Math.atan(HIGH / 2 / FOCAL) * 180) / Math.PI, WIDE / HIGH, 0.1, 20);
    camera.position.set(0, 1.9, 0);
    camera.rotation.x = (-22 * Math.PI) / 180;
    camera.updateMatrixWorld();

    const depthOf = (id) =>
      new THREE.ShaderMaterial({
        uniforms: { id: { value: id } },
        vertexShader: "varying float z; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); z = -p.z; gl_Position = projectionMatrix * p; }",
        fragmentShader: "varying float z; uniform float id; void main() { gl_FragColor = vec4(z, id, 0.0, 1.0); }",
        side: THREE.DoubleSide,
      });
    const materials = [ROOM, PERSON, HAND, CAN, HOLE].map(depthOf);
    const add = (parent, geometry, id) => {
      const mesh = new THREE.Mesh(geometry, materials[id]);
      parent.add(mesh);
      return mesh;
    };
    const box = (parent, id, [r0, r1], [f0, f1], [z0, z1]) =>
      add(parent, new THREE.BoxGeometry(r1 - r0, z1 - z0, f1 - f0), id).position.copy(at([(r0 + r1) / 2, (f0 + f1) / 2, (z0 + z1) / 2]));

    // The empty room, bin included: it stands there while the background is taken.
    const room = new THREE.Scene();
    box(room, ROOM, [-6, 6], [-1, 3.8], [-0.1, 0]);
    box(room, ROOM, [-6, 6], [3.8, 3.9], [0, 3]);
    box(room, ROOM, [1.35, 2.35], [3.2, 3.8], [0, 0.75]);
    box(room, ROOM, [-0.75, 0.55], [3.45, 3.8], [0, 1.15]);
    const bin = add(room, new THREE.CylinderGeometry(0.11, 0.0874, 0.235, 32, 1, true), ROOM);
    bin.position.copy(at([0.25, 2.1, THROW.RIM_H - 0.1175]));
    add(room, new THREE.CylinderGeometry(0.09, 0.09, 0.004, 32), ROOM).position.copy(at([0.25, 2.1, 0.14]));
    box(room, ROOM, [0.165, 0.335], [2.015, 2.185], [0.03, 0.135]);

    // The person throwing, from simple shapes, and the can.
    const people = new THREE.Scene();
    const limb = (radius, id = PERSON) => {
      const mesh = add(people, new THREE.CylinderGeometry(radius, radius, 1, 20), id);
      const ends = [0, 1].map(() => add(people, new THREE.SphereGeometry(radius, 20, 14), id));
      return (from, to) => {
        const [a, b] = [at(from), at(to)];
        mesh.position.lerpVectors(a, b, 0.5);
        mesh.scale.y = Math.max(a.distanceTo(b), 1e-4);
        mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        ends[0].position.copy(a);
        ends[1].position.copy(b);
      };
    };
    const [sr, sf, sz] = THROW.SHOULDER;
    limb(0.13)([sr, sf + 0.14, sz - 0.08], [sr, sf + 0.14, sz - 0.42]); // chest to hip
    limb(0.05)([sr + 0.01, sf + 0.14, sz], [sr + 0.02, sf + 0.14, sz + 0.14]); // neck
    limb(0.078)([sr + 0.04, sf + 0.07, sz - 0.46], [sr + 0.12, sf + 0.05, 0.08]);
    limb(0.078)([sr - 0.04, sf + 0.21, sz - 0.46], [sr - 0.16, sf + 0.24, 0.08]);
    limb(0.045)([sr - 0.02, sf + 0.33, sz - 0.03], [sr - 0.08, sf + 0.36, sz - 0.58]);
    const head = add(people, new THREE.SphereGeometry(0.105, 28, 20), PERSON);
    head.position.copy(at([sr + 0.03, sf + 0.14, sz + 0.24]));
    head.scale.y = 1.2;
    const [upper, wrist, palm] = [limb(0.05), limb(0.036, HOLE), limb(0.04, HAND)];
    const can = add(people, new THREE.CylinderGeometry(0.033, 0.033, 0.122, 24), CAN);

    const target = () =>
      new THREE.WebGLRenderTarget(pixels, Math.round((pixels * HIGH) / WIDE), { type: THREE.HalfFloatType, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
    const [empty, now] = [target(), target()];
    const uniforms = {
      empty: { value: empty.texture },
      now: { value: now.texture },
      room: { value: 1 },
      person: { value: 1 },
      without: { value: 0 },
      soft: { value: 0 },
      hand: { value: new THREE.Vector2(1, 0) },
      can: { value: new THREE.Vector2(1, 0) },
      view: { value: new THREE.Vector3(0.5, 0.5, 1) },
      blank: { value: colour("paper") },
      accent: { value: colour("accent") },
    };
    const sheet = new THREE.Scene();
    sheet.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          uniforms,
          vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
          fragmentShader: `
            varying vec2 at;
            uniform sampler2D empty, now;
            uniform float room, person, without, soft;
            uniform vec2 hand, can;
            uniform vec3 view, blank, accent;
            void main() {
              vec2 p = vec2(view.x, 1.0 - view.y) + (at - 0.5) / view.z;
              float before = texture2D(empty, p).r;
              vec4 seen = texture2D(now, p);
              float id = floor(seen.g + 0.5);
              // Near dark, far light, in display colours. No distance measured: blank.
              vec2 far = clamp((vec2(seen.r, before) - 1.5) / 2.7, 0.0, 1.0);
              vec3 grey = vec3(mix(0.24, 0.88, far.x));
              vec3 vacant = vec3(mix(0.24, 0.88, far.y));
              if (id == 4.0) grey = blank;
              bool nearer = id != 4.0 && before - seen.r >= ${NEARER.toFixed(2)};
              if (id == 2.0 || id == 3.0) grey = mix(grey, vec3(0.76), soft);
              vec3 tint = mix(accent, blank, soft * 0.55);
              float shown = room;
              vec3 ink = grey;
              if (nearer && id == 1.0) shown = max(room, person);
              if (nearer && id == 2.0) { shown = max(room, hand.x); ink = mix(grey, tint, hand.y); }
              if (nearer && id == 3.0) { shown = max(room, can.x); ink = mix(grey, tint, can.y); }
              gl_FragColor = vec4(mix(mix(blank, ink, shown), vacant, without), 1.0);
            }`,
        }),
      ),
    );
    for (const name of ["blank", "accent"]) uniforms[name].value.convertLinearToSRGB(); // the shader writes display colours
    const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    renderer.setRenderTarget(empty);
    renderer.setClearColor("#000000", 0);
    renderer.render(room, camera);

    function render({ t, thrower = true, without = 0, room: all = 1, person = 1, hand = { shown: 1, accent: 0 }, can: thrown = { shown: 1, accent: 0 }, soft = 0, view = { x: 0.5, y: 0.5, zoom: 1 }, into }) {
      upper(THROW.SHOULDER, THROW.onArm(t, 0.44));
      wrist(THROW.onArm(t, 0.5), THROW.onArm(t, 0.54));
      palm(THROW.onArm(t, 0.62), THROW.onArm(t, 0.67));
      can.position.copy(at(t >= 0 ? THROW.can(t).place : THROW.onArm(t, THROW.ARM)));
      renderer.setRenderTarget(now);
      renderer.autoClear = true;
      renderer.render(room, camera);
      if (thrower) {
        renderer.autoClear = false;
        renderer.render(people, camera);
        renderer.autoClear = true;
      }
      uniforms.room.value = all;
      uniforms.person.value = person;
      uniforms.without.value = without;
      uniforms.soft.value = soft;
      uniforms.hand.value.set(hand.shown, hand.accent);
      uniforms.can.value.set(thrown.shown, thrown.accent);
      uniforms.view.value.set(view.x, view.y, view.zoom);
      renderer.setRenderTarget(null);
      if (into) {
        const box = [into.x, height - into.y - into.height, into.width, into.height];
        renderer.setViewport(...box);
        renderer.setScissor(...box);
        renderer.setScissorTest(true);
      }
      renderer.render(sheet, flat);
    }

    const ray = new THREE.Raycaster();
    function measure({ x, y }) {
      ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), camera);
      const nearest = (...scenes) => {
        for (const one of scenes) one.updateMatrixWorld(true);
        const [hit] = ray.intersectObjects(scenes, true);
        return -hit.point.clone().applyMatrix4(camera.matrixWorldInverse).z; // along the camera's axis, as in a depth picture
      };
      return { before: nearest(room), now: nearest(room, people) };
    }

    function project(place) {
      const q = at(place).project(camera);
      return { x: (q.x + 1) / 2, y: (1 - q.y) / 2 };
    }
    return { render, project, measure };
  }

  window.createDepthRoom = createDepthRoom;
})();
