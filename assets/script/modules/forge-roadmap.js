// Flip toggle for the roadmap cards (.rd .fc) on quality-management-system.
// Each card holds a real <button class="fc-toggle">, so keyboard and screen
// reader support come from the browser. Cards also flip on their own every
// AUTO_MS, staggered left to right. Each grid pauses while it is hovered
// or focused, offscreen, or the tab is hidden. Auto flip is off for reduced
// motion.
// No-ops on pages without them.
const AUTO_MS = 4000;
const STAGGER_MS = 150;

export function initForgeRoadmap() {
  document.querySelectorAll(".rd .grid").forEach(initGrid);
}

function initGrid(grid) {
  const cards = [...grid.querySelectorAll(".fc")];
  if (!cards.length) return;

  const flip = (card, on) => {
    card.classList.toggle("flip", on);
    card.querySelector(".fc-toggle")?.setAttribute("aria-pressed", on);
  };

  cards.forEach((card) => {
    card
      .querySelector(".fc-toggle")
      ?.addEventListener("click", () =>
        flip(card, !card.classList.contains("flip")),
      );
  });

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let hovered = false;
  let focused = false;
  let visible = false;
  let showBack = true;
  grid.addEventListener("pointerenter", () => (hovered = true));
  grid.addEventListener("pointerleave", () => (hovered = false));
  grid.addEventListener("focusin", () => (focused = true));
  grid.addEventListener("focusout", (e) => {
    if (!grid.contains(e.relatedTarget)) focused = false;
  });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(grid);

  setInterval(() => {
    if (hovered || focused || !visible || document.hidden) return;
    cards.forEach((card, i) =>
      setTimeout(() => flip(card, showBack), i * STAGGER_MS),
    );
    showBack = !showBack;
  }, AUTO_MS);
}
