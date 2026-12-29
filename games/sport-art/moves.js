(() => {
  if (window.Moves) return;

  const { Stroke, Ball, Net, Flight, Hands } = window;

  const SHOT_MS = 1000;
  const SWISH_MS = 720;
  const SINK_PART = 0.55;
  const NET_STRETCH = 0.07;
  const PASS_MS = 620;
  const CATCH_MS = 320;
  const PUSH_MS = 340;
  const RUSH_MS = 1150;
  const SQUASH_PART = 0.12;
  const BLACKOUT_AT = 0.6;
  const LINE_ALPHA = 0.7;
  const SPIN = Math.PI * 3;

  const shotScene = document.getElementById("shot");
  const plate = document.getElementById("pov-image");
  const canvas = document.getElementById("shot-canvas");
  const ctx = canvas.getContext("2d");

  function shoot({ points, color, hoop }) {
    return Hands.release("shoot").then((from) => {
      const path = flightPath(points, from, aim(hoop.rim), hoop.radius * Look.zoom(), hoop.arc);
      return Stroke.animate(SHOT_MS, (t) => {
        draw(points, color, LINE_ALPHA * (1 - t), { ...Flight.at(path, t), spin: -t * SPIN });
      }).then(() => swish(hoop, path.to, path.endRadius));
    });
  }

  function swish(hoop, rim, radius) {
    const fall = hoop.drop * Stroke.coverOf(plate).h * Look.zoom();
    return Stroke.animate(SWISH_MS, (t) => {
      const sink = Math.min(t / SINK_PART, 1);
      clear();
      Ball.draw(ctx, {
        x: rim.x,
        y: rim.y + fall * (0.4 * sink + 0.6 * sink * sink),
        radius,
        spin: -SPIN - sink,
        alpha: 1 - Math.max(0, sink - 0.6) / 0.4
      });
      Net.draw(ctx, plate, hoop.net, NET_STRETCH * Math.sin(t * Math.PI * 3) * Math.exp(-t * 3));
    }).then(clear);
  }

  function pass({ points, color, receiver }) {
    return Hands.release("pass").then((from) => {
      const path = flightPath(points, from, aim(receiver.hands), receiver.radius * Look.zoom(), receiver.arc);
      return Stroke.animate(PASS_MS, (t) => {
        draw(points, color, LINE_ALPHA * (1 - t), { ...Flight.at(path, t), spin: t * SPIN });
      }).then(() => caught(path.to, path.endRadius, color));
    });
  }

  function caught(spot, radius, color) {
    return Stroke.animate(CATCH_MS, (t) => {
      clear();
      ring(spot, radius * (1.3 + t * 2.4), color, 1 - t);
      Ball.draw(ctx, { x: spot.x, y: spot.y + Math.sin(t * Math.PI) * radius * 0.3, radius, spin: SPIN });
    });
  }

  function dribble({ points, color, bounce, rush }) {
    return Hands.release("dribble").then((from) => {
      const floor = Stroke.spotOn(plate, bounce.floor);
      const radius = bounce.radius * Stroke.coverOf(plate).w;
      const path = flightPath(points, from, { x: floor.x, y: floor.y - radius }, bounce.radius, 0);
      return Stroke.animate(PUSH_MS, (t) => {
        const ball = Flight.at(path, t * t);
        const shade = { x: ball.x, y: floor.y, radius: radius * 1.3, alpha: t * t };
        draw(points, color, LINE_ALPHA, { ...ball, spin: t * SPIN }, shade);
      }).then(() => runThrough(points, color, floor, radius, rush));
    });
  }

  function runThrough(points, color, floor, radius, rush) {
    const cover = Stroke.coverOf(plate);
    const origin = { x: floor.x + rush.aside * cover.w, y: floor.y };
    plate.style.transformOrigin = `${origin.x}px ${origin.y}px`;
    Hands.run(RUSH_MS);
    return Stroke.animate(RUSH_MS, (t) => {
      const zoom = 1 + t * t * rush.zoom;
      plate.style.transform = `scale(${zoom})`;
      shotScene.style.opacity = String(1 - Math.max(0, (t - BLACKOUT_AT) / (1 - BLACKOUT_AT)));
      const ball = bounceAway(floor, radius, t, rush, cover);
      const shade = { x: ball.x, y: ball.ground, radius: ball.radius * 1.3, alpha: ball.shade };
      draw(points, color, LINE_ALPHA * Math.max(0, 1 - t * 2.5), seenFrom(origin, zoom, ball), seenFrom(origin, zoom, shade));
    });
  }

  function bounceAway(floor, radius, t, rush, cover) {
    const squash = t < SQUASH_PART ? 1 - 0.25 * Math.sin((t / SQUASH_PART) * Math.PI) : 1;
    const away = Math.max(0, (t - SQUASH_PART) / (1 - SQUASH_PART));
    const size = radius / (1 + away * 1.2);
    const hop = Math.sin(away * Math.PI);
    const ground = floor.y - away * rush.travel * cover.h;
    return {
      x: floor.x + away * rush.aside * cover.w * 0.6,
      y: ground - size * squash - hop * radius * rush.hop,
      ground,
      radius: size,
      squash,
      spin: SPIN * (1 + away),
      shade: 0.9 - hop * 0.6
    };
  }

  function seenFrom(origin, zoom, spot) {
    return {
      ...spot,
      x: origin.x + (spot.x - origin.x) * zoom,
      y: origin.y + (spot.y - origin.y) * zoom,
      radius: spot.radius * zoom
    };
  }

  function aim(fractions) {
    return Look.place(Stroke.spotOn(plate, fractions));
  }

  function flightPath(points, from, to, endRadius, arc) {
    const cover = Stroke.coverOf(plate);
    return { points, from, to, startRadius: from.radius, endRadius: endRadius * cover.w, lift: arc * cover.h };
  }

  function draw(points, color, lineAlpha, ball, shade) {
    clear();
    if (lineAlpha > 0) Stroke.drawLine(ctx, points, color, lineAlpha);
    if (shade) Ball.shadow(ctx, shade.x, shade.y, shade.radius, shade.alpha);
    Ball.draw(ctx, ball);
  }

  function ring(spot, radius, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(spot.x, spot.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function reset() {
    plate.style.transform = "";
    plate.style.transformOrigin = "";
    shotScene.style.opacity = "";
    clear();
  }

  function clear() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  window.Moves = { shoot, pass, dribble, reset };
})();
