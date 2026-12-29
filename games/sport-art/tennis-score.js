(() => {
  if (window.TennisScore) return;

  const LABELS = ["0", "15", "30", "40"];

  function create() {
    return { you: 0, opp: 0, gamesYou: 0, gamesOpp: 0 };
  }

  function point(score, who) {
    const next = { ...score };
    next[who] += 1;
    const other = who === "you" ? "opp" : "you";
    if (next[who] >= 4 && next[who] - next[other] >= 2) {
      next.gamesYou += who === "you" ? 1 : 0;
      next.gamesOpp += who === "opp" ? 1 : 0;
      next.you = 0;
      next.opp = 0;
      next.gameWon = who;
    } else {
      next.gameWon = null;
    }
    return next;
  }

  function label(score, who) {
    const mine = score[who];
    const theirs = score[who === "you" ? "opp" : "you"];
    if (mine >= 3 && theirs >= 3) {
      if (mine === theirs) return "40";
      return mine > theirs ? "Ad" : "40";
    }
    return LABELS[Math.min(mine, 3)];
  }

  function deuce(score) {
    return score.you >= 3 && score.opp >= 3 && score.you === score.opp;
  }

  window.TennisScore = { create, point, label, deuce };
})();
