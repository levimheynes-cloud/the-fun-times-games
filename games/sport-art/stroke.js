(() => {
  if (window.Stroke) return;

  const MAX_BEND_DEGREES = 70;
  const BEND_SAMPLE_PX = 16;

  function length(points) {
    let total = 0;
    for (let index = 1; index < points.length; index += 1) {
      total += Math.hypot(points[index].x - points[index - 1].x, points[index].y - points[index - 1].y);
    }
    return total;
  }

  function pointAt(points, fraction) {
    const target = length(points) * fraction;
    let travelled = 0;
    for (let index = 1; index < points.length; index += 1) {
      const a = points[index - 1];
      const b = points[index];
      const segment = Math.hypot(b.x - a.x, b.y - a.y);
      if (travelled + segment >= target && segment > 0) {
        const t = (target - travelled) / segment;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
      travelled += segment;
    }
    return points[points.length - 1];
  }

  function isSquiggly(points) {
    const count = Math.floor(length(points) / BEND_SAMPLE_PX);
    if (count < 2) return false;
    const samples = [];
    for (let index = 0; index <= count; index += 1) samples.push(pointAt(points, index / count));
    const start = samples[0];
    const end = samples[samples.length - 1];
    const overall = Math.atan2(end.y - start.y, end.x - start.x);
    for (let index = 1; index < samples.length; index += 1) {
      const a = samples[index - 1];
      const b = samples[index];
      if (degreesBetween(Math.atan2(b.y - a.y, b.x - a.x), overall) > MAX_BEND_DEGREES) return true;
    }
    return false;
  }

  function degreesBetween(a, b) {
    let difference = Math.abs(a - b) % (Math.PI * 2);
    if (difference > Math.PI) difference = Math.PI * 2 - difference;
    return difference * 180 / Math.PI;
  }

  function isW(points) {
    if (points.length < 4 || length(points) < 80) return false;
    const samples = [];
    for (let index = 0; index <= 32; index += 1) samples.push(pointAt(points, index / 32));
    const dirs = [];
    for (let index = 1; index < samples.length; index += 1) {
      const dx = samples[index].x - samples[index - 1].x;
      const dy = samples[index].y - samples[index - 1].y;
      if (Math.hypot(dx, dy) < 8 || Math.abs(dy) < Math.abs(dx) * 0.45) continue;
      const sign = Math.sign(dy);
      if (sign !== dirs[dirs.length - 1]) dirs.push(sign);
    }
    const ys = samples.map((point) => point.y);
    const xs = samples.map((point) => point.x);
    const tall = Math.max(...ys) - Math.min(...ys) > 40;
    const wide = Math.max(...xs) - Math.min(...xs) > 28;
    return dirs.length <= 6 && dirs.join(",").includes("1,-1,1,-1") && tall && wide;
  }

  function landsIn(points, box, slack) {
    const start = points[0];
    const end = points[points.length - 1];
    const inside = end.x >= box.left - slack && end.x <= box.right + slack &&
      end.y >= box.top - slack && end.y <= box.bottom + slack;
    return inside && start.y > (box.top + box.bottom) / 2;
  }

  function coverOf(image) {
    return fitOf(image, Math.max);
  }

  function containOf(image) {
    return fitOf(image, Math.min);
  }

  function fitOf(image, pick) {
    const imageWidth = image.naturalWidth || 16;
    const imageHeight = image.naturalHeight || 9;
    const scale = pick(innerWidth / imageWidth, innerHeight / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    return { x: (innerWidth - w) / 2, y: (innerHeight - h) / 2, w, h };
  }

  function boxOn(image, area) {
    const box = coverOf(image);
    return {
      left: box.x + area.left * box.w,
      right: box.x + area.right * box.w,
      top: box.y + area.top * box.h,
      bottom: box.y + area.bottom * box.h
    };
  }

  function ease(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function animate(ms, step) {
    return new Promise((resolve) => {
      const begin = performance.now();
      const frame = (now) => {
        const t = Math.min((now - begin) / ms, 1);
        step(t);
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  function drawLine(ctx, points, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) ctx.lineTo(point.x, point.y);
    ctx.stroke();
    ctx.restore();
  }

  function spotOn(image, [x, y]) {
    const box = coverOf(image);
    return { x: box.x + x * box.w, y: box.y + y * box.h };
  }

  window.Stroke = { length, pointAt, isSquiggly, isW, landsIn, coverOf, containOf, boxOn, spotOn, ease, animate, drawLine };
})();
