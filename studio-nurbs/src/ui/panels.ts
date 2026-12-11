import { formatEur } from "../budget/cost";
import type { BudgetStatus } from "../budget/guard";

export function renderBudget(el: HTMLElement, s: BudgetStatus): void {
  el.className = s.level;
  const gauge = (label: string, spent: number, cap: number) => {
    const pct = cap > 0 ? Math.min(100, (spent / cap) * 100) : 100;
    return (
      `<div class="jauge"><span class="lib">${label}</span>` +
      `<span class="val">${formatEur(spent)}<small> / ${formatEur(cap)}</small></span>` +
      `<i style="--p:${pct.toFixed(1)}%"></i></div>`
    );
  };
  const warn = s.level === "bloque" ? `<p class="pause">Claude en pause : relevez le plafond pour continuer.</p>` : "";
  el.innerHTML = gauge("Aujourd'hui", s.day.spentEur, s.day.capEur) + gauge("Ce mois", s.month.spentEur, s.month.capEur) + warn;
}

export function renderTimeline(
  el: HTMLElement,
  steps: readonly { id: string; label: string; at: string }[],
  cursor: number,
  onPick: (cursor: number) => void,
): void {
  el.replaceChildren(
    ...steps.map((s, i) => {
      const b = document.createElement("button");
      const when = new Date(s.at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
      b.title = `${when} — ${s.label}`;
      b.setAttribute("aria-label", b.title);
      if (i < cursor) b.classList.add("actif");
      if (i === cursor - 1) b.classList.add("courant");
      b.addEventListener("click", () => onPick(i + 1));
      return b;
    }),
  );
}
