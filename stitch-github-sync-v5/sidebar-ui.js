(() => {
  const tabs = [
    { button: document.getElementById("tabA"), panel: document.getElementById("viewA") },
    { button: document.getElementById("tabB"), panel: document.getElementById("viewB") }
  ];

  function setPanelVisibility(panel, visible) {
    panel.hidden = !visible;
    panel.style.setProperty("display", visible ? "block" : "none", "important");
    panel.setAttribute("aria-hidden", String(!visible));
  }

  function activate(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.button.setAttribute("aria-selected", String(active));
      tab.button.tabIndex = active ? 0 : -1;
      setPanelVisibility(tab.panel, active);
    });
  }

  tabs.forEach((tab, index) => {
    tab.button.addEventListener("click", () => activate(index));
    tab.button.addEventListener("keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const next = event.key === "ArrowRight"
          ? (index + 1) % tabs.length
          : (index + tabs.length - 1) % tabs.length;
        activate(next);
        tabs[next].button.focus();
      }
    });
  });

  document.querySelectorAll("[data-toggle]").forEach(button => {
    const target = document.getElementById(button.dataset.toggle);
    if (!target) return;
    button.setAttribute("aria-expanded", String(target.open));
    target.addEventListener("toggle", () => {
      button.setAttribute("aria-expanded", String(target.open));
    });
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      target.open = !target.open;
      button.setAttribute("aria-expanded", String(target.open));
      if (target.open) target.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  activate(0);
})();
