import { Studio, type StudioView } from "./app/studio";
import { KernelClient } from "./kernel/kernelClient";
import { ProjectStore } from "./project/store";
import { chooseFolder, ensurePermission, LocalFolderStore, rememberedFolder } from "./storage/localFolder";
import { renderBudget, renderTimeline } from "./ui/panels";
import { Viewport } from "./viewport/viewport";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function main(): Promise<void> {
  const message = $("message");
  if (!("showDirectoryPicker" in window) || !("gpu" in navigator)) {
    message.textContent = "Studio NURBS nécessite Chrome ou Edge récent (WebGPU et accès aux dossiers locaux).";
    return;
  }

  const kernel = new KernelClient();
  const viewport = new Viewport($<HTMLCanvasElement>("vue"));
  await viewport.init();

  const folder = await openFolder();
  const { store, report } = await ProjectStore.open(new LocalFolderStore(folder));

  let studio: Studio;
  const view: StudioView = {
    showMessage: (t) => (message.textContent = t),
    showBudget: (s) => renderBudget($("budget"), s),
    showTimeline: (steps, cursor) => renderTimeline($("frise"), steps, cursor, (c) => void studio.moveTo(c)),
    refreshGeometry: async () => {
      const ids = (await kernel.entities()).map((e) => e.id);
      viewport.setMeshes(await kernel.tessellate(ids, 0.3));
    },
    setView: (v) => viewport.setView(v),
    setDisplay: (mode, on) =>
      (message.textContent = `Affichage « ${mode} » ${on ? "activé" : "désactivé"} (analyse zébra à venir).`),
  };

  message.textContent = "Chargement du noyau géométrique…";
  await kernel.ready;
  studio = new Studio(store, kernel, view);
  await studio.rebuild();
  message.textContent =
    report.skippedLines > 0
      ? "Projet rouvert ; une écriture interrompue a été ignorée."
      : `Projet ouvert (${store.state.history.length} étapes).`;

  const line = $<HTMLInputElement>("ligne");
  line.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    const text = line.value;
    line.value = "";
    void studio.handleRequest(text);
  });
  addEventListener("beforeunload", () => void store.flush());
}

/** Dossier projet : celui choisi au premier lancement, ou choix par un geste de l'utilisateur. */
async function openFolder(): Promise<FileSystemDirectoryHandle> {
  const remembered = await rememberedFolder();
  if (remembered && (await remembered.queryPermission({ mode: "readwrite" })) === "granted") return remembered;
  const screen = $("accueil");
  if (remembered) $("accueil-texte").textContent = `Touchez l'écran pour rouvrir le projet « ${remembered.name} ».`;
  screen.hidden = false;
  return new Promise((resolve) => {
    screen.addEventListener("click", async function pick() {
      try {
        const handle = remembered && (await ensurePermission(remembered)) ? remembered : await chooseFolder();
        screen.hidden = true;
        screen.removeEventListener("click", pick);
        resolve(handle);
      } catch {
        // Choix annulé : l'écran d'accueil reste affiché.
      }
    });
  });
}

void main().catch((e: unknown) => {
  $("message").textContent = `Erreur au démarrage : ${e instanceof Error ? e.message : String(e)}`;
});
