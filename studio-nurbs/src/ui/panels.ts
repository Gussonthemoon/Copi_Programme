import { formatEur } from "../budget/cost";
import type { BudgetStatus } from "../budget/guard";

export function renderBudget(el: HTMLElement, s: BudgetStatus): void {
  el.className = s.level;
  const warn = s.level === "bloque" ? "<br>Claude en pause : relevez le plafond pour continuer." : "";
  el.innerHTML =
    `Aujourd'hui ${formatEur(s.day.spentEur)} / ${formatEur(s.day.capEur)}<br>` +
    `Ce mois ${formatEur(s.month.spentEur)} / ${formatEur(s.month.capEur)}${warn}`;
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
