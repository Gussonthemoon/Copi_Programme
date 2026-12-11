import { describe, expect, it } from "vitest";
import { DEFAULT_BUDGET, WORKING_DAYS_PER_MONTH } from "../config/defaults";
import { billedUsages, costUsd, estimateUsd } from "./cost";
import { BudgetGuard } from "./guard";
import { SpendLedger } from "./ledger";

const at = (iso: string) => new Date(iso);

describe("coût d'un appel", () => {
  it("applique la table de prix Sonnet, cache compris", () => {
    const usd = costUsd(
      {
        input_tokens: 1_000_000,
        output_tokens: 100_000,
        cache_creation_input_tokens: 200_000,
        cache_read_input_tokens: 1_000_000,
      },
      "claude-sonnet-5-5",
    );
    // 2 + 1 + 0,5 + 0,1
    expect(usd).toBeCloseTo(3.6, 10);
  });

  it("Opus coûte le double de Sonnet à usage égal", () => {
    const u = { input_tokens: 12_345, output_tokens: 678 };
    expect(costUsd(u, "claude-opus-5-5")).toBeCloseTo(2 * costUsd(u, "claude-sonnet-5-5"), 12);
  });

  it("l'estimation compte la part en cache au tarif lecture", () => {
    const full = estimateUsd("claude-sonnet-5-5", 10_000, 1_000);
    const cached = estimateUsd("claude-sonnet-5-5", 10_000, 1_000, 8_000);
    expect(cached).toBeLessThan(full);
    expect(cached).toBeCloseTo((2_000 * 2 + 8_000 * 0.1 + 1_000 * 10) / 1e6, 12);
  });
});

describe("journal des dépenses", () => {
  it("cumule par jour et par mois en euros au taux de l'appel", () => {
    const ledger = new SpendLedger();
    const usage = { input_tokens: 500_000, output_tokens: 0 }; // 1 $
    ledger.record({ model: "claude-sonnet-5-5", usage, usdToEur: 0.9, at: at("2026-12-09T10:00:00") });
    ledger.record({ model: "claude-sonnet-5-5", usage, usdToEur: 0.95, at: at("2026-12-10T10:00:00") });
    ledger.record({ model: "claude-sonnet-5-5", usage, usdToEur: 0.95, at: at("2026-11-30T10:00:00") });
    expect(ledger.spentOnDay("2026-12-10")).toBeCloseTo(0.95, 10);
    expect(ledger.spentInMonth("2026-12")).toBeCloseTo(1.85, 10);
  });

  it("exporte le mois en CSV avec un total", () => {
    const ledger = new SpendLedger();
    ledger.record({
      model: "claude-sonnet-5-5",
      usage: { input_tokens: 1000, output_tokens: 200 },
      usdToEur: 1,
      at: at("2026-12-10T10:00:00Z"),
      stepId: "e1",
    });
    ledger.record({
      model: "claude-opus-5-5",
      usage: { input_tokens: 1000, output_tokens: 200 },
      usdToEur: 1,
      at: at("2026-11-10T10:00:00Z"),
    });
    const lines = ledger.monthCsv("2026-12").trim().split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^date;modele;/);
    expect(lines[1]).toContain("claude-sonnet-5-5;1000;200;0;0;0,004000;1,000000;0,004000;e1");
    expect(lines[2]).toBe("TOTAL;;;;;;;;0,004000;");
  });

  it("se reconstruit à l'identique depuis ses entrées sérialisées", () => {
    const a = new SpendLedger();
    a.record({ model: "claude-sonnet-5-5", usage: { input_tokens: 9, output_tokens: 9 }, usdToEur: 1, at: new Date() });
    const b = new SpendLedger(JSON.parse(JSON.stringify(a.all())));
    expect(b.all()).toEqual(a.all());
  });
});

describe("garde budgétaire", () => {
  it("plafond mensuel par défaut cohérent avec le journalier (jours travaillés)", () => {
    expect(DEFAULT_BUDGET.monthlyCapEur).toBe(DEFAULT_BUDGET.dailyCapEur * WORKING_DAYS_PER_MONTH);
    expect(DEFAULT_BUDGET.monthlyCapEur).toBe(110);
  });

  const now = () => at("2026-12-10T12:00:00");
  // 1 € par appel : 500 000 tokens d'entrée Sonnet = 1 $, taux 1.
  const spendOneEuro = (ledger: SpendLedger, when = now()) =>
    ledger.record({ model: "claude-sonnet-5-5", usage: { input_tokens: 500_000, output_tokens: 0 }, usdToEur: 1, at: when });

  it("autorise sous les plafonds", () => {
    const guard = new BudgetGuard(new SpendLedger(), DEFAULT_BUDGET, now);
    expect(guard.authorize(0.05)).toEqual({ kind: "autorise" });
    expect(guard.status().level).toBe("ok");
  });

  it("alerte à 80 % du plafond journalier", () => {
    const ledger = new SpendLedger();
    for (let i = 0; i < 4; i++) spendOneEuro(ledger);
    const guard = new BudgetGuard(ledger, { ...DEFAULT_BUDGET, dailyCapEur: 5 }, now);
    expect(guard.status().day.level).toBe("alerte");
    expect(guard.status().level).toBe("alerte");
  });

  it("bloque à 100 % jusqu'au relèvement explicite du plafond", () => {
    const ledger = new SpendLedger();
    for (let i = 0; i < 5; i++) spendOneEuro(ledger);
    const guard = new BudgetGuard(ledger, { ...DEFAULT_BUDGET, dailyCapEur: 5 }, now);
    expect(guard.authorize(0.01).kind).toBe("bloque");
    guard.raiseCap("jour", 10);
    expect(guard.authorize(0.01)).toEqual({ kind: "autorise" });
  });

  it("bloque aussi sur le plafond mensuel", () => {
    const ledger = new SpendLedger();
    for (let i = 0; i < 3; i++) spendOneEuro(ledger, at("2026-12-02T09:00:00"));
    const guard = new BudgetGuard(ledger, { ...DEFAULT_BUDGET, monthlyCapEur: 3 }, now);
    expect(guard.status().day.spentEur).toBe(0);
    expect(guard.authorize(0.01)).toMatchObject({ kind: "bloque", raison: expect.stringContaining("mensuel") });
  });

  it("demande un accord au-delà du seuil par requête", () => {
    const guard = new BudgetGuard(new SpendLedger(), DEFAULT_BUDGET, now);
    expect(guard.authorize(0.75)).toMatchObject({ kind: "accord_requis", estimateEur: 0.75 });
  });

  it("demande un accord si la requête ferait franchir un plafond", () => {
    const ledger = new SpendLedger();
    for (let i = 0; i < 4; i++) spendOneEuro(ledger);
    const guard = new BudgetGuard(ledger, { ...DEFAULT_BUDGET, dailyCapEur: 4.3 }, now);
    expect(guard.authorize(0.4).kind).toBe("accord_requis");
  });

  it("refuse un plafond invalide", () => {
    const guard = new BudgetGuard(new SpendLedger(), DEFAULT_BUDGET, now);
    expect(() => guard.raiseCap("mois", -1)).toThrow(RangeError);
  });
});

describe("facturation par modèle", () => {
  it("répartit une réponse avec repli entre les deux modèles", () => {
    const parts = billedUsages({
      model: "claude-sonnet-5",
      usage: {
        input_tokens: 0,
        output_tokens: 0,
        iterations: [
          { type: "message", model: "claude-sonnet-5-5", input_tokens: 1000, output_tokens: 10 },
          { type: "fallback_message", model: "claude-sonnet-5", input_tokens: 1000, output_tokens: 200 },
        ],
      },
    });
    expect(parts.map((p) => p.model)).toEqual(["claude-sonnet-5-5", "claude-sonnet-5"]);
  });

  it("sans détail, facture le modèle de la réponse", () => {
    expect(billedUsages({ model: "claude-sonnet-5-5", usage: { input_tokens: 5, output_tokens: 1 } })).toEqual([
      { model: "claude-sonnet-5-5", usage: { input_tokens: 5, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } },
    ]);
  });

  it("un modèle inconnu est chiffré au tarif le plus cher et signalé", () => {
    const [p] = billedUsages({ model: "claude-futur-9", usage: { input_tokens: 5, output_tokens: 1 } });
    expect(p).toMatchObject({ model: "claude-opus-4-8", unknownModel: "claude-futur-9" });
  });
});
