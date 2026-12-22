(() => {
  if (window.Hands) return;

  const { Stroke } = window;

  const POSES = {
    hold: "sport-art/hands-hold.png",
    shoot: "sport-art/hands-shoot.png",
    pass: "sport-art/hands-pass.png",
    dribble: "sport-art/hands-dribble.png"
  };
  const HELD_BALL = { x: 0.508, y: 0.389, radius: 0.1165 };
  const SPRITE_RATIO = 527 / 996;
  const RAISE_MS = 380;
  const WIND_UP_MS = 150;
  const RUN_STRIDES = 8;

  const MOVES = {
    shoot: {
      windUp: "translateY(7%) scale(0.97)",
      follow: [
        { transform: "translateY(7%) scale(0.97)" },
        { transform: "translateY(-14%) scale(0.94)", offset: 0.18 },
        { transform: "translateY(-14%) scale(0.94)", offset: 0.7 },
        { transform: "translateY(90%) scale(0.94)" }
      ],
      ms: 1500
    },
    pass: {
      windUp: "translateY(5%) scale(1.05)",
      follow: [
        { transform: "translateY(5%) scale(1.05)" },
        { transform: "translateY(-6%) scale(0.86)", offset: 0.2 },
        { transform: "translateY(-6%) scale(0.86)", offset: 0.6 },
        { transform: "translateY(90%) scale(0.86)" }
      ],
      ms: 1300
    },
    dribble: {
      windUp: "translateY(-5%)",
      follow: [{ transform: "translateY(-5%)" }, { transform: "translateY(9%)" }],
      ms: 260
    }
  };

  const hands = document.getElementById("hands");
  const plate = document.getElementById("pov-image");
  let grip = null;
  let motion = null;

  for (const src of Object.values(POSES)) new Image().src = src;
  window.addEventListener("resize", layout);
  plate.addEventListener("load", layout);

  function hold(placement) {
    grip = placement;
    hands.src = POSES.hold;
    hands.hidden = false;
    layout();
    play([{ transform: "translateY(45%)" }, { transform: "none" }], RAISE_MS, "ease-out");
  }

  function hide() {
    if (motion) motion.cancel();
    motion = null;
    grip = null;
    hands.hidden = true;
  }

  function layout() {
    if (!grip) return;
    const cover = Stroke.coverOf(plate);
    const ball = Stroke.spotOn(plate, grip.ball);
    const width = (grip.radius * cover.w) / HELD_BALL.radius;
    hands.style.width = `${width}px`;
    hands.style.left = `${ball.x - HELD_BALL.x * width}px`;
    hands.style.top = `${ball.y - HELD_BALL.y * width * SPRITE_RATIO}px`;
  }

  function release(kind) {
    const move = MOVES[kind];
    return new Promise((resolve) => {
      play([{ transform: "none" }, { transform: move.windUp }], WIND_UP_MS, "ease-in").then((done) => {
        if (!done) return;
        const spot = ballSpot();
        hands.src = POSES[kind];
        play(move.follow, move.ms, "ease-out");
        resolve(spot);
      });
    });
  }

  function run(ms) {
    const strides = [];
    for (let step = 0; step <= RUN_STRIDES; step += 1) {
      const sink = 9 + (step / RUN_STRIDES) ** 2 * 60;
      const lift = step % 2 ? 5 : 0;
      strides.push({ transform: `translateY(${sink + lift}%) rotate(${step % 2 ? -2 : 2}deg)` });
    }
    play(strides, ms, "linear");
  }

  function ballSpot() {
    const box = hands.getBoundingClientRect();
    return {
      x: box.left + HELD_BALL.x * box.width,
      y: box.top + HELD_BALL.y * box.height,
      radius: HELD_BALL.radius * box.width
    };
  }

  function play(frames, ms, easing) {
    if (motion) motion.cancel();
    motion = hands.animate(frames, { duration: ms, easing, fill: "forwards" });
    return motion.finished.then(() => true, () => false);
  }

  window.Hands = { hold, hide, release, run };
})();
