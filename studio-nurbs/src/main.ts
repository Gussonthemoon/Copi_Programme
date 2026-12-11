import { Studio, type StudioView } from "./app/studio";
import { createTransport, storeApiKey, storedApiKey } from "./claude/client";
import { VOICE_CANCEL_WINDOW_MS } from "./config/defaults";
import { normalizeSpeech } from "./input/localCommands";
import { StylusInput } from "./input/stylus";
import { VoiceInput, type Utterance } from "./input/voice";
import { KernelClient } from "./kernel/kernelClient";
import { ProjectStore } from "./project/store";
import { chooseFolder, ensurePermission, LocalFolderStore, rememberedFolder } from "./storage/localFolder";
import { renderBudget, renderTimeline } from "./ui/panels";
import { Viewport } from "./viewport/viewport";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;

async function main(): Promise<void> {
  const message = $("message");
  const transcript = $("transcription");
  if (!("showDirectoryPicker" in window)) {
    message.textContent = "Studio NURBS nécessite Chrome ou Edge récent (accès aux dossiers locaux).";
    return;
  }

  const kernel = new KernelClient();
  const canvas = $<HTMLCanvasElement>("vue");
  const viewport = new Viewport(canvas);
  await viewport.init();

  const folder = await openFolder();
  $("projet").textContent = folder.name;
  const { store, report } = await ProjectStore.open(new LocalFolderStore(folder));

  let studio: Studio;
  let stylus: StylusInput;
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
    capture: (width, v) => viewport.capture(width, v),
    clearInk: () => stylus.clearInk(),
    removeLastInk: () => stylus.removeLastInk(),
    restoreLastInk: () => stylus.restoreLastInk(),
    showRawInk: (id) => stylus.showRawInk(id),
    toggleFullscreen,
    speak: (text) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "fr-FR";
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    },
  };

  message.textContent = "Chargement du noyau géométrique…";
  await kernel.ready;
  studio = new Studio({
    store,
    kernel,
    view,
    transportFor: createTransport,
    apiKey: { get: storedApiKey, set: storeApiKey },
  });
  await studio.rebuild();
  viewport.setView("trois-quarts avant"); // cadrage sur la maquette chargée
  message.textContent =
    report.skippedLines > 0 ? "Projet rouvert ; une écriture interrompue a été ignorée." : `Projet ouvert (${store.state.history.length} étapes).`;

  /** Toute erreur (écriture du dossier, noyau…) est affichée, jamais avalée. */
  const request = (text: string, words?: Utterance["words"]) =>
    studio.handleRequest(text, words).catch((e: unknown) => {
      message.textContent = `Erreur : ${e instanceof Error ? e.message : String(e)}`;
    });

  // ---------------------------------------------------------------- voix
  const voice = new VoiceInput((p) => (transcript.textContent = p));
  let pending: { utterance: Utterance; timer: number } | undefined;

  const send = (u: Utterance) => {
    transcript.textContent = "";
    request(u.text, u.words);
  };
  const talk = async (active: boolean) => {
    document.body.classList.toggle("ecoute", active);
    try {
      if (active) {
        transcript.textContent = "J'écoute…";
        await voice.start();
        return;
      }
      transcript.textContent = "Transcription…";
      const u = await voice.stop();
      if (!u || !u.text) {
        transcript.textContent = "";
        return;
      }
      // « annule » dit juste après une demande l'empêche de partir.
      if (pending && normalizeSpeech(u.text) === "annule") {
        clearTimeout(pending.timer);
        pending = undefined;
        transcript.textContent = "Demande annulée.";
        return;
      }
      if (pending) {
        clearTimeout(pending.timer);
        send(pending.utterance);
      }
      transcript.textContent = `« ${u.text} »`;
      const timer = window.setTimeout(() => {
        pending = undefined;
        send(u);
      }, VOICE_CANCEL_WINDOW_MS);
      pending = { utterance: u, timer };
    } catch (e) {
      transcript.textContent = `Micro ou transcription indisponible : ${e instanceof Error ? e.message : String(e)}`;
    }
  };

  // ---------------------------------------------------------------- stylet
  stylus = new StylusInput(canvas, viewport, {
    onStroke: (s) => studio.addStroke(s),
    onErase: () => studio.eraseLastStroke(),
    onTalk: (active) => void talk(active),
    // Second bouton : d'abord refuser un nettoyage de trait en attente, sinon annuler Claude.
    onUndo: () => {
      if (!studio.keepRawStroke()) void studio.undoLast();
    },
  });

  // ---------------------------------------------------------------- clavier
  const line = $<HTMLInputElement>("ligne");
  line.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    const text = line.value;
    line.value = "";
    request(text);
  });
  // Dessin : Ctrl+Z efface le dernier trait, Ctrl+Alt+Z le rétablit (hors ligne de texte,
  // où Ctrl+Z garde son rôle habituel sur le texte).
  window.addEventListener("keydown", (ev) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.shiftKey || ev.key.toLowerCase() !== "z" || document.activeElement === line) return;
    ev.preventDefault();
    if (ev.altKey) studio.restoreStroke();
    else studio.eraseLastStroke();
  });
  // Espace maintenu hors de la ligne de texte = appuyer pour parler.
  window.addEventListener("keydown", (ev) => {
    if (ev.code === "Space" && document.activeElement !== line && !ev.repeat) {
      ev.preventDefault();
      void talk(true);
    }
  });
  window.addEventListener("keyup", (ev) => {
    if (ev.code === "Space" && document.activeElement !== line) void talk(false);
  });
  addEventListener("beforeunload", () => void store.flush());
}

/** Bouton discret en bas à droite et Ctrl+L (Cmd+L sur Mac) : disponibles dès l'écran d'accueil. */
function setupFullscreen(): void {
  $("plein-ecran").addEventListener("click", (ev) => {
    ev.stopPropagation(); // ne pas déclencher le choix du dossier sur l'écran d'accueil
    toggleFullscreen();
  });
  window.addEventListener("keydown", (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && !ev.shiftKey && ev.key.toLowerCase() === "l") {
      ev.preventDefault(); // au lieu d'aller dans la barre d'adresse
      toggleFullscreen();
    }
  });
}

/** Plein écran de la page entière ; Échap ou Ctrl+L pour en sortir. */
function toggleFullscreen(): void {
  const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: "hide" });
  done.catch(() => ($("message").textContent = "Plein écran refusé par le navigateur : utilisez le bouton en bas à droite ou Ctrl+L."));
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

setupFullscreen();
void main().catch((e: unknown) => {
  $("message").textContent = `Erreur au démarrage : ${e instanceof Error ? e.message : String(e)}`;
});
