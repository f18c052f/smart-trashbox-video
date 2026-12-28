// Classic script: load three.bundle.min.js first and link explainer.css, then call window.createCadStage(...).
(() => {
  const { THREE } = window;
  const DEG = Math.PI / 180;

  /** A colour from explainer.css, e.g. themeColor("accent"). */
  const themeColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();

  /**
   * Shows one subject on a light neutral ground, seen from above at an angle, with a camera that never moves.
   * Camera angle, lights and shadow are the same for every film that shows the robot or its parts in 3D.
   *
   * subject   the Object3D to show; Y up, floor at y = 0, units in millimetres
   * outline   points around the subject at its own origin
   * path      every place the subject visits, as Vector3; the camera fits the whole path
   * area      the part of the frame the whole path must stay in, as shares from the top left
   */
  async function createCadStage({
    canvas,
    subject,
    outline,
    path = [new THREE.Vector3()],
    area = { left: 0.15, right: 0.85, top: 0.15, bottom: 0.85 },
    width,
    height,
    azimuth = 30,
    elevation = 42,
    fov = 24,
    pixelRatio = 2,
  }) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(themeColor("ground"));
    scene.add(subject);

    const radius = new THREE.Sphere().setFromPoints(outline).radius;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 40, radius * 40).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ color: "#000000", opacity: 0.22 }),
    );
    ground.position.y = -radius * 0.002;
    ground.receiveShadow = true;
    scene.add(ground);

    // Camera: aim at the middle of the path, back off until the path fits the area, then slide the picture onto it.
    const camera = new THREE.PerspectiveCamera(fov, width / height, 1, 1);
    const direction = new THREE.Vector3(
      Math.sin(azimuth * DEG) * Math.cos(elevation * DEG),
      Math.sin(elevation * DEG),
      Math.cos(azimuth * DEG) * Math.cos(elevation * DEG),
    );
    // The key light stays on the camera's left, behind the subject; its shadow is fitted into the area as well.
    const right = new THREE.Vector3(Math.cos(azimuth * DEG), 0, -Math.sin(azimuth * DEG));
    const back = new THREE.Vector3(Math.sin(azimuth * DEG), 0, Math.cos(azimuth * DEG));
    const keyOffset = new THREE.Vector3(0, radius * 3, 0)
      .addScaledVector(right, -radius * 2)
      .addScaledVector(back, -radius * 1.2);
    const shadow = outline.map((p) => p.clone().addScaledVector(keyOffset, -p.y / keyOffset.y));
    const points = path.flatMap((at) => [...outline, ...shadow].map((p) => p.clone().add(at)));
    const target = new THREE.Box3().setFromPoints(points).getCenter(new THREE.Vector3());
    const place = (distance) => {
      camera.position.copy(target).addScaledVector(direction, distance);
      camera.near = distance / 50;
      camera.far = distance * 10;
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
    const extent = () => {
      const box = new THREE.Box2();
      for (const p of points) {
        const q = p.clone().project(camera);
        box.expandByPoint(new THREE.Vector2((q.x + 1) / 2, (1 - q.y) / 2)); // shares of the frame, from the top left
      }
      return box;
    };
    let near = radius * 2;
    let far = radius * 80;
    for (let i = 0; i < 40; i++) {
      const middle = (near + far) / 2;
      place(middle);
      const size = extent().getSize(new THREE.Vector2());
      if (size.x > area.right - area.left || size.y > area.bottom - area.top) near = middle;
      else far = middle;
    }
    place(far);
    const centre = extent().getCenter(new THREE.Vector2());
    camera.setViewOffset(
      width,
      height,
      (centre.x - (area.left + area.right) / 2) * width,
      (centre.y - (area.top + area.bottom) / 2) * height,
      width,
      height,
    );

    // All neutral white.
    scene.add(new THREE.HemisphereLight("#ffffff", "#bdbdbd", 1.6));
    const key = new THREE.DirectionalLight("#ffffff", 2.4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = 4;
    key.shadow.bias = -0.0005;
    key.shadow.camera.left = key.shadow.camera.bottom = -radius * 1.3;
    key.shadow.camera.right = key.shadow.camera.top = radius * 1.3;
    key.shadow.camera.near = radius;
    key.shadow.camera.far = radius * 7;
    scene.add(key, key.target);

    function render() {
      // The light travels with the subject, so its shadow keeps full resolution and never shimmers.
      key.target.position.copy(subject.position);
      key.position.copy(subject.position).add(keyOffset);
      renderer.render(scene, camera);
    }

    await renderer.compileAsync(scene, camera);
    render();
    return { render };
  }

  window.themeColor = themeColor;
  window.createCadStage = createCadStage;
})();
