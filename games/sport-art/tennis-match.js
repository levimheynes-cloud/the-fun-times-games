(() => {
  if (window.TennisMatch) return;

  const { Stroke, TennisCast, TennisPaint, TennisMap, TennisScore } = window;
  const fadeTo = (name, then) => window.SportArt.fadeTo(name, then);

  const MIN_STROKE = 60;
  const RETURN = { forehand: 0.74, spin: 0.52, smash: 0.16 };

  const courtScreen = document.getElementById("court");
  const courtCaption = document.getElementById("court-caption");
  const povImage = document.getElementById("pov-image");
  const canvas = document.getElementById("shot-canvas");
  const result = document.getElementById("shot-result");
  const actions = document.getElementById("tennis-actions");
  const board = document.getElementById("scoreboard");
  const youScore = document.getElementById("score-you");
  const oppScore = document.getElementById("score-them");

  let live = false;
  let busy = false;
  let drawing = false;
  let stroke = null;
  let missTimer = 0;
  let shot = "forehand";
  let highBall = false;
  let score = TennisScore.create();
  let youPos = { x: 0.5, y: 0.86 };
  let oppPos = { x: 0.5, y: 0.15 };
  let bounce = { x: 0.56, y: 0.7 };
  let povView = TennisMap.VIEWS.ground;

  function playing() {
    return live;
  }

  function start() {
    reset();
    live = true;
    busy = true;
    TennisPaint.setLive(true);
    TennisPaint.sizeCanvas();
    document.body.classList.add("is-tennis");
    courtScreen.classList.add("is-tennis", "is-match");
    score = TennisScore.create();
    renderScore();
    board.hidden = false;
    youPos = TennisMap.pick(TennisMap.YOU_SPOTS);
    oppPos = TennisMap.pick(TennisMap.OPP_SPOTS);
    fadeTo("court", () => {
      TennisCast.showCourt(youPos, oppPos);
      showCourt("Opponent serves.");
      setTimeout(serve, 1400);
    });
  }

  function reset() {
    clearTimeout(missTimer);
    live = false;
    busy = false;
    drawing = false;
    stroke = null;
    highBall = false;
    TennisPaint.stopHover();
    hideActions();
    hideResult();
    hideCourt();
    canvas.classList.remove("is-live");
    courtScreen.classList.remove("is-match");
  }

  function serve() {
    if (!live) return;
    busy = true;
    hideActions();
    hideCourt();
    youPos = TennisMap.pick(TennisMap.YOU_SPOTS, youPos);
    oppPos = TennisMap.pick(TennisMap.OPP_SPOTS, oppPos);
    TennisCast.showCourt(youPos, oppPos);
    bounce = TennisMap.yourHalf(TennisMap.pick(TennisMap.YOU_SPOTS));
    bounce.y = Math.min(0.86, Math.max(0.62, bounce.y - 0.04));
    highBall = Math.random() < 0.42;
    canvas.classList.add("is-live");
    TennisCast.split("you");
    let flight = Promise.resolve();
    TennisCast.hitOpponent(() => {
      flight = TennisPaint.flyCourt(oppPos, bounce, 980, highBall ? 70 : 48).then(() => TennisPaint.hopCourt(bounce)).then(() => {
        if (!highBall) return null;
        return TennisPaint.riseCourt(bounce).then(() => TennisPaint.hoverHigh(bounce, 112));
      }).then(() => TennisCast.runTo("you", TennisMap.nearBall(youPos, bounce))).then(() => {
        youPos = TennisCast.spotOf("you");
        TennisPaint.setCourtBall(highBall ? { ...bounce, lift: 112, r: 16 } : bounce);
        TennisPaint.paint();
        offerShots();
        showCourt(highBall ? "High bounce. Forehand, spin, or slam." : "Forehand or spin. A slam needs a high bounce.");
      });
    }).then(() => flight);
  }

  function offerShots() {
    busy = false;
    for (const slot of actions.querySelectorAll(".action-slot")) {
      slot.classList.remove("is-next");
      slot.querySelector(".action").disabled = false;
      const pointer = slot.querySelector(".action-pointer");
      if (pointer) pointer.remove();
    }
    actions.hidden = false;
  }

  function choose(name) {
    if (!live || busy) return;
    if (name === "smash" && !highBall) {
      busy = true;
      hideActions();
      TennisPaint.stopHover();
      showCourt("Too low to slam.");
      award("opp", "Opponent scores.");
      return;
    }
    busy = true;
    shot = name;
    hideActions();
    hideCourt();
    TennisPaint.stopHover();
    TennisPaint.setCourtBall(null);
    TennisPaint.setPovBall(null);
    if (name === "smash") TennisCast.jumpYou();
    fadeTo("shot", () => {
      hideCourt();
      TennisPaint.clear();
      povView = TennisMap.viewOf(youPos, name === "smash");
      const src = povView.src;
      povImage.src = src;
      TennisPaint.sizeCanvas();
      canvas.classList.add("is-live");
      result.style.top = "72%";
      whenImage(povImage, src, () => {
        const ready = name === "smash" ? TennisCast.showSmashPov(povView, oppPos) : Promise.resolve(TennisCast.showPov(povView, oppPos));
        ready.then(() => {
          TennisCast.hitOppPov();
          return incoming(name === "smash");
        }).then(() => {
          drawing = true;
          showResult("Draw a blue line over the net.");
          busy = false;
        });
      });
    });
  }

  function incoming(jump) {
    const from = TennisCast.oppBallSpot();
    return TennisPaint.flyPov(from, TennisCast.contactPoint(), jump ? 780 : 720, jump ? 46 : 28, jump ? 7 : 8, jump ? 22 : 20);
  }

  function pointerDown(event) {
    if (!live || busy || !drawing) return;
    hideResult();
    stroke = [pointOf(event)];
    TennisPaint.setStroke(stroke);
    TennisPaint.paint();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* The pointer is already gone. */ }
  }

  function pointerMove(event) {
    if (!stroke) return;
    stroke.push(pointOf(event));
    TennisPaint.paint();
  }

  function pointerUp(event) {
    if (!stroke) return;
    const points = stroke;
    stroke = null;
    TennisPaint.setStroke(null);
    points.push(pointOf(event));
    if (Stroke.length(points) < MIN_STROKE || !sentOver(points)) {
      TennisPaint.paint();
      retry("Send it over the net.");
      return;
    }
    hitShot(points);
  }

  function pointerCancel() {
    stroke = null;
    TennisPaint.setStroke(null);
    if (drawing) TennisPaint.paint();
  }

  function sentOver(points) {
    if (shot === "smash") {
      const ball = TennisCast.contactPoint();
      const nearBall = Math.hypot(points[0].x - ball.x, points[0].y - ball.y) < 140;
      return nearBall && overNet(points);
    }
    return overNet(points);
  }

  function overNet(points) {
    const start = points[0];
    const end = points[points.length - 1];
    const startTape = TennisMap.tapeScreen(povImage, povView, start.x);
    const endTape = TennisMap.tapeScreen(povImage, povView, end.x);
    const crossed = points.some((point) => point.y <= TennisMap.tapeScreen(povImage, povView, point.x));
    return start.y > startTape && crossed && end.y <= endTape + 12;
  }

  function retry(message) {
    showResult(message);
    missTimer = setTimeout(() => {
      if (drawing) showResult("Draw a blue line over the net.");
    }, 1200);
  }

  function hitShot(points) {
    busy = true;
    drawing = false;
    canvas.classList.remove("is-live");
    const path = [TennisCast.contactPoint(), ...points];
    const land = TennisMap.landFromPov(povImage, points[points.length - 1], povView);
    const swing = shot === "smash" ? TennisCast.swingSmash() : TennisCast.swingRacket();
    const finish = shot === "smash" ? TennisCast.finishSmash : TennisCast.finishSwing;
    swing.then(() => TennisPaint.followLine(path, points, shot === "smash" ? 560 : 640, false)).then(() => finish()).then(() => {
      resolveLand(land);
    });
  }

  function resolveLand(land) {
    fadeTo("court", () => {
      hideResult();
      TennisPaint.setPovBall(null);
      TennisCast.hidePov();
      TennisCast.showCourt(youPos, oppPos);
      if (shot === "smash") TennisCast.smashYou();
      else TennisCast.swingYou();
      canvas.classList.add("is-live");
      TennisPaint.flyCourt(youPos, land, shot === "smash" ? 620 : 780, shot === "smash" ? 22 : 46).then(() => {
        TennisPaint.setCourtBall(land);
        TennisPaint.paint();
        if (TennisMap.inAlley(land)) {
          award("opp", "Doubles alley. Opponent scores.");
          return;
        }
        if (!TennisMap.inSingles(land) || (shot === "spin" && TennisMap.tooDeep(land))) {
          award("opp", shot === "spin" && TennisMap.tooDeep(land) ? "Spin went long. Opponent scores." : "Out. Opponent scores.");
          return;
        }
        afterBounce(land);
      });
    });
  }

  function afterBounce(land) {
    const hop = shot === "spin"
      ? TennisPaint.hopCourt(land).then(() => TennisPaint.kickBack(land, { x: land.x + 0.02, y: Math.min(TennisMap.COURT.net - 0.02, land.y + 0.08) }))
      : TennisPaint.hopCourt(land);
    hop.then(() => TennisCast.runTo("opp", TennisMap.nearBall(oppPos, land))).then(() => {
      oppPos = TennisCast.spotOf("opp");
      if (Math.random() > returnChance(land)) {
        award("you", "Opponent missed. Your point.");
        return;
      }
      opponentReturn();
    });
  }

  function returnChance(land) {
    let chance = RETURN[shot] ?? RETURN.forehand;
    if (shot !== "spin") {
      const dist = Math.hypot(land.x - oppPos.x, land.y - oppPos.y);
      chance -= Math.min(0.42, dist * 0.95);
    }
    return Math.max(0.06, Math.min(0.9, chance));
  }

  function opponentReturn() {
    busy = true;
    hideCourt();
    bounce = TennisMap.yourHalf({
      x: 0.28 + Math.random() * 0.44,
      y: 0.64 + Math.random() * 0.2
    });
    highBall = Math.random() < 0.38;
    TennisCast.split("you");
    let flight = Promise.resolve();
    TennisCast.hitOpponent(() => {
      flight = TennisPaint.flyCourt(oppPos, bounce, 920, highBall ? 68 : 46).then(() => TennisPaint.hopCourt(bounce)).then(() => {
        if (!highBall) return null;
        return TennisPaint.riseCourt(bounce).then(() => TennisPaint.hoverHigh(bounce, 108));
      }).then(() => TennisCast.runTo("you", TennisMap.nearBall(youPos, bounce))).then(() => {
        youPos = TennisCast.spotOf("you");
        TennisPaint.setCourtBall(highBall ? { ...bounce, lift: 108, r: 16 } : bounce);
        TennisPaint.paint();
        offerShots();
        showCourt(highBall ? "High bounce. Forehand, spin, or slam." : "Forehand or spin. A slam needs a high bounce.");
      });
    }).then(() => flight);
  }

  function award(who, text) {
    busy = true;
    hideActions();
    TennisPaint.stopHover();
    score = TennisScore.point(score, who);
    renderScore();
    board.classList.remove("is-flash");
    void board.offsetWidth;
    board.classList.add("is-flash");
    const game = score.gameWon ? (score.gameWon === "you" ? " Game." : " Opponent game.") : "";
    showCourt(text + game);
    setTimeout(serve, 1800);
  }

  function renderScore() {
    const deuce = TennisScore.deuce(score);
    youScore.textContent = deuce ? "40" : TennisScore.label(score, "you");
    oppScore.textContent = deuce ? "40" : TennisScore.label(score, "opp");
  }

  function showCourt(text) {
    courtCaption.textContent = text;
    courtCaption.classList.add("is-shown");
  }

  function hideCourt() {
    courtCaption.classList.remove("is-shown");
  }

  function showResult(text) {
    result.textContent = text;
    result.style.top = "72%";
    result.classList.add("is-shown");
  }

  function hideResult() {
    result.classList.remove("is-shown");
  }

  function hideActions() {
    actions.hidden = true;
  }

  function onResize() {
    if (!live) return;
    TennisPaint.sizeCanvas();
    TennisCast.layoutPov();
    const povBall = TennisPaint.povBallNow();
    if (povBall && !TennisPaint.courtBallNow()) TennisPaint.setPovBall({ ...TennisCast.contactPoint(), r: povBall.r });
    TennisPaint.paint();
  }

  function whenImage(image, src, then) {
    if (image.getAttribute("src") === src && image.complete && image.naturalWidth) {
      then();
      return;
    }
    image.addEventListener("load", then, { once: true });
  }

  function pointOf(event) {
    return { x: event.clientX, y: event.clientY };
  }

  window.TennisMatch = { start, reset, playing, pointerDown, pointerMove, pointerUp, pointerCancel, onResize, choose };
})();
