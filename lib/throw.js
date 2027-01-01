// Classic script, no dependencies. One thrown can in the room, for the films on finding and predicting it.
// Floor coordinates in metres: r right and f away as seen from the camera, z up from the floor. Time in seconds from letting go.
(() => {
  // The values trial 04 measured (medians of 11 throws), as in compositions/time/throw-shot.js. The speed is the one that
  // peaks at 1.55 m and passes the rim (0.37 m) 1.13 m further on; worked out by compositions/predict/make-data.py.
  const G = 9.81;
  const DRAG = 0.42; // 1/m
  const RELEASE = [-0.88, 2.2, 0.92];
  const SPEED = [1.97697, -0.17495, 4.14371];
  const RIM_H = 0.37;
  const FLIGHT = 0.8753; // until the can's centre is level with the rim
  const FRAME = 1 / 90; // the camera takes 90 pictures a second

  /** Where something in free fall is, `time` seconds after it was at `place` with `speed`: { place, speed }. */
  function fall(place, speed, time, drag = DRAG) {
    const steps = Math.max(1, Math.ceil(Math.abs(time) / 0.004));
    const h = time / steps;
    const acc = (v) => {
      const d = -drag * Math.hypot(...v);
      return [d * v[0], d * v[1], d * v[2] - G];
    };
    let [p, v] = [[...place], [...speed]];
    for (let i = 0; i < steps; i++) {
      const middle = acc(v).map((a, k) => v[k] + (a * h) / 2);
      const a = acc(middle);
      p = p.map((q, k) => q + middle[k] * h);
      v = v.map((q, k) => q + a[k] * h);
    }
    return { place: p, speed: v };
  }

  const can = (t) => fall(RELEASE, SPEED, t);

  // The throwing arm: a straight arm that swings up around the shoulder, lets go at t = 0 and is stopped soon after.
  const ARM = 0.65;
  const AT_RELEASE = -35 * (Math.PI / 180);
  const SHOULDER = [RELEASE[0] - ARM * Math.cos(AT_RELEASE), RELEASE[1], RELEASE[2] - ARM * Math.sin(AT_RELEASE)];
  const TURN = Math.hypot(...SPEED) / ARM; // rad/s at release: the hand is as fast as the can
  const [WIND_UP, STOP] = [18, 32]; // rad/s²; the swing's shape is assumed, only its speed at release is measured

  /** The arm's angle above level, t seconds after letting go (negative before). */
  function armAngle(t) {
    if (t < 0) {
      const back = Math.max(t, -TURN / WIND_UP);
      return AT_RELEASE + TURN * back + (WIND_UP * back * back) / 2;
    }
    const on = Math.min(t, TURN / STOP);
    return AT_RELEASE + TURN * on - (STOP * on * on) / 2;
  }
  /** A point on the arm, `reach` metres from the shoulder. */
  const onArm = (t, reach) => {
    const a = armAngle(t);
    return [SHOULDER[0] + reach * Math.cos(a), SHOULDER[1], SHOULDER[2] + reach * Math.sin(a)];
  };

  window.THROW = { FRAME, FLIGHT, RIM_H, ARM, SHOULDER, fall, can, onArm };
})();
