// Classic script: load three.bundle.min.js and cad-look.js first, then call window.createCadStage(...).
(() => {
  const { THREE, CAD_LOOK: look } = window;
  const DEG = Math.PI / 180;

  /**
   * Shows one subject on a light neutral ground, with a camera that never moves.
   * Camera angle, lights and shadow come from cad-look.js, the same for every film.
   *
   * subject   the Object3D to show; Y up, floor at y = 0, units in millimetres
   * outline   points around the subject at its own origin
   * path      every place the subject visits, as Vector3; the camera fits the whole path
   * area      the part of the frame the whole path must stay in, as shares from the top left
   * elevation the camera's height in degrees, only for a film that cannot use the one in cad-look.js
   * azimuth   which side the camera stands on, in degrees (0 = the robot's front, 180 = its back), likewise
   * extras    more objects for the scene that do not move with the subject
   * fit       points that must stay in the area, instead of the outline and its shadow
   *
   * Resolves to { render, closeUp }. closeUp(point, zoom, share) enlarges the picture without moving the camera
   * and brings a Vector3 to the middle of the frame as share goes from 0 to 1. It takes effect at the next render().
   */
  async function createCadStage({
    canvas,
    subject,
    outline,
    path = [new THREE.Vector3()],
    area = { left: 0.15, right: 0.85, top: 0.15, bottom: 0.85 },
    width,
    height,
    elevation: elevationDeg = look.camera.elevation,
    azimuth: azimuthDeg = look.camera.azimuth,
    extras = [],
    fit,
    pixelRatio = 2,
  }) {
    const { fov } = look.camera;
    const azimuth = azimuthDeg * DEG;
    const elevation = elevationDeg * DEG;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(look.themeColor("ground"));
    scene.add(subject, ...extras);

    const radius = new THREE.Sphere().setFromPoints(outline).radius;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 40, radius * 40).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ color: "#000000", opacity: look.light.shadow.opacity }),
    );
    ground.position.y = -radius * 0.002;
    ground.receiveShadow = true;
    scene.add(ground);

    // Camera: aim at the middle of the path, back off until the path fits the area, then slide the picture onto it.
    const camera = new THREE.PerspectiveCamera(fov, width / height, 1, 1);
    const direction = new THREE.Vector3(
      Math.sin(azimuth) * Math.cos(elevation),
      Math.sin(elevation),
      Math.cos(azimuth) * Math.cos(elevation),
    );
    // The key light keeps its place relative to the camera; the subject's shadow is fitted into the area as well.
    const right = new THREE.Vector3(Math.cos(azimuth), 0, -Math.sin(azimuth));
    const front = new THREE.Vector3(Math.sin(azimuth), 0, Math.cos(azimuth));
    const { key: keyLook, fill } = look.light;
    const keyOffset = new THREE.Vector3(0, radius * keyLook.up, 0)
      .addScaledVector(right, radius * keyLook.right)
      .addScaledVector(front, radius * keyLook.front);
    const shadow = outline.map((p) => p.clone().addScaledVector(keyOffset, -p.y / keyOffset.y));
    const points = path.flatMap((at) => (fit ?? [...outline, ...shadow]).map((p) => p.clone().add(at)));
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
    const slide = new THREE.Vector2(
      (centre.x - (area.left + area.right) / 2) * width,
      (centre.y - (area.top + area.bottom) / 2) * height,
    );
    camera.setViewOffset(width, height, slide.x, slide.y, width, height);

    function closeUp(point, zoom, share) {
      camera.clearViewOffset();
      const q = point.clone().project(camera);
      const middle = new THREE.Vector2(slide.x + width / 2, slide.y + height / 2);
      middle.lerp(new THREE.Vector2(((q.x + 1) / 2) * width, ((1 - q.y) / 2) * height), share);
      const [w, h] = [width / zoom, height / zoom];
      camera.setViewOffset(width, height, middle.x - w / 2, middle.y - h / 2, w, h);
    }

    scene.add(new THREE.HemisphereLight(fill.sky, fill.floor, fill.intensity));
    const key = new THREE.DirectionalLight(keyLook.color, keyLook.intensity);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.radius = look.light.shadow.blur;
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
    return { render, closeUp };
  }

  window.createCadStage = createCadStage;
})();
