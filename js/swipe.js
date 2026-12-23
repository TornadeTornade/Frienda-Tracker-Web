// Fermer les panneaux mobiles en glissant vers le bas.
(() => {
  let drag = null;
  const mobile = () => window.matchMedia("(max-width: 767px)").matches;

  document.addEventListener("touchstart", (e) => {
    drag = null;
    const panel = e.target.closest("#sidebar, #changelog");
    if (!panel || !mobile() || e.touches.length > 1) return;
    // Si la liste est déjà défilée, le geste sert à la remonter.
    const scroller = e.target.closest("#sidebar-nav, .cl-body");
    if (scroller && scroller.scrollTop > 0) return;
    drag = { panel, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), dy: 0, active: false };
  }, { passive: true });

  document.addEventListener("touchmove", (e) => {
    if (!drag) return;
    const dx = e.touches[0].clientX - drag.x;
    const dy = e.touches[0].clientY - drag.y;
    if (!drag.active) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (dy <= 0 || Math.abs(dx) > dy) { drag = null; return; }
      drag.active = true;
      drag.panel.style.transition = "none";
    }
    e.preventDefault();
    drag.dy = Math.max(0, dy);
    drag.panel.style.setProperty("transform", `translateY(${drag.dy}px)`, "important");
  }, { passive: false });

  const end = (e) => {
    if (!drag?.active) { drag = null; return; }
    const { panel, dy, t } = drag;
    drag = null;
    panel.style.removeProperty("transition");
    panel.style.removeProperty("transform");
    // Assez loin, ou un coup de doigt rapide
    const close = e.type === "touchend" && (dy > 90 || (dy > 30 && dy / (Date.now() - t) > 0.5));
    if (!close) return;
    if (panel.id === "changelog") panel.close();
    else document.getElementById("close-menu-btn").click();
  };
  document.addEventListener("touchend", end);
  document.addEventListener("touchcancel", end);
})();
