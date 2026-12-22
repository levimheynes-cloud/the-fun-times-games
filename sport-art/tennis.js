(() => {
  if (window.Tennis) return;

  const { Stroke, TennisCast, TennisPaint } = window;
  const fadeTo = (name, then) => window.SportArt.fadeTo(name, then);

  const MIN_STROKE = 60;
  const BOUNCE = { x: 0.58, y: 0.7 };
  const LAND = { x: 0.42, y: 0.28 };
  const SLAM_BOUNCE = { x: 0.52, y: 0.64 };
  const SLAM_LAND = { x: 0.46, y: 0.22 };
  const SPIN_BOUNCE = { x: 0.56, y: 0.68 };
  const SPIN_LAND = { x: 0.44, y: 0.26 };
  const SPIN_KICK = { x: 0.47, y: 0.35 };
  const NET_TAPE = 0.214;
  const JUMP_TAPE = 0.246;
  const INCOMING = [0.5, 0.16];
  const SLAM_INCOMING = [0.5, 0.12];
  const YOU_HIT = { x: 0.56, y: 0.82 };
  const YOU_SMASH = { x: 0.52, y: 0.74 };
  const OPP_HIT = { x: 0.5, y: 0.18 };
  const POV_SRC = "sport-art/tennis-pov.jpg?v=2";
  const JUMP_SRC = "sport-art/tennis-pov-jump.jpg?v=1";
  const POINTER = '<svg class="action-pointer" viewBox="0 0 32 32" aria-hidden="true"><path d="M14 2 H18 V16 H26 L16 30 L6 16 H14 Z" fill="currentColor"></path></svg>';

  const courtScreen = document.getElementById("court");
  const courtCaption = document.getElementById("court-caption");
  const povImage = document.getElementById("pov-image");
  const canvas = document.getElementById("shot-canvas");
  const result = document.getElementById("shot-result");
  const actions = document.getElementById("tennis-actions");

  let live = false;
  let busy = false;
  let drawing = false;
  let stroke = null;
  let stepTimer = 0;
  let missTimer = 0;
  let shot = "forehand";

  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("pointercancel", pointerCancel);
  window.addEventListener("resize", onResize);
  actions.querySelector("[data-shot='forehand']").addEventListener("click", () => pickShot("forehand", startForehand));
  actions.querySelector("[data-shot='smash']").addEventListener("click", () => pickShot("smash", startSmash));
  actions.querySelector("[data-shot='spin']").addEventListener("click", () => pickShot("spin", startSpin));

  function playing() {
    return live || (window.TennisMatch && TennisMatch.playing());
  }

  function pickShot(name, tutorialStart) {
    if (window.TennisMatch && TennisMatch.playing()) TennisMatch.choose(name);
    else tutorialStart();
  }

  function startMatch() {
    reset();
    if (window.TennisMatch) TennisMatch.start();
  }

  function startTutorial() {
    reset();
    live = true;
    busy = true;
    TennisPaint.setLive(true);
    TennisPaint.sizeCanvas();
    document.body.classList.add("is-tennis");
    courtScreen.classList.add("is-tennis");
    fadeTo("court", () => {
      showPlayers();
      showCourt("Swwwweeet! lets play tennis");
      stepTimer = setTimeout(startForehandLesson, 2400);
    });
  }

  function reset() {
    clearTimeout(stepTimer);
    clearTimeout(missTimer);
    live = false;
    busy = false;
    drawing = false;
    stroke = null;
    shot = "forehand";
    TennisPaint.setLive(false);
    TennisPaint.reset();
    hideActions();
    hideResult();
    hideCourt();
    canvas.classList.remove("is-live");
    document.getElementById("scoreboard").hidden = true;
    document.getElementById("actions").hidden = true;
    document.getElementById("hands").hidden = true;
    TennisCast.hide();
    if (window.TennisMatch) TennisMatch.reset();
  }

  function startForehandLesson() {
    showCourt("lets do forehand :D");
    stepTimer = setTimeout(opponentHit, 1800);
  }

  function opponentHit() {
    busy = true;
    hideCourt();
    canvas.classList.add("is-live");
    const splitYou = TennisCast.split("you");
    let flight = Promise.resolve();
    TennisCast.hitOpponent(() => {
      flight = TennisPaint.flyCourt(OPP_HIT, BOUNCE, 980, 54).then(() => TennisPaint.hopCourt(BOUNCE)).then(() => {
        TennisPaint.setCourtBall(BOUNCE);
        TennisPaint.paint();
        return TennisCast.prepareForehand();
      }).then(() => {
        offerShot("forehand");
      });
    }).then(() => flight);
    splitYou.catch(() => {});
  }

  function offerShot(name) {
    busy = false;
    setNextShot(name);
    actions.hidden = false;
  }

  function setNextShot(name) {
    for (const slot of actions.querySelectorAll(".action-slot")) {
      const on = slot.dataset.shot === name;
      slot.classList.toggle("is-next", on);
      const button = slot.querySelector(".action");
      button.disabled = !on;
      const pointer = slot.querySelector(".action-pointer");
      if (on && !pointer) slot.insertAdjacentHTML("afterbegin", POINTER);
      if (!on && pointer) pointer.remove();
    }
  }

  function startForehand() {
    if (busy) return;
    busy = true;
    shot = "forehand";
    hideActions();
    TennisPaint.setCourtBall(null);
    TennisPaint.setPovBall(null);
    fadeTo("shot", () => {
      hideCourt();
      TennisPaint.clear();
      povImage.src = POV_SRC;
      TennisPaint.sizeCanvas();
      canvas.classList.add("is-live");
      result.style.top = "72%";
      whenImage(povImage, POV_SRC, () => {
        TennisCast.showPov();
        TennisCast.hitOppPov();
        incomingForehand().then(() => {
          drawing = true;
          showResult("Draw a blue line over the net.");
          busy = false;
        });
      });
    });
  }

  function incomingForehand() {
    const from = Stroke.spotOn(povImage, INCOMING);
    return TennisPaint.flyPov(from, contactPoint(), 720, 28, 8, 20);
  }

  function startSlamLesson() {
    busy = true;
    hideActions();
    showCourt("Now lets practise slamming");
    stepTimer = setTimeout(slamFeed, 1800);
  }

  function slamFeed() {
    busy = true;
    hideCourt();
    canvas.classList.add("is-live");
    const splitYou = TennisCast.split("you");
    let flight = Promise.resolve();
    TennisCast.hitOpponent(() => {
      flight = TennisPaint.flyCourt(OPP_HIT, SLAM_BOUNCE, 980, 62).then(() => TennisPaint.hopCourt(SLAM_BOUNCE)).then(() => {
        return TennisPaint.riseCourt(SLAM_BOUNCE);
      }).then(() => TennisCast.jumpYou()).then(() => {
        TennisPaint.hoverHigh(SLAM_BOUNCE, 118);
        offerShot("smash");
        showCourt("The ball is up. Jump and slam it.");
      });
    }).then(() => flight);
    splitYou.catch(() => {});
  }

  function startSmash() {
    if (busy) return;
    busy = true;
    shot = "smash";
    TennisPaint.stopHover();
    hideActions();
    hideCourt();
    TennisPaint.setCourtBall(null);
    TennisPaint.setPovBall(null);
    TennisCast.jumpYou();
    fadeTo("shot", () => {
      hideCourt();
      TennisPaint.clear();
      povImage.src = JUMP_SRC;
      TennisPaint.sizeCanvas();
      canvas.classList.add("is-live");
      result.style.top = "72%";
      whenImage(povImage, JUMP_SRC, () => {
        TennisCast.showSmashPov().then(() => {
          TennisCast.hitOppPov();
          return incomingSmash();
        }).then(() => {
          drawing = true;
          showResult("Draw a blue line over the net.");
          busy = false;
        });
      });
    });
  }

  function incomingSmash() {
    const from = Stroke.spotOn(povImage, SLAM_INCOMING);
    return TennisPaint.flyPov(from, contactPoint(), 780, 46, 7, 22);
  }

  function pointerDown(event) {
    if (window.TennisMatch && TennisMatch.playing()) {
      TennisMatch.pointerDown(event);
      return;
    }
    if (!live || busy || !drawing) return;
    hideResult();
    stroke = [pointOf(event)];
    TennisPaint.setStroke(stroke);
    TennisPaint.paint();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* The pointer is already gone. */ }
  }

  function pointerMove(event) {
    if (window.TennisMatch && TennisMatch.playing()) {
      TennisMatch.pointerMove(event);
      return;
    }
    if (!stroke) return;
    stroke.push(pointOf(event));
    TennisPaint.paint();
  }

  function pointerUp(event) {
    if (window.TennisMatch && TennisMatch.playing()) {
      TennisMatch.pointerUp(event);
      return;
    }
    if (!stroke) return;
    const points = stroke;
    stroke = null;
    TennisPaint.setStroke(null);
    points.push(pointOf(event));
    if (Stroke.length(points) < MIN_STROKE) {
      TennisPaint.paint();
      retry(drawHint());
      return;
    }
    if (shot === "smash") {
      if (!smashOverNet(points)) {
        TennisPaint.paint();
        retry("Send it over the net.");
        return;
      }
      hitSmash(points);
      return;
    }
    if (!overNet(points)) {
      TennisPaint.paint();
      retry("Send it over the net.");
      return;
    }
    if (shot === "spin") hitSpin(points);
    else hitForehand(points);
  }

  function pointerCancel() {
    if (window.TennisMatch && TennisMatch.playing()) {
      TennisMatch.pointerCancel();
      return;
    }
    stroke = null;
    TennisPaint.setStroke(null);
    if (drawing) TennisPaint.paint();
  }

  function retry(message) {
    showResult(message);
    missTimer = setTimeout(() => {
      if (drawing) showResult(drawHint());
    }, 1200);
  }

  function drawHint() {
    return "Draw a blue line over the net.";
  }

  function overNet(points, tapeY) {
    const tape = tapeY ?? Stroke.spotOn(povImage, [0.5, NET_TAPE]).y;
    const start = points[0];
    const end = points[points.length - 1];
    const crossed = points.some((point) => point.y <= tape);
    return start.y > tape && crossed && end.y <= tape + 12;
  }

  function smashOverNet(points) {
    const tape = Stroke.spotOn(povImage, [0.5, JUMP_TAPE]).y;
    const ball = contactPoint();
    const start = points[0];
    const nearBall = Math.hypot(start.x - ball.x, start.y - ball.y) < 140;
    return nearBall && overNet(points, tape);
  }

  function hitForehand(points) {
    busy = true;
    drawing = false;
    canvas.classList.remove("is-live");
    const path = [contactPoint(), ...points];
    TennisCast.swingRacket().then(() => TennisPaint.followLine(path, points, 640, false)).then(() => TennisCast.finishSwing()).then(() => landReturn());
  }

  function hitSmash(points) {
    busy = true;
    drawing = false;
    canvas.classList.remove("is-live");
    const path = [contactPoint(), ...points];
    TennisCast.swingSmash().then(() => TennisPaint.followLine(path, points, 560, false)).then(() => TennisCast.finishSmash()).then(() => landSmash());
  }

  function startSpinLesson() {
    busy = true;
    hideActions();
    showCourt("Now lets practise spin");
    stepTimer = setTimeout(spinFeed, 1800);
  }

  function spinFeed() {
    busy = true;
    hideCourt();
    canvas.classList.add("is-live");
    const splitYou = TennisCast.split("you");
    let flight = Promise.resolve();
    TennisCast.hitOpponent(() => {
      flight = TennisPaint.flyCourt(OPP_HIT, SPIN_BOUNCE, 980, 54).then(() => TennisPaint.hopCourt(SPIN_BOUNCE)).then(() => {
        TennisPaint.setCourtBall(SPIN_BOUNCE);
        TennisPaint.paint();
        return TennisCast.prepareForehand();
      }).then(() => {
        offerShot("spin");
      });
    }).then(() => flight);
    splitYou.catch(() => {});
  }

  function startSpin() {
    if (busy) return;
    busy = true;
    shot = "spin";
    hideActions();
    TennisPaint.setCourtBall(null);
    TennisPaint.setPovBall(null);
    fadeTo("shot", () => {
      hideCourt();
      TennisPaint.clear();
      povImage.src = POV_SRC;
      TennisPaint.sizeCanvas();
      canvas.classList.add("is-live");
      result.style.top = "72%";
      whenImage(povImage, POV_SRC, () => {
        TennisCast.showPov();
        TennisCast.hitOppPov();
        incomingForehand().then(() => {
          drawing = true;
          showResult("Draw a blue line over the net.");
          busy = false;
        });
      });
    });
  }

  function hitSpin(points) {
    busy = true;
    drawing = false;
    canvas.classList.remove("is-live");
    const path = [contactPoint(), ...points];
    TennisCast.swingRacket().then(() => TennisPaint.followLine(path, points, 640, false)).then(() => TennisCast.finishSwing()).then(() => landSpin());
  }

  function landReturn() {
    fadeTo("court", () => {
      hideResult();
      TennisPaint.setPovBall(null);
      TennisCast.hidePov();
      showPlayers();
      TennisCast.swingYou();
      canvas.classList.add("is-live");
      TennisPaint.flyCourt(YOU_HIT, LAND, 780, 48).then(() => {
        TennisPaint.setCourtBall(LAND);
        TennisPaint.paint();
        TennisCast.recover();
        showCourt("wooooohoooooo 67");
        stepTimer = setTimeout(startSlamLesson, 2000);
      });
    });
  }

  function landSmash() {
    fadeTo("court", () => {
      hideResult();
      TennisPaint.setPovBall(null);
      TennisCast.hidePov();
      showPlayers();
      TennisCast.smashYou();
      canvas.classList.add("is-live");
      TennisPaint.flyCourt(YOU_SMASH, SLAM_LAND, 620, 22).then(() => {
        TennisPaint.setCourtBall(SLAM_LAND);
        TennisPaint.paint();
        TennisCast.recover();
        showCourt("SLAMMED it");
        stepTimer = setTimeout(startSpinLesson, 2000);
      });
    });
  }

  function landSpin() {
    fadeTo("court", () => {
      hideResult();
      TennisPaint.setPovBall(null);
      TennisCast.hidePov();
      showPlayers();
      TennisCast.swingYou();
      canvas.classList.add("is-live");
      TennisPaint.flyCourt(YOU_HIT, SPIN_LAND, 760, 42).then(() => TennisPaint.hopCourt(SPIN_LAND)).then(() => {
        return TennisPaint.kickBack(SPIN_LAND, SPIN_KICK);
      }).then(() => {
        TennisPaint.setCourtBall(SPIN_KICK);
        TennisPaint.paint();
        TennisCast.recover();
        showCourt("It kicked back");
        stepTimer = setTimeout(startMatch, 1800);
      });
    });
  }

  function showPlayers() {
    TennisCast.showCourt();
  }

  function contactPoint() {
    return TennisCast.contactPoint();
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
    if (window.TennisMatch && TennisMatch.playing()) {
      TennisMatch.onResize();
      return;
    }
    if (!live) return;
    TennisPaint.sizeCanvas();
    TennisCast.layoutPov();
    const povBall = TennisPaint.povBallNow();
    if (povBall && !TennisPaint.courtBallNow()) TennisPaint.setPovBall({ ...contactPoint(), r: povBall.r });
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

  window.Tennis = { startTutorial, startMatch, playing };
})();
