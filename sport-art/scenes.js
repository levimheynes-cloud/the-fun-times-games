(() => {
  if (window.Scenes) return;

  const WHITE = "#fff";
  const GREEN = "#3dff7a";
  const YELLOW = "#ffd23d";

  const courts = {
    intro: { image: "sport-art/court-top.jpg" },
    pass: {
      image: "sport-art/court-pass.jpg",
      tone: "green",
      spots: [[0.25, 0.27], [0.5, 0.41], [0.75, 0.27]]
    },
    defense: {
      image: "sport-art/court-defense.jpg",
      tone: "red",
      spots: [[0.25, 0.27], [0.75, 0.27]],
      runner: { image: "sport-art/defender-run.png", width: 0.065, from: [0.5, 0.36], to: [0.5, 0.52], ms: 1500 }
    }
  };

  const views = {
    shot: {
      image: "sport-art/court-pov.jpg",
      target: { left: 0.474, right: 0.526, top: 0.14, bottom: 0.24 },
      slack: 14,
      color: WHITE,
      hint: "",
      captionTop: "34%",
      hands: { ball: [0.5, 0.8], radius: 0.072 },
      move: {
        hoop: {
          rim: [0.5, 0.158],
          radius: 0.0105,
          arc: 0.16,
          drop: 0.1,
          net: { image: "sport-art/net-far.png", area: [0.472, 0.158, 0.528, 0.24] }
        }
      }
    },
    pass: {
      image: "sport-art/pass-pov.jpg",
      target: { left: 0.42, right: 0.58, top: 0.22, bottom: 0.6 },
      slack: 24,
      color: GREEN,
      hint: "draw a line to your teammate",
      captionTop: "16%",
      hands: { ball: [0.5, 0.82], radius: 0.07 },
      move: { receiver: { hands: [0.491, 0.443], radius: 0.021, arc: 0.04 } }
    },
    dribble: {
      image: "sport-art/dribble-pov.jpg",
      target: { left: 0.435, right: 0.565, top: 0.65, bottom: 0.84 },
      slack: 12,
      color: YELLOW,
      hint: "Draw a line through his legs",
      captionTop: "16%",
      hands: { ball: [0.62, 0.86], radius: 0.058 },
      move: {
        bounce: { floor: [0.5, 0.835], radius: 0.026 },
        rush: { aside: 0.15, zoom: 1.4, travel: 0.08, hop: 2.5 }
      }
    },
    finish: {
      image: "sport-art/drive-pov.jpg",
      target: { left: 0.39, right: 0.58, top: 0.06, bottom: 0.36 },
      slack: 16,
      color: WHITE,
      hint: "Draw a line to the hoop",
      captionTop: "46%",
      hands: { ball: [0.5, 0.8], radius: 0.08 },
      move: {
        hoop: {
          rim: [0.484, 0.148],
          radius: 0.046,
          arc: 0.1,
          drop: 0.42,
          net: { image: "sport-art/net-close.png", area: [0.38, 0.14, 0.59, 0.52] }
        }
      }
    }
  };

  const play = {
    floor: "sport-art/court-full.jpg?v=1",
    you: "sport-art/player-you.png?v=3",
    mate: "sport-art/player-mate.png?v=3",
    foe: "sport-art/player-foe.png?v=3",
    mateFront: "sport-art/mate-front.png?v=1",
    foeFront: "sport-art/foe-front.png?v=1"
  };

  window.Scenes = { courts, views, play };
})();
