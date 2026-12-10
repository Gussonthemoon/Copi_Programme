import type { Command } from "../commands/command";
import type { KernelMethod, KernelRequest, KernelResponse } from "./protocol";
import type { CommandOutcome, EntityInfo, EntityMesh, Kernel } from "./types";

/** Façade du noyau côté interface : chaque appel part dans le Worker. */
export class KernelClient implements Kernel {
  private readonly worker: Worker;
  private nextId = 1;
  private readonly pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  readonly ready: Promise<void>;

  constructor() {
    this.worker = new Worker(new URL("./kernel.worker.ts", import.meta.url), { type: "module" });
    let markReady!: () => void;
    let markFailed!: (e: Error) => void;
    this.ready = new Promise((res, rej) => {
      markReady = res;
      markFailed = rej;
    });
    this.worker.onmessage = (ev: MessageEvent<KernelResponse>) => {
      const msg = ev.data;
      if (msg.id === -1) {
        if (msg.ok) markReady();
        else markFailed(new Error(msg.error));
        return;
      }
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      if (msg.ok) p.resolve(msg.result);
      else p.reject(new Error(msg.error));
    };
    this.worker.onerror = (ev) => markFailed(new Error(ev.message));
  }

  reset(): Promise<void> {
    return this.call("reset", []);
  }
  execute(command: Command, ids?: readonly string[]): Promise<CommandOutcome> {
    return this.call("execute", [command, ids]);
  }
  entities(): Promise<EntityInfo[]> {
    return this.call("entities", []);
  }
  tessellate(ids: readonly string[], deflectionMm: number): Promise<EntityMesh[]> {
    return this.call("tessellate", [ids, deflectionMm]);
  }
  exportStep(ids?: readonly string[]): Promise<Uint8Array> {
    return this.call("exportStep", [ids]);
  }
  importStep(data: Uint8Array): Promise<EntityInfo[]> {
    return this.call("importStep", [data]);
  }

  private call<M extends KernelMethod, R>(method: M, args: KernelRequest<M>["args"]): Promise<R> {
    const id = this.nextId++;
    return new Promise<R>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.worker.postMessage({ id, method, args } satisfies KernelRequest<M>);
    });
  }
}
