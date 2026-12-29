(() => {
  if (window.Rally) return;

  const { Stroke, Ball, Hands, Look, Moves } = window;
  const plate = document.getElementById("pov-image");
  const scene = document.getElementById("shot");
  const canvas = document.getElementById("shot-canvas");
  const ctx = canvas.getContext("2d");
  const SPIN = Math.PI * 3;

  function receive(view) {
    const from = Stroke.spotOn(plate, view.from);
    const to = Stroke.spotOn(plate, view.hands.ball);
    const cover = Stroke.coverOf(plate);
    const startRadius = view.radius * cover.w;
    const endRadius = view.hands.radius * cover.w;
    return Stroke.animate(760, (t) => {
      const k = Stroke.ease(t);
      clear();
      Ball.draw(ctx, {
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * cover.h * 0.04,
        radius: startRadius + (endRadius - startRadius) * k,
        spin: k * SPIN
      });
    }).then(clear);
  }

  function charge(view) {
    const origin = Stroke.spotOn(plate, view.charge);
    plate.style.transformOrigin = `${origin.x}px ${origin.y}px`;
    return Stroke.animate(900, (t) => {
      plate.style.transform = `scale(${1 + Stroke.ease(t) * 0.24})`;
    }).then(() => {
      plate.style.transform = "";
      plate.style.transformOrigin = "";
    });
  }

  function push(points, color) {
    return Hands.release("dribble").then((from) => Stroke.animate(980, (t) => {
      const travel = Math.min(t / 0.58, 1);
      const spot = Stroke.pointAt(points, Stroke.ease(travel));
      const rush = Math.max(0, (t - 0.58) / 0.42);
      clear();
      Stroke.drawLine(ctx, points, color, 0.75 * (1 - rush));
      Ball.draw(ctx, {
        x: spot.x,
        y: spot.y - Math.sin(travel * Math.PI) * from.radius * 0.35,
        radius: from.radius * (1 - travel * 0.35),
        spin: t * SPIN * 2,
        squash: travel > 0.82 && travel < 0.96 ? 0.72 : 1
      });
      if (rush > 0) {
        Look.scale(1 + rush * rush * 0.45);
        scene.style.opacity = String(1 - rush * 0.85);
      }
    })).then(settle);
  }

  function deflect(points, color, rim, onHit, pose) {
    let hit = false;
    return Hands.release(pose || "shoot").then((from) => Stroke.animate(720, (t) => {
      const reach = Math.min(t / 0.68, 1);
      const k = Stroke.ease(reach);
      let x = from.x + (rim.x - from.x) * k;
      let y = from.y + (rim.y - from.y) * k - Math.sin(k * Math.PI) * from.radius;
      const bounce = Math.max(0, (t - 0.68) / 0.32);
      if (bounce > 0 && !hit) {
        hit = true;
        onHit();
      }
      x += bounce * from.radius * 3;
      y += bounce * from.radius * 1.4;
      clear();
      Stroke.drawLine(ctx, points, color, 0.6 * (1 - t));
      Ball.draw(ctx, { x, y, radius: from.radius * (1 - reach * 0.5), spin: t * SPIN, alpha: 1 - bounce });
    })).then(clear);
  }

  function miss(points, color, pose) {
    return Hands.release(pose || "shoot").then((from) => Stroke.animate(800, (t) => {
      const spot = Stroke.pointAt(points, Stroke.ease(Math.min(t / 0.75, 1)));
      const drop = Math.max(0, (t - 0.75) / 0.25);
      clear();
      Stroke.drawLine(ctx, points, color, 0.55 * (1 - t));
      Ball.draw(ctx, {
        x: spot.x,
        y: spot.y + drop * from.radius * 2,
        radius: from.radius * (1 - t * 0.35),
        spin: -t * SPIN,
        alpha: 1 - drop
      });
    })).then(clear);
  }

  function settle() {
    Look.stop();
    Moves.reset();
    clear();
  }

  function clear() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  window.Rally = { receive, charge, push, deflect, miss, clear };
})();
