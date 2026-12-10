import { defineConfig } from "vitest/config";

// L'isolation cross-origin active SharedArrayBuffer (WASM multi-thread) dans les workers.
const isolation = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
  server: { headers: isolation },
  preview: { headers: isolation },
  worker: { format: "es" },
  optimizeDeps: { exclude: ["replicad-opencascadejs", "@huggingface/transformers"] },
  build: { target: "es2022" },
  test: { environment: "node", include: ["src/**/*.test.ts"], testTimeout: 30_000 },
});
