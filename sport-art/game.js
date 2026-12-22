(() => {
  if (window.Game) return;

  const { Stroke, ActionBar, Hands, Moves, Look, Scenes, Rally, Plates, Court, Ball } = window;
  const fadeTo = (name, then) => window.SportArt.fadeTo(name, then);

  const RED = "#ff3b3b";
  const YELLOW = "#ffd23d";
  const GREEN = "#3dff7a";
  const MIN_STROKE = 60;
  const RESULT_MS = 1500;
  const CLOSE_CHANCE = 0.5;
  const RIM_CHANCE = 0.45;
  const SHOT_BLOCK = 0.55;
  const DRIBBLE_BLOCK = 0.42;
  const LOOK_BAND = 0.2;

  const PLAY = Scenes.play;
  const COURT = { left: 0.1, right: 0.9, top: 0.1, bottom: 0.9 };
  const HOOP = { x: 0.5, y: 0.056 };
  const SPOTS = courtSpots();
  const CLOSER = [
    { x: 0.42, y: 0.16 },
    { x: 0.5, y: 0.15 },
    { x: 0.58, y: 0.16 },
    { x: 0.46, y: 0.2 },
    { x: 0.54, y: 0.2 }
  ];
  const plate = document.getElementById("pov-image");
  const swap = document.getElementById("pov-swap");
  const cast = document.getElementById("pass-cast");
  const canvas = document.getElementById("shot-canvas");
  const ctx = canvas.getContext("2d");
  const result = document.getElementById("shot-result");
  const courtCaption = document.getElementById("court-caption");
  const board = document.getElementById("scoreboard");
  const youScore = document.getElementById("score-you");
  const oppScore = document.getElementById("score-them");

  let live = false;
  let busy = false;
  let mode = null;
  let situation = null;
  let view = null;
  let stroke = null;
  let lookDrag = null;
  let preset = null;
  let you = 0;
  let opp = 0;
  let resultTimer = 0;
  let passCast = [];

  window.addEventListener("resize", () => {
    if (live) sizeCanvas();
  });

  function start() {
    live = true;
    document.getElementById("court").classList.remove("is-tennis");
    document.body.classList.remove("is-tennis");
    if (window.TennisCast) TennisCast.hide();
    you = 0;
    opp = 0;
    renderScore();
    board.hidden = false;
    for (const src of [PLAY.floor, PLAY.you, PLAY.mate, PLAY.foe, PLAY.mateFront, PLAY.foeFront, "sport-art/dunk-rise.jpg", "sport-art/dunk-slam.jpg", ...Plates.images()]) {
      new Image().src = src;
    }
    nextChance();
  }

  function playing() {
    return live;
  }

  function preview(next) {
    preset = next;
  }

  function nextChance() {
    clearTimeout(resultTimer);
    situation = roll();
    showAerial();
  }

  function showAerial() {
    busy = true;
    mode = null;
    stroke = null;
    Look.stop();
    Hands.hide();
    ActionBar.hide();
    hideSwap();
    hideCast();
    canvas.classList.remove("is-live");
    const layout = placePlayers(situation);
    fadeTo("court", () => {
      hideResult();
      Court.showMatch(PLAY.floor, layout.players);
      showCourtText(aerialText());
      const arrived = layout.runner
        ? Court.runPlayer(layout.runner.id, layout.runner.from, layout.runner.to, 1200, layout.runner.thenFace)
        : Promise.resolve();
      arrived.then(() => {
        if (layout.runner) settleRunner(layout.runner);
        offerAerial();
      });
    });
  }

  function offerAerial() {
    busy = false;
    mode = "choose";
    canvas.classList.remove("is-live");
    ActionBar.offer(situation.passed ? ["shoot", "dribble"] : ["shoot", "pass", "dribble"], begin);
  }

  function begin(name) {
    mode = name;
    busy = true;
    view = name === "shoot" ? shootView() : name === "pass" ? passView() : dribbleView();
    fadeTo("shot", () => {
      hideCourtText();
      sizeCanvas();
      Rally.clear();
      showPlate(view);
      Look.start(situation.look || { x: 0, y: 0 }, name === "pass" ? { wide: true, zoom: 1.22 } : (view.look || { wide: true }));
      Hands.hold(view.hands);
      if (name === "pass") showCast();
      else hideCast();
      canvas.classList.add("is-live");
      showResult(name === "shoot" ? shootText() : name === "pass" ? passText() : dribbleText());
      busy = false;
    });
  }

  function pointerDown(event) {
    if (busy || (mode !== "shoot" && mode !== "dribble" && mode !== "pass")) return;
    if (event.clientY < innerHeight * LOOK_BAND) {
      lookDrag = { x: event.clientX, y: event.clientY, id: event.pointerId };
      return;
    }
    Look.hold(true);
    hideResult();
    stroke = [pointOf(event)];
    paint(1);
    try { canvas.setPointerCapture(event.pointerId); } catch { /* The pointer is already gone. */ }
  }

  function pointerMove(event) {
    if (lookDrag && event.pointerId === lookDrag.id) {
      Look.shift(event.clientX - lookDrag.x, event.clientY - lookDrag.y);
      lookDrag.x = event.clientX;
      lookDrag.y = event.clientY;
      return;
    }
    if (!stroke) return;
    stroke.push(pointOf(event));
    paint(1);
  }

  function pointerUp(event) {
    if (lookDrag && event.pointerId === lookDrag.id) {
      lookDrag = null;
      return;
    }
    if (!stroke) return;
    const points = stroke;
    stroke = null;
    points.push(pointOf(event));
    if (Stroke.length(points) < MIN_STROKE) {
      Rally.clear();
      Look.hold(false);
      showResult(mode === "shoot" ? shootText() : mode === "pass" ? passText() : dribbleText());
      return;
    }
    if (mode === "shoot") resolveShot(points);
    else if (mode === "pass") resolvePass(points);
    else resolveDribble(points);
  }

  function pointerCancel() {
    stroke = null;
    lookDrag = null;
    Rally.clear();
    Look.hold(false);
  }

  function resolveShot(points) {
    const box = Look.placeBox(Stroke.boxOn(plate, view.target));
    if (!Stroke.landsIn(points, box, view.slack)) {
      finish(Rally.miss(points, RED), "them", "Missed. Opp scores.");
      return;
    }
    if (situation.rim && blocked("shot")) {
      const rim = Look.place(Stroke.spotOn(plate, view.hoop.rim));
      finish(Rally.deflect(points, RED, rim, rise), "them", "Blocked! Opp scores.");
      return;
    }
    if (closeDunk()) {
      finish(playDunk(), "you", "Dunk!");
      return;
    }
    finish(Moves.shoot({ points, color: RED, hoop: view.hoop }), "you", "Scored!");
  }

  function resolvePass(points) {
    const mate = receiverOf(points);
    if (!mate) {
      finish(flyPass(points, points[points.length - 1], false), "them", "Bad pass. Opp scores.");
      return;
    }
    const foe = interceptor(mate);
    if (foe) {
      finish(flyPass(points, sightOf(foe).spot, false), "them", "Intercepted! Opp scores.");
      return;
    }
    busy = true;
    mode = null;
    canvas.classList.remove("is-live");
    flyPass(points, sightOf(mate).spot, true).then(() => {
      takeSpot(mate);
      showAerial();
    });
  }

  function resolveDribble(points) {
    const through = situation.close && Stroke.landsIn(points, Look.placeBox(Stroke.boxOn(plate, view.target)), view.slack);
    const waved = Stroke.isW(points);
    if (!through && !waved) {
      finish(Rally.miss(points, YELLOW, "dribble"), "them", "Turnover. Opp scores.");
      return;
    }
    if (situation.close && blocked("dribble")) {
      finish(Rally.deflect(points, YELLOW, points[points.length - 1], () => {}, "dribble"), "them", "Stripped! Opp scores.");
      return;
    }
    busy = true;
    mode = null;
    Rally.push(points, YELLOW).then(() => {
      situation.close = false;
      situation.closer = true;
      situation.you = stepIn(situation.you);
      situation.passed = false;
      if (situation.roster) situation.roster.you = situation.you;
      showAerial();
    });
  }

  function finish(move, side, text) {
    busy = true;
    mode = null;
    hideResult();
    move.then(() => award(side, text));
  }

  function award(side, text) {
    if (side === "you") you += 1;
    if (side === "them") opp += 1;
    renderScore();
    board.classList.add("is-flash");
    showResult(text);
    resultTimer = setTimeout(() => {
      board.classList.remove("is-flash");
      nextChance();
    }, RESULT_MS);
  }

  function roll() {
    if (preset) {
      const next = preset;
      preset = null;
      return { close: false, rim: false, closer: false, you: null, ...next };
    }
    return { close: Math.random() < CLOSE_CHANCE, rim: Math.random() < RIM_CHANCE, closer: false, passed: false, you: null };
  }

  function blocked(kind) {
    if (situation.block === true) return true;
    if (situation.block === false) return false;
    return Math.random() < (kind === "shot" ? SHOT_BLOCK : DRIBBLE_BLOCK);
  }

  function shootView() {
    return Plates.shot(situation);
  }

  function dribbleView() {
    return Plates.dribble(situation);
  }

  function aerialText() {
    if (situation.passed) return "You have the ball. Shoot or dribble.";
    if (situation.closer) return "You got past him. Shoot or dribble.";
    if (situation.close && situation.rim) return "One defender is running at you. Another is under the rim.";
    if (situation.close) return "A defender is running at you.";
    if (situation.rim) return "A defender is standing under the rim.";
    return "You have the ball. Your teammates are spread on the court.";
  }

  function shootText() {
    return situation.rim
      ? "Look around. Draw a red line to the hoop. He can block it."
      : "Look around. Draw a red line to the hoop.";
  }

  function dribbleText() {
    return situation.close
      ? "Look around. Draw a yellow W, or through his legs."
      : "Look around. Draw a yellow W.";
  }

  function passText() {
    return "Look around. Draw a green line to a teammate.";
  }

  function passView() {
    const court = Plates.shot({ ...situation, rim: false });
    return {
      image: court.image,
      hands: court.hands,
      look: { wide: true, zoom: 1.22 },
      captionTop: "16%"
    };
  }

  function showPlate(next) {
    Moves.reset();
    hideSwap();
    plate.src = next.image;
    result.style.top = next.captionTop || "62%";
  }

  function rise() {
    if (!view.jump) return;
    swap.src = view.jump;
    swap.classList.add("is-on");
  }

  function hideSwap() {
    swap.classList.remove("is-on");
  }

  function placePlayers(state) {
    if (!state.roster) state.roster = spawnRoster(state);
    state.you = state.roster.you;
    const you = state.roster.you;
    const players = [
      { id: "you", image: PLAY.you, x: you.x, y: you.y, width: 0.09, face: heading(you, HOOP) }
    ];
    for (const mate of state.roster.mates) {
      players.push({ id: mate.id, image: PLAY.mate, x: mate.x, y: mate.y, width: 0.08, face: heading(mate, HOOP), arrow: "green" });
    }
    let runner = null;
    for (const foe of state.roster.foes) {
      const start = foe.from || foe;
      players.push({ id: foe.id, image: PLAY.foe, x: start.x, y: start.y, width: 0.075, face: heading(start, foe.to || you), arrow: "red" });
      if (foe.from && foe.to) {
        runner = { id: foe.id, from: [foe.from.x, foe.from.y], to: [foe.to.x, foe.to.y], thenFace: heading(foe.to, you) };
      }
    }
    return { players, runner };
  }

  function spawnRoster(state) {
    const you = state.you || pickSpot(state.closer ? CLOSER : SPOTS);
    const mates = fillSpots(4, [you]);
    const foes = [];
    if (state.rim) foes.push({ id: "foe-rim", x: 0.5, y: 0.16 });
    if (state.close) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const from = {
        x: clamp(you.x + side * 0.26, COURT.left, COURT.right),
        y: clamp(you.y - 0.2, COURT.top, COURT.bottom)
      };
      let to = {
        x: clamp(you.x + side * 0.07, COURT.left, COURT.right),
        y: clamp(you.y - 0.05, COURT.top, COURT.bottom)
      };
      if (!apart(mates, to)) to = { x: clamp(you.x - side * 0.07, COURT.left, COURT.right), y: to.y };
      foes.push({ id: "foe-close", x: to.x, y: to.y, from, to });
    }
    while (foes.length < 5) {
      const next = pickSpot(SPOTS);
      if (apart([you, ...mates, ...foes], next)) foes.push({ id: "foe-" + foes.length, ...next });
    }
    return { you, mates, foes };
  }

  function fillSpots(count, taken) {
    const spots = [];
    while (spots.length < count) {
      const next = pickSpot(SPOTS);
      if (apart([...taken, ...spots], next)) spots.push({ id: "mate-" + spots.length, ...next });
    }
    return spots;
  }

  function settleRunner(runner) {
    const foe = situation.roster.foes.find((item) => item.id === runner.id);
    if (!foe) return;
    foe.x = runner.to[0];
    foe.y = runner.to[1];
    foe.from = null;
  }

  function receiverOf(points) {
    const end = points[points.length - 1];
    let best = null;
    let nearest = 70;
    for (const mate of situation.roster.mates) {
      const seen = sightOf(mate);
      const gap = Math.hypot(end.x - seen.spot.x, end.y - seen.spot.y);
      if (gap < nearest) {
        nearest = gap;
        best = mate;
      }
    }
    return best;
  }

  function showCast() {
    passCast = [];
    const figures = [];
    for (const mate of situation.roster.mates) figures.push({ person: mate, image: PLAY.mateFront, mate: true });
    for (const foe of situation.roster.foes) figures.push({ person: foe, image: PLAY.foeFront, mate: false });
    figures.sort((a, b) => sight(b.person).ahead - sight(a.person).ahead);
    cast.replaceChildren(...figures.map((figure) => placeFigure(figure)));
    cast.hidden = false;
  }

  function hideCast() {
    passCast = [];
    cast.replaceChildren();
    cast.hidden = true;
  }

  function placeFigure(figure) {
    const seen = sight(figure.person);
    const cover = Stroke.coverOf(plate);
    const img = document.createElement("img");
    img.src = figure.image;
    img.alt = "";
    img.style.height = seen.height * cover.h + "px";
    img.style.left = cover.x + seen.x * cover.w + "px";
    img.style.top = cover.y + seen.y * cover.h + "px";
    if (figure.mate) passCast.push({ mate: figure.person, x: seen.x, y: seen.y });
    return img;
  }

  function sightOf(person) {
    const seen = sight(person);
    const cover = Stroke.coverOf(plate);
    const raw = {
      x: cover.x + seen.x * cover.w,
      y: cover.y + (seen.y - seen.height * 0.45) * cover.h
    };
    return { ...seen, spot: Look.place(raw) };
  }

  function sight(person) {
    const you = situation.roster.you;
    const fx = HOOP.x - you.x;
    const fy = HOOP.y - you.y;
    const length = Math.hypot(fx, fy) || 1;
    const forward = { x: fx / length, y: fy / length };
    const right = { x: -forward.y, y: forward.x };
    const dx = person.x - you.x;
    const dy = person.y - you.y;
    const ahead = dx * forward.x + dy * forward.y;
    const side = dx * right.x + dy * right.y;
    const spread = clamp(side * 1.25, -0.4, 0.4);
    return {
      ahead,
      x: 0.5 + spread,
      y: ahead < 0.04 ? 0.74 : clamp(0.6 - Math.min(Math.max(ahead, 0), 0.7) * 0.22, 0.38, 0.66),
      height: ahead < 0.04 ? 0.24 : clamp(0.3 - Math.min(Math.max(ahead, 0), 0.7) * 0.16, 0.14, 0.3)
    };
  }

  function interceptor(mate) {
    const passer = situation.roster.you;
    return situation.roster.foes.find((foe) => inFront(passer, mate, foe)) || null;
  }

  function inFront(passer, mate, foe) {
    const guarded = Math.hypot(foe.x - mate.x, foe.y - mate.y) < 0.09;
    const lane = laneGap(foe, passer, mate);
    const along = alongLane(foe, passer, mate);
    return guarded || (lane < 0.055 && along > 0.12 && along < 0.92);
  }

  function laneGap(point, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const span = dx * dx + dy * dy || 1;
    const t = clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / span, 0, 1);
    return Math.hypot(point.x - (from.x + dx * t), point.y - (from.y + dy * t));
  }

  function alongLane(point, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const span = dx * dx + dy * dy || 1;
    return ((point.x - from.x) * dx + (point.y - from.y) * dy) / span;
  }

  function takeSpot(mate) {
    const roster = situation.roster;
    const previous = { id: mate.id, x: roster.you.x, y: roster.you.y };
    roster.mates = roster.mates.filter((item) => item.id !== mate.id).concat([previous]);
    roster.you = { x: mate.x, y: mate.y };
    situation.you = roster.you;
    situation.passed = true;
    situation.close = false;
    situation.closer = false;
    situation.rim = false;
  }

  function flyPass(points, target, caught) {
    const start = { x: innerWidth * 0.5, y: innerHeight * 0.78 };
    return Stroke.animate(620, (t) => {
      const k = Stroke.ease(t);
      Rally.clear();
      Stroke.drawLine(ctx, points, GREEN, 0.7 * (1 - t));
      Ball.draw(ctx, {
        x: start.x + (target.x - start.x) * k,
        y: start.y + (target.y - start.y) * k - Math.sin(k * Math.PI) * 28,
        radius: 16,
        spin: t * Math.PI * 3,
        alpha: caught ? 1 : 1 - Math.max(0, t - 0.7) / 0.3
      });
    }).then(() => Rally.clear());
  }

  function closeDunk() {
    if (!situation.you) return false;
    return situation.you.y <= 0.2 && situation.you.x >= 0.36 && situation.you.x <= 0.64;
  }

  function playDunk() {
    plate.src = "sport-art/dunk-rise.jpg";
    swap.src = "sport-art/dunk-slam.jpg";
    return wait(280).then(() => {
      swap.classList.add("is-on");
      return wait(720);
    }).then(() => {
      hideSwap();
    });
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function heading(from, to) {
    return Math.atan2(to.x - from.x, to.y - from.y) * 180 / Math.PI;
  }

  function courtSpots() {
    const spots = [];
    const lanes = [0.13, 0.24, 0.35, 0.5, 0.65, 0.76, 0.87];
    const rows = [0.12, 0.18, 0.25, 0.32, 0.39, 0.46, 0.5, 0.54, 0.61, 0.68, 0.75, 0.82, 0.88];
    for (const y of rows) {
      for (const x of lanes) {
        if (Math.hypot(x - 0.5, y - 0.056) < 0.07) continue;
        if (Math.hypot(x - 0.49, y - 0.943) < 0.07) continue;
        spots.push({ x, y });
      }
    }
    return spots;
  }

  function pickSpot(spots) {
    const spot = spots[Math.floor(Math.random() * spots.length)];
    return {
      x: clamp(spot.x + (Math.random() - 0.5) * 0.02, COURT.left, COURT.right),
      y: clamp(spot.y + (Math.random() - 0.5) * 0.016, COURT.top, COURT.bottom)
    };
  }

  function apart(points, next) {
    return points.every((point) => Math.hypot(point.x - next.x, point.y - next.y) > 0.065);
  }

  function stepIn(you) {
    if (!you) return pickSpot(CLOSER);
    return {
      x: clamp(you.x + (0.5 - you.x) * 0.32, COURT.left, COURT.right),
      y: clamp(you.y - 0.08, COURT.top, COURT.bottom)
    };
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function showCourtText(text) {
    courtCaption.textContent = text;
    courtCaption.style.top = "";
    courtCaption.classList.add("is-shown");
  }

  function hideCourtText() {
    courtCaption.classList.remove("is-shown");
  }

  function renderScore() {
    youScore.textContent = String(you);
    oppScore.textContent = String(opp);
  }

  function paint(alpha) {
    Rally.clear();
    Stroke.drawLine(ctx, stroke, mode === "shoot" ? RED : mode === "pass" ? GREEN : YELLOW, alpha);
  }

  function showResult(text) {
    result.textContent = text;
    result.classList.add("is-shown");
  }

  function hideResult() {
    result.classList.remove("is-shown");
  }

  function sizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function pointOf(event) {
    return { x: event.clientX, y: event.clientY };
  }

  function aimBox() {
    if (!view || !view.target) return null;
    return Look.placeBox(Stroke.boxOn(plate, view.target));
  }

  window.Game = { start, playing, preview, pointerDown, pointerMove, pointerUp, pointerCancel, aimBox };
})();
