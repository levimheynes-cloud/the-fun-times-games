(() => {
  if (window.Ball) return;

  const sprite = new Image();
  sprite.src = "sport-art/ball.png";

  function draw(ctx, ball) {
    const radius = ball.radius;
    const squash = ball.squash ?? 1;
    ctx.save();
    ctx.globalAlpha = ball.alpha ?? 1;
    ctx.translate(ball.x, ball.y);
    ctx.scale(2 - squash, squash);
    ctx.rotate(ball.spin ?? 0);
    if (sprite.complete && sprite.naturalWidth) ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
    else drawPlain(ctx, radius);
    ctx.restore();
  }

  function shadow(ctx, x, y, radius, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(1, 0.3);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    shade.addColorStop(0, "rgba(0, 0, 0, 0.6)");
    shade.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlain(ctx, radius) {
    const shade = ctx.createRadialGradient(-radius * 0.35, -radius * 0.35, radius * 0.1, 0, 0, radius);
    shade.addColorStop(0, "#f39a4a");
    shade.addColorStop(1, "#b5501b");
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(30, 15, 5, 0.85)";
    ctx.lineWidth = Math.max(radius * 0.08, 1);
    ctx.beginPath();
    ctx.moveTo(-radius, 0);
    ctx.lineTo(radius, 0);
    ctx.moveTo(0, -radius);
    ctx.lineTo(0, radius);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-radius * 1.25, 0, radius * 0.9, -0.75, 0.75);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(radius * 1.25, 0, radius * 0.9, Math.PI - 0.75, Math.PI + 0.75);
    ctx.stroke();
  }

  window.Ball = { draw, shadow };
})();
