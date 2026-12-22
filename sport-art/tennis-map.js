(() => {
  if (window.TennisMap) return;

  const COURT = {
    farBase: 0.042,
    farServe: 0.244,
    net: 0.476,
    nearServe: 0.731,
    nearBase: 0.937,
    doublesLeft: 0.076,
    singlesLeft: 0.186,
    mid: 0.499,
    singlesRight: 0.808,
    doublesRight: 0.922
  };
  const FACE = { you: 180, opp: 0 };
  const YOU_SPOTS = [
    { x: 0.28, y: 0.88 }, { x: 0.40, y: 0.88 }, { x: 0.50, y: 0.88 }, { x: 0.60, y: 0.88 }, { x: 0.72, y: 0.88 },
    { x: 0.32, y: 0.80 }, { x: 0.50, y: 0.80 }, { x: 0.68, y: 0.80 },
    { x: 0.38, y: 0.74 }, { x: 0.62, y: 0.74 }
  ];
  const OPP_SPOTS = [
    { x: 0.28, y: 0.10 }, { x: 0.40, y: 0.10 }, { x: 0.50, y: 0.10 }, { x: 0.60, y: 0.10 }, { x: 0.72, y: 0.10 },
    { x: 0.32, y: 0.18 }, { x: 0.50, y: 0.18 }, { x: 0.68, y: 0.18 },
    { x: 0.38, y: 0.24 }, { x: 0.62, y: 0.24 }
  ];
  const VIEWS = {
    ground: view("sport-art/tennis-pov.jpg?v=2", 0.214, 0.214, 0.08, 0.08, 0.14, 0.86, 0.34, 0.66, 0.12, 0.175, 0),
    left: view("sport-art/tennis-pov-left.jpg?v=1", 0.167, 0.167, 0.09, 0.09, 0.18, 0.90, 0.40, 0.78, 0.11, 0.145, 0),
    right: view("sport-art/tennis-pov-right.jpg?v=1", 0.211, 0.211, 0.10, 0.10, 0.08, 0.82, 0.22, 0.58, 0.12, 0.155, 0),
    close: view("sport-art/tennis-pov-close.jpg?v=1", 0.301, 0.301, 0.22, 0.22, 0.20, 0.80, 0.34, 0.66, 0.23, 0.255, 0.09),
    jump: view("sport-art/tennis-pov-jump.jpg?v=1", 0.246, 0.246, 0.10, 0.10, 0.14, 0.86, 0.34, 0.66, 0.12, 0.155, 0),
    jumpLeft: view("sport-art/tennis-pov-jump-left.jpg?v=1", 0.46, 0.28, 0.08, 0.20, 0.10, 0.64, 0.22, 0.58, 0.12, 0.20, 0.11),
    jumpRight: view("sport-art/tennis-pov-jump-right.jpg?v=1", 0.28, 0.46, 0.20, 0.08, 0.28, 0.80, 0.40, 0.76, 0.12, 0.20, 0.14),
    jumpClose: view("sport-art/tennis-pov-jump-close.jpg?v=1", 0.261, 0.261, 0.10, 0.10, 0.18, 0.82, 0.34, 0.66, 0.12, 0.175, 0)
  };

  function view(src, tapeL, tapeR, farL, farR, left, right, oppLeft, oppRight, oppFar, oppNear, contactShift) {
    return { src, tapeL, tapeR, farL, farR, left, right, oppLeft, oppRight, oppFar, oppNear, contactShift };
  }

  function pick(spots, avoid) {
    const pool = spots.filter((spot) => !avoid || Math.hypot(spot.x - avoid.x, spot.y - avoid.y) > 0.08);
    return { ...(pool[Math.floor(Math.random() * pool.length)] || spots[0]) };
  }

  function viewOf(spot, jump) {
    const close = spot.y <= 0.77;
    if (close) return jump ? VIEWS.jumpClose : VIEWS.close;
    if (spot.x < 0.42) return jump ? VIEWS.jumpLeft : VIEWS.left;
    if (spot.x > 0.58) return jump ? VIEWS.jumpRight : VIEWS.right;
    return jump ? VIEWS.jump : VIEWS.ground;
  }

  function tapeAt(view, nx) {
    return view.tapeL + (view.tapeR - view.tapeL) * clamp(nx, 0, 1);
  }

  function farAt(view, nx) {
    return view.farL + (view.farR - view.farL) * clamp(nx, 0, 1);
  }

  function tapeScreen(image, view, clientX) {
    const box = Stroke.coverOf(image);
    const nx = (clientX - box.x) / box.w;
    return box.y + tapeAt(view, nx) * box.h;
  }

  function oppOnPov(view, opp) {
    const across = clamp((opp.x - COURT.singlesLeft) / (COURT.singlesRight - COURT.singlesLeft), 0, 1);
    const towardNet = clamp((opp.y - 0.10) / 0.14, 0, 1);
    return {
      x: view.oppLeft + across * (view.oppRight - view.oppLeft),
      y: view.oppFar + towardNet * (view.oppNear - view.oppFar)
    };
  }

  function landFromPov(image, end, jumpOrView) {
    const box = Stroke.coverOf(image);
    const nx = (end.x - box.x) / box.w;
    const ny = (end.y - box.y) / box.h;
    const view = jumpOrView && jumpOrView.tapeL != null ? jumpOrView : (jumpOrView ? VIEWS.jump : VIEWS.ground);
    const across = clamp((nx - view.left) / (view.right - view.left), -0.2, 1.2);
    const tape = tapeAt(view, nx);
    const far = farAt(view, nx);
    const depth = (tape - ny) / Math.max(0.04, tape - far);
    return {
      x: COURT.singlesLeft + across * (COURT.singlesRight - COURT.singlesLeft),
      y: COURT.net - depth * (COURT.net - COURT.farBase)
    };
  }

  function inSingles(land) {
    return land.x >= COURT.singlesLeft && land.x <= COURT.singlesRight &&
      land.y >= COURT.farBase && land.y <= COURT.net;
  }

  function inAlley(land) {
    const alley = (land.x >= COURT.doublesLeft && land.x < COURT.singlesLeft) ||
      (land.x > COURT.singlesRight && land.x <= COURT.doublesRight);
    return alley && land.y >= COURT.farBase && land.y <= COURT.net;
  }

  function tooDeep(land) {
    return land.y < COURT.farBase + 0.035;
  }

  function yourHalf(land) {
    return {
      x: clamp(land.x, COURT.singlesLeft + 0.04, COURT.singlesRight - 0.04),
      y: clamp(land.y, COURT.net + 0.08, COURT.nearBase - 0.04)
    };
  }

  function nearBall(spot, ball) {
    return {
      x: clamp(ball.x, COURT.singlesLeft + 0.03, COURT.singlesRight - 0.03),
      y: clamp(ball.y + (spot.y > COURT.net ? 0.06 : -0.06), 0.08, 0.92)
    };
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  window.TennisMap = {
    COURT,
    FACE,
    YOU_SPOTS,
    OPP_SPOTS,
    VIEWS,
    pick,
    viewOf,
    tapeAt,
    tapeScreen,
    oppOnPov,
    landFromPov,
    inSingles,
    inAlley,
    tooDeep,
    yourHalf,
    nearBall
  };
})();
