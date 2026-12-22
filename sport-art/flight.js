(() => {
  if (window.Flight) return;

  const { Stroke } = window;

  // k is linear in depth, so screen size and screen progress both follow 1 / depth.
  function at(path, k) {
    const { points, from, to, startRadius, endRadius, lift } = path;
    const depth = (1 - k) / startRadius + k / endRadius;
    const radius = 1 / depth;
    const travelled = (k / endRadius) * radius;
    const apexRadius = 2 / (1 / startRadius + 1 / endRadius);
    const onLine = Stroke.pointAt(points, travelled);
    const first = points[0];
    const last = points[points.length - 1];
    return {
      x: onLine.x + (from.x - first.x) * (1 - travelled) + (to.x - last.x) * travelled,
      y: onLine.y + (from.y - first.y) * (1 - travelled) + (to.y - last.y) * travelled -
        lift * 4 * k * (1 - k) * (radius / apexRadius),
      radius
    };
  }

  window.Flight = { at };
})();
