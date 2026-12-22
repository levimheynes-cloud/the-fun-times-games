(() => {
  if (window.TennisPaint) return;

  const { Stroke, Court } = window;
  const BLUE = "#3aa0ff";
  const canvas = document.getElementById("shot-canvas");
  const ctx = canvas.getContext("2d");
  const ballSprite = new Image();
  ballSprite.src = "sport-art/tennis-ball.png";

  let live = false;
  let hoverFrame = 0;
  let courtBall = null;
  let povBall = null;
  let ballSpin = 0;
  let stroke = null;

  ballSprite.addEventListener("load", () => {
    if (live) paint();
  });

  function setLive(on) {
    live = on;
    if (!on) stopHover();
  }

  function setStroke(points) {
    stroke = points;
  }

  function setCourtBall(ball) {
    courtBall = ball;
  }

  function setPovBall(ball) {
    povBall = ball;
  }

  function courtBallNow() {
    return courtBall;
  }

  function povBallNow() {
    return povBall;
  }

  function flyCourt(from, to, ms, lift) {
    return Stroke.animate(ms, (t) => {
      const k = Stroke.ease(t);
      ballSpin = t * Math.PI * 4;
      courtBall = {
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * k,
        lift: Math.sin(k * Math.PI) * lift,
        r: 9 + Math.sin(k * Math.PI) * 4
      };
      paint();
    });
  }

  function hopCourt(spot) {
    return Stroke.animate(280, (t) => {
      const k = Math.sin(t * Math.PI);
      const squash = 1 - k * 0.18;
      courtBall = { x: spot.x, y: spot.y, lift: k * 16, r: 11 - k * 1.5, squash };
      paint();
    });
  }

  function kickBack(from, to) {
    return Stroke.animate(460, (t) => {
      const k = Stroke.ease(t);
      ballSpin = t * Math.PI * 12;
      courtBall = {
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * k,
        lift: Math.sin(k * Math.PI) * 28,
        r: 10 + Math.sin(k * Math.PI) * 3
      };
      paint();
    });
  }

  function riseCourt(spot) {
    return Stroke.animate(560, (t) => {
      const k = Stroke.ease(t);
      ballSpin = t * Math.PI * 3;
      courtBall = {
        x: spot.x,
        y: spot.y,
        lift: 16 + k * 102,
        r: 11 + k * 5
      };
      paint();
    });
  }

  function hoverHigh(spot, lift) {
    stopHover();
    const tick = (now) => {
      if (!live) return;
      const bob = Math.sin(now / 260) * 8;
      courtBall = { x: spot.x, y: spot.y, lift: lift + bob, r: 16 };
      paint();
      hoverFrame = requestAnimationFrame(tick);
    };
    hoverFrame = requestAnimationFrame(tick);
  }

  function stopHover() {
    if (hoverFrame) cancelAnimationFrame(hoverFrame);
    hoverFrame = 0;
  }

  function followLine(path, points, ms, drop) {
    return Stroke.animate(ms, (t) => {
      const k = Stroke.ease(t);
      const spot = Stroke.pointAt(path, k);
      ballSpin = t * Math.PI * (drop ? 6 : 5);
      clear();
      Stroke.drawLine(ctx, points, BLUE, (drop ? 0.85 : 0.8) * (1 - t));
      drawBall(spot.x, spot.y + (drop ? k * 18 : 0), (drop ? 22 : 20) - k * (drop ? 10 : 9));
    });
  }

  function flyPov(from, to, ms, arc, startR, endR) {
    return Stroke.animate(ms, (t) => {
      const k = Stroke.ease(t);
      ballSpin = t * Math.PI * 4;
      povBall = {
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * arc,
        r: startR + k * (endR - startR)
      };
      paint();
    }).then(() => {
      povBall = { ...to, r: endR };
      paint();
    });
  }

  function paint() {
    clear();
    if (courtBall) drawCourtBall(courtBall);
    if (povBall) drawBall(povBall.x, povBall.y, povBall.r);
    if (stroke) Stroke.drawLine(ctx, stroke, BLUE, 1);
  }

  function drawCourtBall(ball) {
    const spot = Court.screenOf(ball.x, ball.y);
    const lift = ball.lift || 0;
    drawShadow(spot.x, spot.y + 6, (ball.r || 11) * 0.9);
    drawBall(spot.x, spot.y - lift, ball.r || 11, ball.squash);
  }

  function drawBall(x, y, radius, squash) {
    if (!ballSprite.complete || !ballSprite.naturalWidth) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ballSpin);
    const sy = squash ?? 1;
    ctx.scale(2 - sy, sy);
    ctx.drawImage(ballSprite, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  function drawShadow(x, y, radius) {
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function clear() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function sizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function reset() {
    stopHover();
    courtBall = null;
    povBall = null;
    ballSpin = 0;
    stroke = null;
    clear();
  }

  window.TennisPaint = {
    setLive,
    setStroke,
    setCourtBall,
    setPovBall,
    courtBallNow,
    povBallNow,
    flyCourt,
    hopCourt,
    kickBack,
    riseCourt,
    hoverHigh,
    stopHover,
    followLine,
    flyPov,
    paint,
    clear,
    sizeCanvas,
    reset
  };
})();
