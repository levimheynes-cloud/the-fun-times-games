(() => {
  if (window.Basketball) return;

  const { Stroke, ActionBar, Court, Hands, Moves, Net, Scenes } = window;
  const fadeTo = (name, then) => window.SportArt.fadeTo(name, then);

  const INTRO = [
    { text: "Randomly, you will get chances to Either Shoot, Dribble or Pass the ball.", ms: 4500 },
    { text: "Draw a line towards the hoop", ms: 3000 }
  ];
  const MIN_STROKE = 60;
  const CHEER_MS = 2400;
  const RUNNER_DELAY_MS = 900;

  const COURTS = Scenes.courts;
  const DRILLS = Scenes.views;
  const HITS = {
    shot: (move) => perform(Moves.shoot(move), "Nice 67. Now lets practice passing!", showPassingCourt),
    pass: (move) => perform(Moves.pass(move), "Cool bro. Lets do dribbling :D", showDefenseCourt),
    dribble: (move) => perform(Moves.dribble(move), "", showFinish),
    finish: (move) => perform(Moves.shoot(move), "tutorial over! cool ikr", endTutorial)
  };

  const court = document.getElementById("court");
  const courtCaption = document.getElementById("court-caption");
  const povImage = document.getElementById("pov-image");
  const canvas = document.getElementById("shot-canvas");
  const ctx = canvas.getContext("2d");
  const result = document.getElementById("shot-result");

  let stepTimer = 0;
  let missTimer = 0;
  let cheerTimer = 0;
  let advance = null;
  let drillName = null;
  let stroke = null;
  let busy = false;

  preload();

  court.addEventListener("click", () => {
    if (!advance) return;
    const next = advance;
    advance = null;
    clearTimeout(stepTimer);
    next();
  });

  canvas.addEventListener("pointerdown", startStroke);
  canvas.addEventListener("pointermove", extendStroke);
  canvas.addEventListener("pointerup", finishStroke);
  canvas.addEventListener("pointercancel", () => {
    if (window.Game && Game.playing()) {
      Game.pointerCancel();
      return;
    }
    stroke = null;
    clearCanvas();
  });
  window.addEventListener("resize", sizeCanvas);

  function preload() {
    for (const scene of [...Object.values(COURTS), ...Object.values(DRILLS)]) new Image().src = scene.image;
    new Image().src = COURTS.defense.runner.image;
    for (const view of Object.values(DRILLS)) if (view.move.hoop) Net.load(view.move.hoop.net.image);
  }

  function startTutorial() {
    reset();
    document.getElementById("court").classList.remove("is-tennis");
    document.body.classList.remove("is-tennis");
    if (window.TennisCast) TennisCast.hide();
    Court.setScene(COURTS.intro);
    fadeTo("court", () => {
      stepTimer = setTimeout(() => showStep(0), 700);
    });
  }

  function reset() {
    clearTimeout(stepTimer);
    clearTimeout(missTimer);
    clearTimeout(cheerTimer);
    advance = null;
    drillName = null;
    stroke = null;
    busy = false;
    ActionBar.hide();
    Hands.hide();
    Moves.reset();
    courtCaption.classList.remove("is-shown");
    hideResult();
  }

  function showStep(index) {
    if (index >= INTRO.length) {
      openView("shot", () => activate("shot"));
      return;
    }
    courtCaption.textContent = INTRO[index].text;
    courtCaption.classList.add("is-shown");
    advance = () => showStep(index + 1);
    stepTimer = setTimeout(() => {
      const next = advance;
      advance = null;
      if (next) next();
    }, INTRO[index].ms);
  }

  function showCourt(scene, then) {
    fadeTo("court", () => {
      clearCanvas();
      hideResult();
      Court.setScene(scene);
      canvas.classList.remove("is-live");
      then();
    });
  }

  function showPassingCourt() {
    showCourt(COURTS.pass, () => {
      ActionBar.offer("pass", () => openView("pass", () => activate("pass")));
    });
  }

  function showDefenseCourt() {
    showCourt(COURTS.defense, () => {
      stepTimer = setTimeout(() => {
        Court.runToPlayer().then(() => {
          openView("dribble", () => ActionBar.offer("dribble", () => activate("dribble")));
        });
      }, RUNNER_DELAY_MS);
    });
  }

  function showFinish() {
    openView("finish", () => ActionBar.offer("shoot", () => activate("finish")));
  }

  function endTutorial() {
    Game.start();
  }

  function openView(name, then) {
    const view = DRILLS[name];
    advance = null;
    drillName = null;
    clearTimeout(stepTimer);
    fadeTo("shot", () => {
      courtCaption.classList.remove("is-shown");
      Moves.reset();
      povImage.src = view.image;
      result.style.top = view.captionTop;
      sizeCanvas();
      clearCanvas();
      hideResult();
      Hands.hold(view.hands);
      canvas.classList.add("is-live");
      if (then) then();
    });
  }

  function activate(name) {
    drillName = name;
    showHint();
  }

  function startStroke(event) {
    if (window.Tennis && Tennis.playing()) return;
    if (window.Game && Game.playing()) {
      Game.pointerDown(event);
      return;
    }
    if (busy || !drillName) return;
    clearTimeout(missTimer);
    showHint();
    try { canvas.setPointerCapture(event.pointerId); } catch { /* The pointer is already gone. */ }
    stroke = [pointOf(event)];
    paint(stroke, 1);
  }

  function extendStroke(event) {
    if (window.Tennis && Tennis.playing()) return;
    if (window.Game && Game.playing()) {
      Game.pointerMove(event);
      return;
    }
    if (!stroke) return;
    stroke.push(pointOf(event));
    paint(stroke, 1);
  }

  function finishStroke(event) {
    if (window.Tennis && Tennis.playing()) return;
    if (window.Game && Game.playing()) {
      Game.pointerUp(event);
      return;
    }
    if (!stroke) return;
    const points = stroke;
    const drill = DRILLS[drillName];
    stroke = null;
    points.push(pointOf(event));
    if (Stroke.length(points) < MIN_STROKE) {
      clearCanvas();
      return;
    }
    if (Stroke.isSquiggly(points)) retry(points, "Too squiggly. Try again.");
    else if (Stroke.landsIn(points, targetBox(drill), drill.slack)) HITS[drillName]({ points, color: drill.color, ...drill.move });
    else retry(points, "Missed. Try again.");
  }

  function retry(points, message) {
    paint(points, 0.45);
    showResult(message);
    missTimer = setTimeout(() => {
      clearCanvas();
      showHint();
    }, 1400);
  }

  function perform(move, cheer, then) {
    busy = true;
    drillName = null;
    hideResult();
    move.then(() => {
      if (cheer) showResult(cheer);
      cheerTimer = setTimeout(() => {
        busy = false;
        then();
      }, cheer ? CHEER_MS : 0);
    });
  }

  function paint(points, alpha) {
    clearCanvas();
    Stroke.drawLine(ctx, points, DRILLS[drillName].color, alpha);
  }

  function showHint() {
    const hint = drillName && DRILLS[drillName].hint;
    if (hint) showResult(hint);
    else hideResult();
  }

  function showResult(text) {
    result.textContent = text;
    result.classList.add("is-shown");
  }

  function hideResult() {
    result.classList.remove("is-shown");
  }

  function targetBox(view) {
    return Stroke.boxOn(povImage, view.target);
  }

  function sizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * ratio);
    canvas.height = Math.round(innerHeight * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function clearCanvas() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }

  function pointOf(event) {
    return { x: event.clientX, y: event.clientY };
  }

  window.Basketball = { startTutorial, targetBox: (name) => targetBox(DRILLS[name]) };
})();
