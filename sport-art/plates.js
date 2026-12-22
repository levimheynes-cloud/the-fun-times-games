(() => {
  if (window.Plates) return;

  const FAR_HANDS = { ball: [0.5, 0.8], radius: 0.072 };
  const CLOSE_HANDS = { ball: [0.5, 0.82], radius: 0.078 };
  const DRIBBLE_HANDS = { ball: [0.5, 0.86], radius: 0.06 };
  const FAR_LOOK = { wide: true, zoom: 1.08 };
  const WING_LOOK = { wide: true, zoom: 1.04 };
  const CORNER_LOOK = { wide: true, zoom: 1.0 };
  const CLOSE_LOOK = { wide: true, zoom: 1.02 };
  const LEGS = { left: 0.41, right: 0.60, top: 0.56, bottom: 0.86 };

  function hoop(rim, radius, net, close) {
    return {
      rim,
      radius,
      arc: close ? 0.09 : 0.14,
      drop: close ? 0.3 : 0.12,
      net: {
        image: close ? "sport-art/net-close.png" : "sport-art/net-far.png",
        area: net
      }
    };
  }

  function shot(image, target, spec, jump) {
    return {
      image,
      target,
      slack: spec.close ? 20 : 18,
      captionTop: spec.close ? "64%" : (spec.rim ? "78%" : "58%"),
      hands: spec.close ? CLOSE_HANDS : FAR_HANDS,
      hoop: spec.hoop,
      jump,
      look: spec.close ? CLOSE_LOOK : (spec.corner ? CORNER_LOOK : (spec.wing ? WING_LOOK : FAR_LOOK))
    };
  }

  function pressure(image, target, wing) {
    return {
      image,
      target,
      slack: 16,
      captionTop: "16%",
      hands: DRIBBLE_HANDS,
      look: wing ? WING_LOOK : FAR_LOOK
    };
  }

  const farMid = hoop([0.498, 0.167], 0.015, [0.47, 0.15, 0.53, 0.28], false);
  const farLeft = hoop([0.648, 0.149], 0.022, [0.615, 0.145, 0.685, 0.26], false);
  const farRight = hoop([0.326, 0.169], 0.018, [0.295, 0.155, 0.355, 0.28], false);
  const farLeftRim = hoop([0.690, 0.181], 0.024, [0.655, 0.17, 0.73, 0.30], false);
  const farRightRim = hoop([0.296, 0.161], 0.022, [0.26, 0.15, 0.335, 0.28], false);
  const closeMid = hoop([0.490, 0.120], 0.09, [0.40, 0.12, 0.58, 0.42], true);
  const closeLeft = hoop([0.590, 0.230], 0.08, [0.51, 0.20, 0.67, 0.44], true);
  const closeRight = hoop([0.318, 0.220], 0.072, [0.25, 0.19, 0.39, 0.42], true);
  const cornerLeft = hoop([0.726, 0.167], 0.018, [0.70, 0.16, 0.76, 0.28], false);
  const cornerRight = hoop([0.233, 0.171], 0.018, [0.20, 0.16, 0.27, 0.28], false);
  const deepMid = hoop([0.504, 0.198], 0.014, [0.48, 0.19, 0.53, 0.30], false);
  const deepLeft = hoop([0.693, 0.212], 0.018, [0.66, 0.20, 0.73, 0.31], false);
  const deepRight = hoop([0.309, 0.215], 0.018, [0.28, 0.20, 0.34, 0.31], false);

  const views = {
    far: {
      mid: {
        open: shot("sport-art/pov-open.jpg?v=4", { left: 0.46, right: 0.54, top: 0.10, bottom: 0.26 }, { hoop: farMid }),
        rim: shot("sport-art/pov-rim.jpg?v=4", { left: 0.46, right: 0.54, top: 0.10, bottom: 0.26 }, { hoop: farMid, rim: true }, "sport-art/pov-rim-jump.jpg?v=4")
      },
      left: {
        open: shot("sport-art/shot-left.jpg?v=4", { left: 0.61, right: 0.695, top: 0.10, bottom: 0.25 }, { hoop: farLeft, wing: true }),
        rim: shot("sport-art/shot-left-rim.jpg?v=4", { left: 0.65, right: 0.74, top: 0.13, bottom: 0.29 }, { hoop: farLeftRim, wing: true, rim: true }, "sport-art/shot-left-jump.jpg?v=4")
      },
      right: {
        open: shot("sport-art/shot-right.jpg?v=4", { left: 0.285, right: 0.365, top: 0.12, bottom: 0.27 }, { hoop: farRight, wing: true }),
        rim: shot("sport-art/shot-right-rim.jpg?v=4", { left: 0.25, right: 0.345, top: 0.11, bottom: 0.27 }, { hoop: farRightRim, wing: true, rim: true }, "sport-art/shot-right-jump.jpg?v=4")
      }
    },
    close: {
      mid: {
        open: shot("sport-art/drive-pov.jpg?v=4", { left: 0.39, right: 0.59, top: 0.02, bottom: 0.40 }, { hoop: closeMid, close: true }),
        rim: shot("sport-art/shot-close-rim.jpg?v=4", { left: 0.39, right: 0.59, top: 0.02, bottom: 0.40 }, { hoop: closeMid, close: true, rim: true }, "sport-art/shot-close-jump.jpg?v=4")
      },
      left: {
        open: shot("sport-art/shot-close-left.jpg?v=4", { left: 0.50, right: 0.68, top: 0.15, bottom: 0.42 }, { hoop: closeLeft, close: true }),
        rim: shot("sport-art/shot-close-left-rim.jpg?v=4", { left: 0.50, right: 0.68, top: 0.15, bottom: 0.42 }, { hoop: closeLeft, close: true, rim: true }, "sport-art/shot-close-left-jump.jpg?v=4")
      },
      right: {
        open: shot("sport-art/shot-close-right.jpg?v=4", { left: 0.24, right: 0.40, top: 0.14, bottom: 0.40 }, { hoop: closeRight, close: true }),
        rim: shot("sport-art/shot-close-right-rim.jpg?v=4", { left: 0.24, right: 0.40, top: 0.14, bottom: 0.40 }, { hoop: closeRight, close: true, rim: true }, "sport-art/shot-close-right-jump.jpg?v=4")
      }
    },
    corner: {
      left: {
        open: shot("sport-art/shot-corner-left.jpg?v=1", { left: 0.68, right: 0.80, top: 0.10, bottom: 0.27 }, { hoop: cornerLeft, corner: true, wing: true }),
        rim: shot("sport-art/shot-corner-left-rim.jpg?v=1", { left: 0.68, right: 0.80, top: 0.10, bottom: 0.27 }, { hoop: cornerLeft, corner: true, wing: true, rim: true }, "sport-art/shot-corner-left-jump.jpg?v=1")
      },
      right: {
        open: shot("sport-art/shot-corner-right.jpg?v=1", { left: 0.18, right: 0.30, top: 0.10, bottom: 0.27 }, { hoop: cornerRight, corner: true, wing: true }),
        rim: shot("sport-art/shot-corner-right-rim.jpg?v=1", { left: 0.18, right: 0.30, top: 0.10, bottom: 0.27 }, { hoop: cornerRight, corner: true, wing: true, rim: true }, "sport-art/shot-corner-right-jump.jpg?v=1")
      }
    },
    deep: {
      mid: {
        open: shot("sport-art/shot-deep.jpg?v=1", { left: 0.46, right: 0.55, top: 0.13, bottom: 0.28 }, { hoop: deepMid }),
        rim: shot("sport-art/shot-deep-rim.jpg?v=1", { left: 0.46, right: 0.55, top: 0.13, bottom: 0.28 }, { hoop: deepMid, rim: true }, "sport-art/shot-deep-jump.jpg?v=1")
      },
      left: {
        open: shot("sport-art/shot-deep-left.jpg?v=1", { left: 0.64, right: 0.76, top: 0.14, bottom: 0.30 }, { hoop: deepLeft, wing: true }),
        rim: shot("sport-art/shot-deep-left-rim.jpg?v=1", { left: 0.64, right: 0.76, top: 0.14, bottom: 0.30 }, { hoop: deepLeft, wing: true, rim: true }, "sport-art/shot-deep-left-jump.jpg?v=1")
      },
      right: {
        open: shot("sport-art/shot-deep-right.jpg?v=1", { left: 0.25, right: 0.37, top: 0.14, bottom: 0.30 }, { hoop: deepRight, wing: true }),
        rim: shot("sport-art/shot-deep-right-rim.jpg?v=1", { left: 0.25, right: 0.37, top: 0.14, bottom: 0.30 }, { hoop: deepRight, wing: true, rim: true }, "sport-art/shot-deep-right-jump.jpg?v=1")
      }
    }
  };

  const guards = {
    mid: pressure("sport-art/pov-pressure.jpg?v=4", { left: 0.42, right: 0.58, top: 0.58, bottom: 0.84 }),
    left: pressure("sport-art/dribble-left.jpg?v=4", LEGS, true),
    right: pressure("sport-art/dribble-right.jpg?v=4", { left: 0.42, right: 0.61, top: 0.56, bottom: 0.86 }, true),
    cornerLeft: pressure("sport-art/dribble-corner-left.jpg?v=1", LEGS, true),
    cornerRight: pressure("sport-art/dribble-corner-right.jpg?v=1", LEGS, true),
    deep: pressure("sport-art/dribble-deep.jpg?v=1", LEGS),
    deepLeft: pressure("sport-art/dribble-deep-left.jpg?v=1", LEGS, true),
    deepRight: pressure("sport-art/dribble-deep-right.jpg?v=1", LEGS, true)
  };

  function sideOf(you) {
    if (!you) return "mid";
    if (you.x < 0.42) return "left";
    if (you.x > 0.58) return "right";
    return "mid";
  }

  function depthOf(situation) {
    const you = situation.you;
    if (!you) return "far";
    if (you.y <= 0.18 && (you.x < 0.28 || you.x > 0.72)) return "corner";
    if ((situation.closer || you.y <= 0.2) && you.x >= 0.34 && you.x <= 0.66 && you.y <= 0.22) return "close";
    if (you.y >= 0.42) return "deep";
    return "far";
  }

  function shotView(situation) {
    const depth = depthOf(situation);
    const side = sideOf(situation.you);
    const plate = depth === "corner"
      ? views.corner[side === "right" ? "right" : "left"]
      : views[depth][side];
    return situation.rim ? plate.rim : plate.open;
  }

  function dribbleView(situation) {
    if (!situation.close) return shotView({ ...situation, rim: false });
    const depth = depthOf(situation);
    const side = sideOf(situation.you);
    if (depth === "corner") return side === "right" ? guards.cornerRight : guards.cornerLeft;
    if (depth === "deep") {
      if (side === "left") return guards.deepLeft;
      if (side === "right") return guards.deepRight;
      return guards.deep;
    }
    return guards[side];
  }

  function images() {
    const sources = [];
    for (const depth of Object.values(views)) {
      for (const side of Object.values(depth)) {
        sources.push(side.open.image, side.rim.image, side.rim.jump);
      }
    }
    for (const guard of Object.values(guards)) sources.push(guard.image);
    return sources;
  }

  window.Plates = { shot: shotView, dribble: dribbleView, images, sideOf, depthOf };
})();
