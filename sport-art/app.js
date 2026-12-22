(() => {
  const FADE_MS = 400;
  const backdrop = document.getElementById("backdrop");
  const fade = document.getElementById("fade");
  const ask = document.getElementById("ask");
  const screens = [...document.querySelectorAll("[data-screen]")];

  function show(name) {
    for (const screen of screens) screen.hidden = screen.dataset.screen !== name;
    const covered = name === "court" || name === "shot";
    backdrop.hidden = covered;
    if (covered) backdrop.pause();
    else backdrop.play().catch(() => {});
  }

  function fadeTo(name, then) {
    fade.classList.add("is-on");
    setTimeout(() => {
      show(name);
      if (then) then();
      fade.classList.remove("is-on");
    }, FADE_MS);
  }

  window.SportArt = { show, fadeTo };

  document.getElementById("play").addEventListener("click", () => show("menu"));

  let pendingSport = "basketball";

  document.querySelector('[data-sport="basketball"]').addEventListener("click", () => {
    pendingSport = "basketball";
    ask.hidden = false;
  });

  document.querySelector('[data-sport="tennis"]').addEventListener("click", () => {
    pendingSport = "tennis";
    ask.hidden = false;
  });

  document.getElementById("ask-no").addEventListener("click", () => {
    ask.hidden = true;
    if (pendingSport === "tennis") startTennisMatch();
    else if (pendingSport === "basketball" && window.Game) Game.start();
  });

  const BASKETBALL_SCRIPTS = [
    "stroke.js", "actions.js", "court.js", "ball.js", "net.js", "flight.js", "hands.js", "look.js", "moves.js", "scenes.js", "plates.js", "rally.js", "game.js", "basketball.js"
  ];
  let basketballLoading = false;

  document.getElementById("ask-yes").addEventListener("click", () => {
    if (pendingSport === "tennis") startTennisTutorial();
    else startBasketballTutorial();
  });

  const TENNIS_SCRIPTS = ["stroke.js", "court.js", "tennis-cast.js", "tennis-paint.js", "tennis-map.js", "tennis-score.js", "tennis-match.js", "tennis.js"];
  let tennisLoading = false;

  function startTennisTutorial() {
    loadTennis(() => window.Tennis.startTutorial());
  }

  function startTennisMatch() {
    loadTennis(() => window.Tennis.startMatch());
  }

  function loadTennis(then) {
    if (window.Tennis) {
      ask.hidden = true;
      then();
      return;
    }
    if (tennisLoading) return;
    tennisLoading = true;
    loadInOrder(TENNIS_SCRIPTS.map((name) => "sport-art/" + name + "?v=19")).then(
      () => {
        tennisLoading = false;
        loadTennis(then);
      },
      () => {
        tennisLoading = false;
      }
    );
  }

  function startBasketballTutorial() {
    if (window.Basketball) {
      ask.hidden = true;
      window.Basketball.startTutorial();
      return;
    }
    if (basketballLoading) return;
    basketballLoading = true;
    loadInOrder(BASKETBALL_SCRIPTS.map((name) => "sport-art/" + name)).then(
      () => {
        basketballLoading = false;
        startBasketballTutorial();
      },
      () => {
        basketballLoading = false;
      }
    );
  }

  function loadInOrder(sources) {
    return sources.reduce((chain, src) => chain.then(() => loadScript(src)), Promise.resolve());
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.addEventListener("load", resolve, { once: true });
      script.addEventListener("error", reject, { once: true });
      document.body.appendChild(script);
    });
  }
})();
