(() => {
  let audio = null;
  let played = false;

  function context() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    return audio;
  }

  function chirp(ctx, start, from, to, length, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.45);
    osc.frequency.exponentialRampToValueAtTime(from * 0.82, start + length);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  function playShock() {
    if (played) return;
    const ctx = context();
    if (ctx.state !== "running") return;
    played = true;
    const now = ctx.currentTime;
    chirp(ctx, now, 640, 1040, 0.16, 0.16);
    chirp(ctx, now + 0.12, 880, 520, 0.2, 0.12);
  }

  function playPunch() {
    const ctx = context();
    if (ctx.state !== "running") return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  function unlock() {
    context();
  }

  addEventListener("pointerdown", unlock);
  addEventListener("keydown", unlock);

  window.SlimeBattleSound = { playShock, playPunch, unlock };
})();
