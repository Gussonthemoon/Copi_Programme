import { describe, expect, it } from "vitest";
import { wordsFromChunks } from "./transcript";

describe("mots horodatés", () => {
  it("horodatage par mot", () => {
    const w = wordsFromChunks(
      [
        { text: " mets", timestamp: [0, 0.4] },
        { text: " ici", timestamp: [0.4, 0.8] },
      ],
      10_000,
      1,
    );
    expect(w).toEqual([
      { text: "mets", start: 10_000, end: 10_400 },
      { text: "ici", start: 10_400, end: 10_800 },
    ]);
  });

  it("horodatage par segment : répartition au prorata", () => {
    const w = wordsFromChunks([{ text: " jeu quatre", timestamp: [1, null] }], 0, 3);
    expect(w[0]).toMatchObject({ text: "jeu", start: 1000 });
    expect(w[1]!.end).toBeCloseTo(3000, 6);
    expect(w[0]!.end).toBeCloseTo(1000 + (2000 * 3) / 9, 6);
  });
});
