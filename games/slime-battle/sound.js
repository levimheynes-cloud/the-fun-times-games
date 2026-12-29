(() => {
  let audio = null;
  let master = null;
  let noiseBuf = null;
  let ambienceOn = false;
  let shockPlayed = false;
  let lastHop = 0;
  let lastStep = 0;
  let lastBird = 0;

  function context() {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      master = audio.createGain();
      master.gain.value = 0.85;
      const compress = audio.createDynamicsCompressor();
      compress.threshold.value = -18;
      compress.knee.value = 12;
      compress.ratio.value = 3;
      compress.attack.value = 0.003;
      compress.release.value = 0.18;
      master.connect(compress).connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume();
    return audio;
  }

  function ready() {
    const ctx = context();
    return ctx.state === "running" ? ctx : null;
  }

  function noiseBuffer(ctx) {
    if (noiseBuf) return noiseBuf;
    const length = ctx.sampleRate * 1.2;
    noiseBuf = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function env(gain, start, peak, attack, hold, release) {
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.setValueAtTime(peak, start + attack + hold);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + hold + release);
  }

  function tone(ctx, start, freq, dur, volume, type, slide) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, slide), start + dur);
    env(gain, start, volume, 0.012, dur * 0.25, dur * 0.7);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.04);
  }

  function chirp(ctx, start, from, to, length, volume) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.45);
    osc.frequency.exponentialRampToValueAtTime(from * 0.82, start + length);
    env(gain, start, volume, 0.02, length * 0.2, length * 0.7);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  function noise(ctx, start, dur, volume, freq, type) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = type || "bandpass";
    filter.frequency.setValueAtTime(freq, start);
    filter.Q.value = 0.9;
    const gain = ctx.createGain();
    env(gain, start, volume, 0.008, dur * 0.2, dur * 0.75);
    src.connect(filter).connect(gain).connect(master);
    src.start(start);
    src.stop(start + dur + 0.03);
  }

  function shockChirps(ctx) {
    const now = ctx.currentTime;
    chirp(ctx, now, 640, 1040, 0.16, 0.16);
    chirp(ctx, now + 0.12, 880, 520, 0.2, 0.12);
    tone(ctx, now, 1400, 0.08, 0.05, "triangle", 900);
  }

  function playShock() {
    if (shockPlayed) return;
    const ctx = ready();
    if (!ctx) return;
    shockPlayed = true;
    shockChirps(ctx);
  }

  function playShockAgain() {
    const ctx = ready();
    if (!ctx) return;
    shockChirps(ctx);
  }

  function playPunch() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 180, 0.12, 0.2, "triangle", 70);
    noise(ctx, now, 0.08, 0.12, 420, "lowpass");
  }

  function playBounce() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 420, 180, 0.14, 0.12);
    chirp(ctx, now + 0.08, 260, 140, 0.12, 0.08);
    noise(ctx, now, 0.1, 0.08, 900, "highpass");
  }

  function playSad() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 720, 420, 0.22, 0.14);
    chirp(ctx, now + 0.16, 480, 280, 0.24, 0.1);
  }

  function playBerry() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 520, 880, 0.16, 0.12);
    chirp(ctx, now + 0.1, 760, 1180, 0.18, 0.1);
    tone(ctx, now + 0.18, 1320, 0.16, 0.07, "sine", 1760);
    tone(ctx, now + 0.26, 1560, 0.18, 0.05, "triangle", 1980);
  }

  function playHop() {
    const ctx = ready();
    if (!ctx) return;
    if (ctx.currentTime - lastHop < 0.2) return;
    lastHop = ctx.currentTime;
    const now = ctx.currentTime;
    tone(ctx, now, 240, 0.1, 0.07, "sine", 140);
    chirp(ctx, now, 380, 220, 0.09, 0.05);
  }

  function playStep() {
    const ctx = ready();
    if (!ctx) return;
    if (ctx.currentTime - lastStep < 0.22) return;
    lastStep = ctx.currentTime;
    const now = ctx.currentTime;
    noise(ctx, now, 0.07, 0.07, 280, "lowpass");
    tone(ctx, now, 110, 0.06, 0.05, "triangle", 70);
  }

  function playBubble() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 880, 0.12, 0.08, "sine", 1320);
    chirp(ctx, now + 0.06, 640, 980, 0.14, 0.07);
  }

  function playHeart() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 660, 0.18, 0.08, "sine", 880);
    tone(ctx, now + 0.12, 880, 0.22, 0.07, "sine", 990);
    chirp(ctx, now + 0.08, 520, 780, 0.2, 0.06);
  }

  function playDraw() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.16, 0.1, 1800, "highpass");
    tone(ctx, now, 520, 0.12, 0.06, "triangle", 240);
  }

  function playGrowl() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 140, 0.28, 0.12, "sawtooth", 80);
    noise(ctx, now, 0.22, 0.08, 220, "lowpass");
  }

  function playCharge() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.28, 0.1, 700, "bandpass");
    tone(ctx, now, 180, 0.22, 0.06, "triangle", 320);
  }

  function playFall() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.18, 0.16, 180, "lowpass");
    tone(ctx, now, 90, 0.2, 0.14, "sine", 50);
  }

  function playChomp() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.1, 0.14, 500, "bandpass");
    tone(ctx, now, 160, 0.12, 0.12, "square", 70);
    chirp(ctx, now + 0.05, 300, 140, 0.1, 0.06);
  }

  function playLeap() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 280, 720, 0.22, 0.12);
    noise(ctx, now, 0.18, 0.08, 900, "bandpass");
  }

  function playCrash() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.28, 0.16, 350, "lowpass");
    tone(ctx, now, 120, 0.24, 0.12, "triangle", 60);
    chirp(ctx, now + 0.08, 500, 180, 0.2, 0.08);
  }

  function playHappy() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 520, 780, 0.14, 0.1);
    chirp(ctx, now + 0.12, 700, 980, 0.16, 0.09);
  }

  function playClick() {
    const ctx = ready();
    if (!ctx) return;
    tone(ctx, ctx.currentTime, 740, 0.06, 0.07, "triangle", 520);
  }

  function playSwing() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.16, 0.12, 1200, "bandpass");
    tone(ctx, now, 280, 0.12, 0.05, "sawtooth", 140);
  }

  function playRush() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.2, 0.09, 640, "bandpass");
    chirp(ctx, now, 260, 480, 0.16, 0.07);
  }

  function playKo() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 220, 0.28, 0.12, "triangle", 80);
    chirp(ctx, now + 0.1, 360, 140, 0.24, 0.08);
  }

  function playDrop() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 640, 0.08, 0.08, "sine", 420);
    tone(ctx, now + 0.08, 580, 0.08, 0.07, "sine", 380);
    tone(ctx, now + 0.16, 700, 0.1, 0.07, "sine", 460);
  }

  function playPickup() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 480, 760, 0.12, 0.1);
    chirp(ctx, now + 0.1, 640, 980, 0.14, 0.09);
    tone(ctx, now + 0.2, 1200, 0.12, 0.05, "triangle", 1500);
  }

  function playTalk() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 240, 0.08, 0.07, "square", 180);
    tone(ctx, now + 0.05, 300, 0.07, 0.05, "triangle", 220);
  }

  function playBow() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.18, 0.08, 1400, "highpass");
    tone(ctx, now, 180, 0.16, 0.07, "triangle", 260);
  }

  function playArrow() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.22, 0.1, 1600, "bandpass");
    tone(ctx, now, 900, 0.16, 0.04, "sine", 420);
  }

  function playHit() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    noise(ctx, now, 0.1, 0.12, 380, "lowpass");
    tone(ctx, now, 150, 0.1, 0.1, "triangle", 80);
  }

  function playWin() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 523, 0.16, 0.09, "triangle");
    tone(ctx, now + 0.14, 659, 0.16, 0.09, "triangle");
    tone(ctx, now + 0.28, 784, 0.28, 0.1, "triangle");
  }

  function playLose() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 330, 0.22, 0.1, "triangle", 220);
    tone(ctx, now + 0.18, 247, 0.32, 0.1, "triangle", 160);
  }

  function playWave() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 440, 660, 0.16, 0.09);
    chirp(ctx, now + 0.12, 520, 400, 0.16, 0.07);
  }

  function playBattle() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 196, 0.18, 0.1, "sawtooth", 146);
    tone(ctx, now + 0.12, 294, 0.2, 0.08, "triangle", 220);
    noise(ctx, now, 0.16, 0.08, 500, "lowpass");
  }

  function playBird() {
    const ctx = ready();
    if (!ctx) return;
    if (ctx.currentTime - lastBird < 2.4) return;
    lastBird = ctx.currentTime;
    const now = ctx.currentTime;
    const base = 1400 + Math.random() * 700;
    chirp(ctx, now, base, base * 1.25, 0.09, 0.035);
    chirp(ctx, now + 0.11, base * 1.1, base * 0.9, 0.08, 0.028);
  }

  function playAww() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 420, 620, 0.45, 0.1);
    chirp(ctx, now + 0.08, 380, 560, 0.5, 0.08);
    chirp(ctx, now + 0.16, 460, 640, 0.48, 0.07);
  }

  function playChatter() {
    const ctx = ready();
    if (!ctx) return;
    if (ctx.currentTime - lastBird < 0.7) return;
    const now = ctx.currentTime;
    tone(ctx, now, 220 + Math.random() * 80, 0.08, 0.03, "triangle", 180);
    tone(ctx, now + 0.07, 260 + Math.random() * 60, 0.07, 0.025, "sine", 200);
  }

  function playStartle() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    tone(ctx, now, 520, 0.12, 0.08, "triangle", 880);
    chirp(ctx, now + 0.08, 700, 420, 0.16, 0.07);
  }

  function playPet() {
    const ctx = ready();
    if (!ctx) return;
    const now = ctx.currentTime;
    chirp(ctx, now, 480, 720, 0.16, 0.08);
    chirp(ctx, now + 0.12, 640, 860, 0.18, 0.07);
  }

  let festivalGain = null;
  let festivalTimer = 0;

  function startFestival() {
    const ctx = ready();
    if (!ctx || festivalGain) return;
    festivalGain = ctx.createGain();
    festivalGain.gain.value = 0.0001;
    festivalGain.connect(master);
    const notes = [392, 494, 587, 494, 440, 523, 587, 659];
    const playNote = () => {
      if (!festivalGain || !audio) return;
      const now = audio.currentTime;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "triangle";
      osc.frequency.value = notes[festivalTimer % notes.length];
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(gain).connect(festivalGain);
      osc.start(now);
      osc.stop(now + 0.3);
      festivalTimer += 1;
    };
    playNote();
    setInterval(playNote, 280);
  }

  function setFestivalVolume(volume) {
    if (!festivalGain || !audio) return;
    festivalGain.gain.setTargetAtTime(Math.max(0.0001, volume), audio.currentTime, 0.25);
  }

  let boss = null;

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  function bossHit(gain, start, freq, dur, volume, type) {
    const osc = audio.createOscillator();
    const env = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(env).connect(gain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  function bossDrum(gain, start, volume, freq, dur) {
    const src = audio.createBufferSource();
    src.buffer = noiseBuffer(audio);
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const env = audio.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(volume, start + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(filter).connect(env).connect(gain);
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  function scheduleBossStep(track, start, stepDur) {
    const step = track.step % 16;
    const archer = track.kind === "archer";
    const bass = archer
      ? [38, 38, 41, 38, 36, 36, 43, 41, 38, 38, 41, 45, 36, 41, 43, 36]
      : [38, 38, 45, 38, 36, 36, 43, 41, 38, 41, 45, 43, 36, 36, 41, 38];
    const lead = archer
      ? [62, 0, 65, 62, 69, 0, 67, 65, 62, 65, 69, 72, 70, 69, 67, 65]
      : [62, 65, 0, 69, 67, 65, 62, 0, 60, 62, 65, 67, 69, 67, 65, 62];
    bossHit(track.gain, start, midi(bass[step]), stepDur * 0.9, archer ? 0.16 : 0.14, "sawtooth");
    if (lead[step]) bossHit(track.gain, start, midi(lead[step]), stepDur * 0.7, 0.09, "square");
    if (step % 4 === 0) {
      bossHit(track.gain, start, 70, 0.12, 0.2, "sine");
      bossDrum(track.gain, start, 0.16, 180, 0.1);
    }
    if (step % 4 === 2) bossDrum(track.gain, start, 0.12, 1400, 0.08);
    if (step % 2 === 1) bossDrum(track.gain, start, 0.05, 6000, 0.04);
    if (archer && step === 14) bossHit(track.gain, start, midi(74), stepDur * 1.4, 0.08, "triangle");
  }

  function pumpBoss() {
    if (!boss || !audio) return;
    const stepDur = boss.kind === "archer" ? 0.135 : 0.155;
    while (boss.next < audio.currentTime + 0.22) {
      scheduleBossStep(boss, boss.next, stepDur);
      boss.next += stepDur;
      boss.step += 1;
    }
  }

  function startBossMusic(kind) {
    const ctx = ready();
    if (!ctx) return false;
    if (boss && boss.kind === kind) return true;
    stopBossMusic();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    gain.connect(master);
    gain.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.35);
    boss = {
      kind: kind === "archer" ? "archer" : "slime",
      gain,
      step: 0,
      next: ctx.currentTime + 0.04,
      timer: setInterval(pumpBoss, 40)
    };
    pumpBoss();
    return true;
  }

  function stopBossMusic() {
    if (!boss) return;
    clearInterval(boss.timer);
    if (audio) {
      const now = audio.currentTime;
      boss.gain.gain.cancelScheduledValues(now);
      boss.gain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
    boss = null;
  }

  function bossPlaying() {
    return boss ? boss.kind : "";
  }

  function startAmbience() {
    const ctx = ready();
    if (!ctx || ambienceOn) return;
    ambienceOn = true;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(ctx);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.025;
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  function running() {
    return !!(audio && audio.state === "running");
  }

  function unlock() {
    context();
    startAmbience();
  }

  addEventListener("pointerdown", unlock);
  addEventListener("keydown", unlock);

  window.SlimeBattleSound = {
    playShock,
    playShockAgain,
    playPunch,
    playBounce,
    playSad,
    playBerry,
    playHop,
    playStep,
    playBubble,
    playHeart,
    playDraw,
    playGrowl,
    playCharge,
    playFall,
    playChomp,
    playLeap,
    playCrash,
    playHappy,
    playClick,
    playSwing,
    playRush,
    playKo,
    playDrop,
    playPickup,
    playTalk,
    playBow,
    playArrow,
    playHit,
    playWin,
    playLose,
    playWave,
    playBattle,
    playBird,
    playAww,
    playChatter,
    playStartle,
    playPet,
    startFestival,
    setFestivalVolume,
    startBossMusic,
    stopBossMusic,
    bossPlaying,
    startAmbience,
    unlock,
    running
  };
})();
