import type { FileStore } from "./fileStore";

/**
 * Dossier projet sur l'ordinateur de l'utilisateur (File System Access API,
 * Chrome/Edge). Rien ne quitte la machine.
 */
export class LocalFolderStore implements FileStore {
  constructor(readonly root: FileSystemDirectoryHandle) {}

  async read(path: string): Promise<Uint8Array | undefined> {
    const file = await this.fileHandle(path, false);
    if (!file) return undefined;
    return new Uint8Array(await (await file.getFile()).arrayBuffer());
  }

  async write(path: string, data: Uint8Array): Promise<void> {
    const file = await this.fileHandle(path, true);
    // L'écriture se fait dans un fichier temporaire, substitué à la fermeture.
    const w = await file!.createWritable({ keepExistingData: false });
    await w.write(data as Uint8Array<ArrayBuffer>);
    await w.close();
  }

  async append(path: string, data: Uint8Array): Promise<void> {
    const file = await this.fileHandle(path, true);
    const size = (await file!.getFile()).size;
    const w = await file!.createWritable({ keepExistingData: true });
    await w.write({ type: "write", position: size, data: data as Uint8Array<ArrayBuffer> });
    await w.close();
  }

  async list(dir: string): Promise<string[]> {
    const handle = await this.dirHandle(dir, false);
    if (!handle) return [];
    const names: string[] = [];
    for await (const [name, entry] of handle.entries()) {
      if (entry.kind === "file") names.push(name);
    }
    return names;
  }

  private async dirHandle(dir: string, create: boolean): Promise<FileSystemDirectoryHandle | undefined> {
    let h = this.root;
    for (const part of dir.split("/").filter(Boolean)) {
      try {
        h = await h.getDirectoryHandle(part, { create });
      } catch (e) {
        if (!create && e instanceof DOMException && e.name === "NotFoundError") return undefined;
        throw e;
      }
    }
    return h;
  }

  private async fileHandle(path: string, create: boolean): Promise<FileSystemFileHandle | undefined> {
    const parts = path.split("/");
    const name = parts.pop()!;
    const dir = await this.dirHandle(parts.join("/"), create);
    if (!dir) return undefined;
    try {
      return await dir.getFileHandle(name, { create });
    } catch (e) {
      if (!create && e instanceof DOMException && e.name === "NotFoundError") return undefined;
      throw e;
    }
  }
}

const DB = "studio-nurbs";
const KEY = "dossier-projet";

/** Retrouve le dossier choisi au premier lancement (poignée conservée dans IndexedDB). */
export async function rememberedFolder(): Promise<FileSystemDirectoryHandle | undefined> {
  return idb<FileSystemDirectoryHandle | undefined>("readonly", (s) => s.get(KEY));
}

export async function chooseFolder(): Promise<FileSystemDirectoryHandle> {
  const handle = await window.showDirectoryPicker({ id: "studio-nurbs", mode: "readwrite" });
  await idb("readwrite", (s) => s.put(handle, KEY));
  return handle;
}

/** Doit être appelé suite à un geste utilisateur si la permission a expiré. */
export async function ensurePermission(handle: FileSystemDirectoryHandle): Promise<boolean> {
  const opts = { mode: "readwrite" } as const;
  if ((await handle.queryPermission(opts)) === "granted") return true;
  return (await handle.requestPermission(opts)) === "granted";
}

function idb<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("poignees");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("poignees", mode);
      const req = op(tx.objectStore("poignees"));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => reject(req.error);
    };
  });
}
