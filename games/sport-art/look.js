(() => {
  if (window.Look) return;

  const FRAME_ZOOM = 1.12;
  const WIDE_ZOOM = 1.26;
  const KEYS = {
    ArrowLeft: [1, 0],
    ArrowRight: [-1, 0],
    ArrowUp: [0, 1],
    ArrowDown: [0, -1],
    a: [1, 0],
    d: [-1, 0],
    w: [0, 1],
    s: [0, -1]
  };

  const camera = document.getElementById("camera");
  let on = false;
  let wide = false;
  let frozen = false;
  let extra = 1;
  let base = FRAME_ZOOM;
  let pan = { x: 0, y: 0 };
  const held = new Set();

  window.addEventListener("pointermove", (event) => {
    if (!on || frozen || event.buttons) return;
    const limit = range();
    const across = (event.clientX / innerWidth - 0.5) * 2;
    const down = (event.clientY / innerHeight - 0.5) * 2;
    pan = {
      x: clamp(-across * limit.x, -limit.x, limit.x),
      y: clamp(-down * limit.y * 0.7, -limit.y, limit.y)
    };
    apply();
  });

  window.addEventListener("keydown", (event) => {
    if (!on || frozen || !KEYS[event.key]) return;
    event.preventDefault();
    held.add(event.key);
  });
  window.addEventListener("keyup", (event) => held.delete(event.key));
  window.addEventListener("resize", () => {
    const limit = range();
    pan.x = clamp(pan.x, -limit.x, limit.x);
    pan.y = clamp(pan.y, -limit.y, limit.y);
    apply();
  });
  requestAnimationFrame(keys);

  function start(offset, options) {
    on = true;
    wide = !!(options && options.wide);
    frozen = false;
    extra = 1;
    base = options && options.zoom ? options.zoom : (wide ? WIDE_ZOOM : FRAME_ZOOM);
    const limit = range();
    pan = {
      x: clamp((offset?.x || 0) * limit.x, -limit.x, limit.x),
      y: clamp((offset?.y || 0) * limit.y, -limit.y, limit.y)
    };
    apply();
  }

  function stop() {
    on = false;
    wide = false;
    frozen = false;
    extra = 1;
    base = FRAME_ZOOM;
    pan = { x: 0, y: 0 };
    held.clear();
    apply();
  }

  function hold(next) {
    frozen = next;
  }

  function shift(dx, dy) {
    if (!on) return;
    const limit = range();
    pan = {
      x: clamp(pan.x + dx, -limit.x, limit.x),
      y: clamp(pan.y + dy, -limit.y, limit.y)
    };
    apply();
  }

  function scale(amount) {
    extra = amount;
    apply();
  }

  function place(point) {
    if (!on) return point;
    const originX = innerWidth / 2;
    const originY = innerHeight / 2;
    const zoom = zoomLevel();
    return {
      x: originX + (point.x - originX) * zoom + pan.x,
      y: originY + (point.y - originY) * zoom + pan.y
    };
  }

  function placeBox(box) {
    const a = place({ x: box.left, y: box.top });
    const b = place({ x: box.right, y: box.bottom });
    return {
      left: Math.min(a.x, b.x),
      right: Math.max(a.x, b.x),
      top: Math.min(a.y, b.y),
      bottom: Math.max(a.y, b.y)
    };
  }

  function zoom() {
    return on ? zoomLevel() : 1;
  }

  function zoomLevel() {
    return base * extra;
  }

  function range() {
    if (wide) {
      return {
        x: innerWidth * (base - 1) / 2,
        y: innerHeight * (base - 1) / 2 * 0.42
      };
    }
    return { x: innerWidth * 0.22, y: innerHeight * 0.16 };
  }

  function apply() {
    camera.style.transform = on ? `translate(${pan.x}px, ${pan.y}px) scale(${zoomLevel()})` : "";
  }

  function keys() {
    if (on && !frozen && held.size) {
      for (const key of held) shift(KEYS[key][0] * 16, KEYS[key][1] * 11);
    }
    requestAnimationFrame(keys);
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  window.Look = { start, stop, hold, shift, scale, place, placeBox, zoom };
})();
