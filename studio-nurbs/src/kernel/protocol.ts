import type { Kernel } from "./types";

export type KernelMethod = keyof Kernel;

export interface KernelRequest<M extends KernelMethod = KernelMethod> {
  id: number;
  method: M;
  args: Parameters<Kernel[M]>;
}

export type KernelResponse =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string }
  | { id: -1; ok: true; result: "pret" }
  | { id: -1; ok: false; error: string };
