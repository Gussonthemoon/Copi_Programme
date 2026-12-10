import type { TimedWord } from "./bundle";

export interface AsrChunk {
  text: string;
  timestamp: [number, number | null];
}

/**
 * Convertit la sortie de Whisper en mots horodatés (ms absolues). Avec des
 * horodatages par segment seulement, la durée du segment est répartie entre ses
 * mots au prorata de leur longueur.
 */
export function wordsFromChunks(chunks: readonly AsrChunk[], startedAt: number, durationS: number): TimedWord[] {
  const words: TimedWord[] = [];
  for (const c of chunks) {
    const start = c.timestamp[0];
    const end = c.timestamp[1] ?? durationS;
    const parts = c.text.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;
    const total = parts.reduce((a, p) => a + p.length, 0);
    let t = start;
    for (const p of parts) {
      const d = ((end - start) * p.length) / total;
      words.push({ text: p, start: startedAt + t * 1000, end: startedAt + (t + d) * 1000 });
      t += d;
    }
  }
  return words;
}
