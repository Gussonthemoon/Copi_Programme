import type { TimedWord } from "./bundle";
import type { SpeechRequest, SpeechResponse } from "./speech.worker";
import { wordsFromChunks } from "./transcript";

const SAMPLE_RATE = 16_000;

export interface Utterance {
  text: string;
  words: TimedWord[];
}

/**
 * Voix en « appuyer pour parler » uniquement : le micro n'est ouvert que tant que
 * le bouton du stylet (ou la touche) est maintenu. Transcription locale.
 */
export class VoiceInput {
  private readonly worker = new Worker(new URL("./speech.worker.ts", import.meta.url), { type: "module" });
  private recorder: MediaRecorder | undefined;
  private stream: MediaStream | undefined;
  private startedAt = 0;
  private nextId = 1;
  private readonly pending = new Map<number, (r: SpeechResponse) => void>();

  constructor(private readonly onProgress: (text: string) => void) {
    this.worker.onmessage = (ev: MessageEvent<SpeechResponse>) => {
      const msg = ev.data;
      if ("progress" in msg) return this.onProgress(msg.progress);
      this.pending.get(msg.id)?.(msg);
      this.pending.delete(msg.id);
    };
  }

  /** Charge le modèle à l'avance (premier lancement : téléchargement). */
  warmup(): Promise<void> {
    return this.ask({ id: this.nextId++, warmup: true }).then(() => undefined);
  }

  get recording(): boolean {
    return this.recorder?.state === "recording";
  }

  async start(): Promise<void> {
    if (this.recording) return;
    this.stream ??= await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
    });
    this.recorder = new MediaRecorder(this.stream);
    this.startedAt = Date.now();
    this.recorder.start();
  }

  /** Arrête l'enregistrement, coupe le micro et renvoie la transcription horodatée. */
  async stop(): Promise<Utterance | undefined> {
    const rec = this.recorder;
    if (!rec || rec.state !== "recording") return undefined;
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    await new Promise<void>((res) => {
      rec.onstop = () => res();
      rec.stop();
    });
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = undefined;
    const audio = await decode(new Blob(chunks));
    if (audio.length < SAMPLE_RATE * 0.25) return undefined;
    const r = await this.ask({ id: this.nextId++, audio });
    if (!("ok" in r) || !r.ok) throw new Error("ok" in r && !r.ok ? r.error : "Transcription impossible.");
    return { text: r.text, words: wordsFromChunks(r.chunks, this.startedAt, audio.length / SAMPLE_RATE) };
  }

  private ask(req: SpeechRequest): Promise<SpeechResponse> {
    return new Promise((resolve) => {
      this.pending.set(req.id, resolve);
      this.worker.postMessage(req, "audio" in req ? [req.audio.buffer] : []);
    });
  }
}

async function decode(blob: Blob): Promise<Float32Array> {
  const ctx = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
  // decodeAudioData rééchantillonne à la fréquence du contexte (16 kHz).
  return buf.getChannelData(0).slice();
}
