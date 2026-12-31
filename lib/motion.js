// Classic script, no dependencies. Movement shared by the films that drive the robot or a wheel.
(() => {
  /** Share of a move done at time t: speeds up for `ramp` seconds, holds, slows down for `ramp` seconds. */
  function glide(t, [from, to], ramp = 0.5) {
    const length = to - from;
    const s = Math.min(Math.max(t - from, 0), length);
    const top = 1 / (length - ramp);
    if (s < ramp) return (top * s * s) / (2 * ramp);
    if (s > length - ramp) return 1 - (top * (length - s) ** 2) / (2 * ramp);
    return top * (s - ramp / 2);
  }

  /** A path of straight legs [{ time: [from, to], by: { x, y } }], as place(t). Millimetres, CAD axes (x right, y back). */
  function legs(list, start = { x: 0, y: 0 }) {
    return (t) => {
      const at = { ...start };
      for (const { time, by } of list) {
        const done = glide(t, time);
        at.x += by.x * done;
        at.y += by.y * done;
      }
      return at;
    };
  }

  window.MOTION = { glide, legs };
})();
