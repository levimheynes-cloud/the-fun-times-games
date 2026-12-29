(() => {
  if (window.ActionBar) return;

  const bar = document.getElementById("actions");
  const slots = [...bar.querySelectorAll("[data-action]")];
  let onPick = null;

  for (const slot of slots) {
    slot.querySelector("button").addEventListener("click", () => {
      const button = slot.querySelector("button");
      if (!onPick || button.disabled) return;
      const pick = onPick;
      const name = slot.dataset.action;
      hide();
      pick(name);
    });
  }

  function offer(names, then) {
    const list = [].concat(names);
    const guide = list.length === 1;
    bar.classList.toggle("is-live", !guide);
    for (const slot of slots) {
      const on = list.includes(slot.dataset.action);
      slot.classList.toggle("is-next", on && guide);
      slot.querySelector("button").disabled = !on;
    }
    onPick = then;
    bar.hidden = false;
  }

  function hide() {
    bar.hidden = true;
    bar.classList.remove("is-live");
    onPick = null;
  }

  window.ActionBar = { offer, hide };
})();
