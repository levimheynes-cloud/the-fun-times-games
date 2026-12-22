(() => {
  if (window.TennisCast) return;

  const { Court, Stroke } = window;
  const YOU = {
    ready: "sport-art/tennis-you-ready.png?v=2",
    split: "sport-art/tennis-you-split.png?v=2",
    turn: "sport-art/tennis-you-turn.png?v=2",
    contact: "sport-art/tennis-you-contact.png?v=2",
    follow: "sport-art/tennis-you-follow.png?v=2",
    jump: "sport-art/tennis-you-jump.png?v=2",
    smash: "sport-art/tennis-you-smash.png?v=1"
  };
  const OPP = {
    ready: "sport-art/tennis-opp-ready.png?v=2",
    split: "sport-art/tennis-opp-split.png?v=2",
    hit: "sport-art/tennis-opp-hit.png?v=2"
  };
  const OPP_POV = {
    ready: "sport-art/tennis-opp-pov-ready.png?v=2",
    split: "sport-art/tennis-opp-pov-split.png?v=2",
    hit: "sport-art/tennis-opp-pov-hit.png?v=2"
  };
  const RACKET = {
    ready: "sport-art/tennis-racket-ready.png?v=2",
    back: "sport-art/tennis-racket-back.png?v=2",
    drop: "sport-art/tennis-racket-drop.png?v=2",
    contact: "sport-art/tennis-racket-contact.png?v=2",
    follow: "sport-art/tennis-racket-follow.png?v=2",
    smashReady: "sport-art/tennis-racket-smash-ready.png?v=1",
    smashContact: "sport-art/tennis-racket-smash-contact.png?v=1",
    smashFollow: "sport-art/tennis-racket-smash-follow.png?v=1"
  };
  const CONTACT = [0.611, 0.259];
  const SMASH_SHIFT = 0.112;
  const SMASH_CONTACT = [0.556, 0.29];
  const COURT = "sport-art/tennis-court.jpg";
  const FACE = { you: 180, opp: 0 };
  const PLAYERS = [
    { id: "you", image: YOU.ready, x: 0.5, y: 0.86, width: 0.2, face: FACE.you },
    { id: "opp", image: OPP.ready, x: 0.5, y: 0.15, width: 0.17, face: FACE.opp }
  ];
  const POV_LAYOUT = {
    ground: { height: 0.168 },
    jump: { height: 0.112 }
  };
  const POV_PLATES = [
    "sport-art/tennis-pov.jpg?v=2",
    "sport-art/tennis-pov-left.jpg?v=1",
    "sport-art/tennis-pov-right.jpg?v=1",
    "sport-art/tennis-pov-close.jpg?v=1",
    "sport-art/tennis-pov-jump.jpg?v=1",
    "sport-art/tennis-pov-jump-left.jpg?v=1",
    "sport-art/tennis-pov-jump-right.jpg?v=1",
    "sport-art/tennis-pov-jump-close.jpg?v=1"
  ];

  const markers = document.getElementById("markers");
  const plate = document.getElementById("pov-image");
  const stage = document.getElementById("tennis-stage");
  const oppPov = document.getElementById("tennis-opp-pov");
  const racket = document.getElementById("tennis-racket");
  const shot = document.getElementById("shot");
  let view = "ground";
  let povView = null;
  let povOpp = { x: 0.5, y: 0.15 };

  for (const src of [...Object.values(YOU), ...Object.values(OPP), ...Object.values(OPP_POV), ...Object.values(RACKET), ...POV_PLATES]) {
    new Image().src = src;
  }

  window.addEventListener("resize", layoutPov);
  plate.addEventListener("load", layoutPov);

  function showCourt(you, opp) {
    const players = PLAYERS.map((player) => {
      const spot = player.id === "you" ? you : opp;
      return spot ? { ...player, x: spot.x, y: spot.y } : player;
    });
    Court.showMatch(COURT, players);
    dressCourt();
    faceReady();
    idle(true);
  }

  function faceReady() {
    face("you", FACE.you);
    face("opp", FACE.opp);
  }

  function face(id, degrees) {
    const turn = markers.querySelector(`[data-id="${id}"] .player-turn`);
    if (turn) turn.style.transform = `rotate(${degrees}deg)`;
  }

  function spotOf(id) {
    const node = markers.querySelector(`[data-id="${id}"]`);
    if (!node) return { x: 0.5, y: id === "you" ? 0.86 : 0.15 };
    return {
      x: parseFloat(node.style.left) / 100,
      y: parseFloat(node.style.top) / 100
    };
  }

  function runTo(id, to) {
    const from = spotOf(id);
    const node = markers.querySelector(`[data-id="${id}"]`);
    if (node) node.classList.remove("is-idle");
    return Court.runPlayer(id, [from.x, from.y], [to.x, to.y], 1200, FACE[id]).then(() => {
      if (node) node.classList.add("is-idle");
    });
  }

  function dressCourt() {
    for (const node of markers.querySelectorAll(".player")) {
      node.classList.add("tennis-player");
      if (!node.querySelector(".player-shadow")) {
        const shadow = document.createElement("span");
        shadow.className = "player-shadow";
        node.prepend(shadow);
      }
    }
  }

  function idle(on) {
    for (const node of markers.querySelectorAll(".tennis-player")) {
      node.classList.toggle("is-idle", on);
      node.classList.remove("is-splitting", "is-hitting", "is-jumping");
    }
    if (stage && !stage.hidden) oppPov.classList.toggle("is-idle", on);
  }

  function pose(id, name) {
    const pack = id === "you" ? YOU : OPP;
    const node = markers.querySelector(`[data-id="${id}"]`);
    const img = node && node.querySelector("img");
    if (img && pack[name]) img.src = pack[name];
    if (id === "you" && node) {
      const width = name === "jump" ? 0.17 : name === "smash" ? 0.24 : 0.2;
      node.style.width = `${width * 100}%`;
    }
  }

  function split(id) {
    const node = markers.querySelector(`[data-id="${id}"]`);
    if (!node) return wait(0);
    pose(id, "split");
    node.classList.remove("is-idle");
    node.classList.add("is-splitting");
    return wait(320).then(() => {
      node.classList.remove("is-splitting");
      pose(id, "ready");
      node.classList.add("is-idle");
    });
  }

  function hitOpponent(onContact) {
    const node = markers.querySelector('[data-id="opp"]');
    if (node) {
      node.classList.remove("is-idle");
      node.classList.add("is-hitting");
    }
    pose("opp", "split");
    return wait(200).then(() => {
      pose("opp", "hit");
      if (onContact) onContact();
      return wait(340);
    }).then(() => {
      if (node) node.classList.remove("is-hitting");
      pose("opp", "ready");
      if (node) node.classList.add("is-idle");
    });
  }

  function prepareForehand() {
    const node = markers.querySelector('[data-id="you"]');
    if (node) node.classList.remove("is-idle");
    pose("you", "turn");
    return wait(240);
  }

  function jumpYou() {
    const node = markers.querySelector('[data-id="you"]');
    if (node) {
      node.classList.remove("is-idle", "is-splitting");
      node.classList.add("is-jumping");
    }
    pose("you", "jump");
    return wait(420);
  }

  function swingYou() {
    const node = markers.querySelector('[data-id="you"]');
    if (node) {
      node.classList.remove("is-idle");
      node.classList.add("is-hitting");
    }
    pose("you", "contact");
    return wait(150).then(() => {
      pose("you", "follow");
      return wait(280);
    }).then(() => {
      if (node) node.classList.remove("is-hitting");
    });
  }

  function smashYou() {
    const node = markers.querySelector('[data-id="you"]');
    if (node) {
      node.classList.remove("is-idle", "is-jumping");
      node.classList.add("is-hitting");
    }
    pose("you", "smash");
    return wait(220).then(() => {
      if (node) node.classList.remove("is-hitting");
    });
  }

  function recover() {
    pose("you", "ready");
    pose("opp", "ready");
    faceReady();
    idle(true);
  }

  function currentView() {
    if (povView) return povView;
    const views = window.TennisMap && TennisMap.VIEWS;
    if (!views) return null;
    return view === "jump" ? views.jump : views.ground;
  }

  function showPov(nextView, opp) {
    view = "ground";
    povView = nextView || currentView();
    if (opp) povOpp = opp;
    shot.classList.add("is-tennis");
    shot.classList.remove("is-jumping");
    stage.hidden = false;
    racket.hidden = false;
    setOppPov("ready");
    setRacket("ready");
    oppPov.classList.add("is-idle");
    racket.classList.add("is-idle");
    layoutPov();
  }

  function showSmashPov(nextView, opp) {
    view = "jump";
    povView = nextView || currentView();
    if (opp) povOpp = opp;
    shot.classList.add("is-tennis", "is-jumping");
    stage.hidden = false;
    racket.hidden = false;
    setOppPov("ready");
    setRacket("smashReady");
    oppPov.classList.add("is-idle");
    racket.classList.remove("is-idle");
    racket.classList.add("is-trophy", "is-smash");
    layoutPov();
    return wait(460).then(() => {
      shot.classList.remove("is-jumping");
    });
  }

  function hidePov() {
    view = "ground";
    povView = null;
    stage.hidden = true;
    racket.hidden = true;
    oppPov.classList.remove("is-idle", "is-hitting");
    racket.classList.remove("is-idle", "is-swinging", "is-trophy", "is-smash");
    racket.style.transform = "";
    racket.style.removeProperty("--smash-shift");
    racket.style.removeProperty("--pov-shift");
    shot.classList.remove("is-tennis", "is-jumping");
  }

  function hide() {
    hidePov();
    idle(false);
    document.body.classList.remove("is-tennis");
  }

  function setOppPov(name) {
    const img = oppPov.querySelector("img");
    if (img && OPP_POV[name]) img.src = OPP_POV[name];
  }

  function setRacket(name) {
    if (RACKET[name]) racket.src = RACKET[name];
    racket.dataset.pose = name;
  }

  function hitOppPov() {
    oppPov.classList.remove("is-idle");
    oppPov.classList.add("is-hitting");
    setOppPov("split");
    return wait(160).then(() => {
      setOppPov("hit");
      return wait(180);
    }).then(() => {
      setOppPov("ready");
      oppPov.classList.remove("is-hitting");
      oppPov.classList.add("is-idle");
    });
  }

  function swingRacket() {
    racket.classList.remove("is-idle", "is-trophy");
    racket.classList.add("is-swinging");
    setRacket("back");
    return wait(220).then(() => {
      setRacket("drop");
      return wait(150);
    }).then(() => {
      setRacket("contact");
      return wait(180);
    });
  }

  function finishSwing() {
    setRacket("follow");
    return wait(320).then(() => {
      setRacket("ready");
      racket.classList.remove("is-swinging");
      racket.classList.add("is-idle");
    });
  }

  function swingSmash() {
    racket.classList.remove("is-idle", "is-trophy");
    racket.classList.add("is-swinging");
    setRacket("smashReady");
    return wait(140).then(() => {
      setRacket("smashContact");
      return wait(180);
    });
  }

  function finishSmash() {
    setRacket("smashFollow");
    return wait(340).then(() => {
      setRacket("smashReady");
      racket.classList.remove("is-swinging");
      racket.classList.add("is-trophy");
    });
  }

  function contactPoint() {
    const base = view === "jump" ? SMASH_CONTACT : CONTACT;
    const extra = (currentView() && currentView().contactShift) || 0;
    return Stroke.spotOn(plate, [base[0], base[1] + extra]);
  }

  function oppBallSpot() {
    const layout = currentView();
    if (!layout || !window.TennisMap) return Stroke.spotOn(plate, view === "jump" ? [0.5, 0.12] : [0.5, 0.16]);
    const spot = TennisMap.oppOnPov(layout, povOpp);
    return Stroke.spotOn(plate, [spot.x, Math.max(0.08, spot.y - 0.03)]);
  }

  function layoutPov() {
    if (stage.hidden) return;
    const box = Stroke.coverOf(plate);
    const layout = POV_LAYOUT[view] || POV_LAYOUT.ground;
    const plateView = currentView();
    const oppSpot = plateView && window.TennisMap ? TennisMap.oppOnPov(plateView, povOpp) : { x: 0.5, y: view === "jump" ? 0.146 : 0.188 };
    oppPov.style.height = `${box.h * layout.height}px`;
    oppPov.style.left = `${box.x + box.w * oppSpot.x}px`;
    oppPov.style.top = `${box.y + box.h * oppSpot.y}px`;
    const extra = (plateView && plateView.contactShift) || 0;
    const shift = (view === "jump" ? SMASH_SHIFT : 0) + extra;
    const shiftPx = `${box.h * shift}px`;
    racket.style.setProperty("--pov-shift", shiftPx);
    racket.style.setProperty("--smash-shift", shiftPx);
    if (shift) racket.style.transform = `translateY(${shiftPx})`;
    else {
      racket.style.transform = "";
    }
  }

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  window.TennisCast = {
    showCourt,
    pose,
    split,
    hitOpponent,
    prepareForehand,
    jumpYou,
    swingYou,
    smashYou,
    recover,
    showPov,
    showSmashPov,
    hidePov,
    hide,
    hitOppPov,
    swingRacket,
    finishSwing,
    swingSmash,
    finishSmash,
    contactPoint,
    oppBallSpot,
    layoutPov,
    idle,
    faceReady,
    spotOf,
    runTo
  };
})();
