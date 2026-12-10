/// <reference lib="webworker" />
import init from "replicad-opencascadejs";
import wasmUrl from "replicad-opencascadejs/wasm?url";
import { OcctKernel } from "./occtKernel";
import type { KernelRequest, KernelResponse } from "./protocol";
import type { EntityMesh, Kernel } from "./types";

declare const self: DedicatedWorkerGlobalScope;

const ready: Promise<OcctKernel> = init({ locateFile: () => wasmUrl }).then((oc) => new OcctKernel(oc));

ready.then(
  () => post({ id: -1, ok: true, result: "pret" }),
  (e: unknown) => post({ id: -1, ok: false, error: `Chargement du noyau impossible : ${String(e)}` }),
);

// Les requêtes sont traitées une par une, dans l'ordre d'arrivée.
let chain: Promise<void> = Promise.resolve();

self.onmessage = (ev: MessageEvent<KernelRequest>) => {
  const req = ev.data;
  chain = chain.then(async () => {
    try {
      const kernel = await ready;
      const fn = kernel[req.method] as (...a: unknown[]) => Promise<unknown>;
      const result = await fn.apply(kernel, req.args as unknown[]);
      post({ id: req.id, ok: true, result }, transferables(req.method, result));
    } catch (e) {
      post({ id: req.id, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });
};

function post(msg: KernelResponse, transfer: Transferable[] = []): void {
  self.postMessage(msg, transfer);
}

function transferables(method: keyof Kernel, result: unknown): Transferable[] {
  if (method === "tessellate") {
    return (result as EntityMesh[]).flatMap((m) => [
      m.positions.buffer,
      m.normals.buffer,
      m.indices.buffer,
      ...m.lines.map((l) => l.buffer),
    ]);
  }
  if (method === "exportStep") return [(result as Uint8Array).buffer];
  return [];
}
