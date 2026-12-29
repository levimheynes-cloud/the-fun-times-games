(() => {
  if (window.Court) return;

  const ARROW = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3 L26 18 H20 V29 H12 V18 H6 Z" fill="currentColor"></path></svg>';
  const RUNNER_ARROW_Y = -0.12;

  const image = document.getElementById("court-image");
  const markers = document.getElementById("markers");
  let runner = null;

  window.addEventListener("resize", layout);
  image.addEventListener("load", layout);

  function setScene(scene) {
    image.src = scene.image;
    const nodes = (scene.spots || []).map(([x, y]) => arrowAt(x, y, scene.tone));
    runner = scene.runner ? makeRunner(scene.runner, scene.tone) : null;
    if (runner) nodes.push(runner.node);
    markers.replaceChildren(...nodes);
    markers.hidden = nodes.length === 0;
    layout();
  }

  function arrowAt(x, y, tone) {
    const arrow = document.createElement("span");
    arrow.className = `spin-arrow is-${tone}`;
    arrow.innerHTML = ARROW;
    place(arrow, x, y);
    return arrow;
  }

  function makeRunner(spec, tone) {
    const node = document.createElement("div");
    node.className = "runner";
    node.style.width = percent(spec.width);
    const body = document.createElement("img");
    body.src = spec.image;
    body.alt = "";
    node.append(body, arrowAt(0.5, RUNNER_ARROW_Y, tone));
    place(node, ...spec.from);
    return { node, spec };
  }

  function runToPlayer() {
    if (!runner) return Promise.resolve();
    const { node, spec } = runner;
    const [fromX, fromY] = spec.from;
    const [toX, toY] = spec.to;
    face(node, heading(fromX, fromY, toX, toY));
    node.classList.add("is-running");
    const run = node.animate(
      [{ left: percent(fromX), top: percent(fromY) }, { left: percent(toX), top: percent(toY) }],
      { duration: runMs(fromX, fromY, toX, toY, spec.ms), easing: "cubic-bezier(0.22, 0.7, 0.2, 1)" }
    );
    return run.finished.then(() => {
      place(node, toX, toY);
      node.classList.remove("is-running");
    });
  }

  function place(node, x, y) {
    node.style.left = percent(x);
    node.style.top = percent(y);
  }

  function percent(fraction) {
    return fraction * 100 + "%";
  }

  function layout() {
    const box = courtBox(image);
    image.style.left = box.x + "px";
    image.style.top = box.y + "px";
    image.style.width = box.w + "px";
    image.style.height = box.h + "px";
    image.style.right = "auto";
    image.style.bottom = "auto";
    markers.style.left = box.x + "px";
    markers.style.top = box.y + "px";
    markers.style.width = box.w + "px";
    markers.style.height = box.h + "px";
  }

  function courtBox(image) {
    const top = 64;
    const bottom = 118;
    const availH = Math.max(120, innerHeight - top - bottom);
    const imageWidth = image.naturalWidth || 9;
    const imageHeight = image.naturalHeight || 16;
    const scale = Math.min(innerWidth / imageWidth, availH / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    return {
      x: (innerWidth - w) / 2,
      y: top + (availH - h) / 2,
      w,
      h
    };
  }

  function showMatch(src, players) {
    image.src = src;
    const nodes = players.map((player) => {
      const node = document.createElement("div");
      node.className = "player";
      node.dataset.id = player.id;
      node.style.width = percent(player.width);
      const turn = document.createElement("span");
      turn.className = "player-turn";
      turn.style.transform = `rotate(${player.face || 0}deg)`;
      const body = document.createElement("img");
      body.src = player.image;
      body.alt = "";
      turn.append(body);
      node.append(turn);
      if (player.arrow) node.append(mark(player.arrow));
      place(node, player.x, player.y);
      return node;
    });
    markers.replaceChildren(...nodes);
    markers.hidden = false;
    runner = null;
    layout();
  }

  function runPlayer(id, from, to, ms, thenFace) {
    const node = markers.querySelector(`[data-id="${id}"]`);
    if (!node) return Promise.resolve();
    face(node, heading(from[0], from[1], to[0], to[1]));
    node.classList.add("is-running");
    const run = node.animate(
      [{ left: percent(from[0]), top: percent(from[1]) }, { left: percent(to[0]), top: percent(to[1]) }],
      { duration: runMs(from[0], from[1], to[0], to[1], ms), easing: "cubic-bezier(0.22, 0.7, 0.2, 1)" }
    );
    return run.finished.then(() => {
      place(node, to[0], to[1]);
      node.classList.remove("is-running");
      if (thenFace != null) face(node, thenFace);
    }, () => {});
  }

  function runMs(fromX, fromY, toX, toY, fallback) {
    const distance = Math.hypot(toX - fromX, toY - fromY);
    const paced = Math.round(distance / 0.26 * 1000);
    return Math.min(1900, Math.max(1100, paced || fallback || 1300));
  }

  function heading(fromX, fromY, toX, toY) {
    return Math.atan2(toX - fromX, toY - fromY) * 180 / Math.PI;
  }

  function face(node, degrees) {
    const turn = node.querySelector(".player-turn");
    if (turn) turn.style.transform = `rotate(${degrees}deg)`;
  }

  function mark(tone) {
    const arrow = document.createElement("span");
    arrow.className = `spin-arrow is-${tone}`;
    arrow.innerHTML = ARROW;
    return arrow;
  }

  function screenOf(x, y) {
    const box = courtBox(image);
    return { x: box.x + x * box.w, y: box.y + y * box.h };
  }

  window.Court = { setScene, runToPlayer, showMatch, runPlayer, screenOf };
})();
