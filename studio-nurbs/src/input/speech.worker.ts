/// <reference lib="webworker" />
import { pipeline, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import { SPEECH_MODEL } from "../config/defaults";
import type { AsrChunk } from "./transcript";

declare const self: DedicatedWorkerGlobalScope;

export type SpeechRequest = { id: number; audio: Float32Array } | { id: number; warmup: true };
export type SpeechResponse =
  | { id: number; ok: true; text: string; chunks: AsrChunk[] }
  | { id: number; ok: false; error: string }
  | { id: -1; progress: string };

let asr: Promise<AutomaticSpeechRecognitionPipeline> | undefined;

function load(): Promise<AutomaticSpeechRecognitionPipeline> {
  asr ??= pipeline("automatic-speech-recognition", SPEECH_MODEL, {
    device: "webgpu",
    dtype: { encoder_model: "fp32", decoder_model_merged: "q4" },
    progress_callback: (p: { status: string; progress?: number }) => {
      if (p.status === "progress" && p.progress !== undefined) {
        self.postMessage({ id: -1, progress: `Téléchargement du modèle vocal : ${Math.round(p.progress)} %` } satisfies SpeechResponse);
      }
    },
  }) as Promise<AutomaticSpeechRecognitionPipeline>;
  return asr;
}

self.onmessage = async (ev: MessageEvent<SpeechRequest>) => {
  const req = ev.data;
  try {
    const run = await load();
    if ("warmup" in req) {
      self.postMessage({ id: req.id, ok: true, text: "", chunks: [] } satisfies SpeechResponse);
      return;
    }
    const out = (await run(req.audio, {
      language: "french",
      task: "transcribe",
      return_timestamps: "word",
      chunk_length_s: 30,
    })) as { text: string; chunks?: AsrChunk[] };
    self.postMessage({ id: req.id, ok: true, text: out.text.trim(), chunks: out.chunks ?? [] } satisfies SpeechResponse);
  } catch (e) {
    self.postMessage({ id: req.id, ok: false, error: e instanceof Error ? e.message : String(e) } satisfies SpeechResponse);
  }
};
