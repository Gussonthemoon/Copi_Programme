/**
 * Accès aux fichiers du dossier projet. Chemins relatifs, séparateur « / ».
 * Implémentations : dossier local (File System Access API) et mémoire (tests).
 */
export interface FileStore {
  read(path: string): Promise<Uint8Array | undefined>;
  /** Remplace le fichier en entier (l'ancien contenu reste intact si l'écriture échoue). */
  write(path: string, data: Uint8Array): Promise<void>;
  append(path: string, data: Uint8Array): Promise<void>;
  /** Noms des fichiers directement contenus dans le dossier (vide s'il n'existe pas). */
  list(dir: string): Promise<string[]>;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function readText(store: FileStore, path: string): Promise<string | undefined> {
  const data = await store.read(path);
  return data === undefined ? undefined : decoder.decode(data);
}

export function writeText(store: FileStore, path: string, text: string): Promise<void> {
  return store.write(path, encoder.encode(text));
}

export function appendText(store: FileStore, path: string, text: string): Promise<void> {
  return store.append(path, encoder.encode(text));
}

export class MemoryFileStore implements FileStore {
  readonly files = new Map<string, Uint8Array>();

  async read(path: string): Promise<Uint8Array | undefined> {
    const data = this.files.get(path);
    return data && data.slice();
  }

  async write(path: string, data: Uint8Array): Promise<void> {
    this.files.set(path, data.slice());
  }

  async append(path: string, data: Uint8Array): Promise<void> {
    const prev = this.files.get(path) ?? new Uint8Array();
    const next = new Uint8Array(prev.length + data.length);
    next.set(prev);
    next.set(data, prev.length);
    this.files.set(path, next);
  }

  async list(dir: string): Promise<string[]> {
    const prefix = dir.endsWith("/") ? dir : `${dir}/`;
    return [...this.files.keys()]
      .filter((k) => k.startsWith(prefix) && !k.slice(prefix.length).includes("/"))
      .map((k) => k.slice(prefix.length));
  }
}
