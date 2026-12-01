// Connectors grid behaviour. No-ops without #connectorsGrid.
// - #connectorsMore (Vault): reveals the rows hidden by .connectors-collapsed.
// - #connectorsSearch (/connectors): text filter with an empty state.
export function initConnectorsFilter() {
  const grid = document.getElementById("connectorsGrid");
  if (!grid) return;

  const more = document.getElementById("connectorsMore");
  if (more) {
    more.addEventListener("click", () => {
      grid.classList.remove("connectors-collapsed");
      more.setAttribute("aria-expanded", "true");
      more.classList.add("hidden");
    });
  }

  const search = document.getElementById("connectorsSearch");
  const empty = document.getElementById("connectorsEmpty");
  const form = document.getElementById("connectorsFilter");
  if (!search || !empty || !form) return;
  const cards = [...grid.children];

  const apply = () => {
    const q = search.value.trim().toLowerCase();
    let shown = 0;
    cards.forEach((card) => {
      const ok = card.dataset.name.includes(q);
      card.classList.toggle("hidden", !ok);
      if (ok) shown++;
    });
    empty.classList.toggle("hidden", shown > 0);
  };

  search.addEventListener("input", apply);
  // Enter in the search box must not submit the form.
  form.addEventListener("submit", (e) => e.preventDefault());
}
