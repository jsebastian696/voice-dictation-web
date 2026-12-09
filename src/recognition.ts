/**
 * Thin, typed wrapper around the Web Speech API (`SpeechRecognition`).
 * Only one dictation runs at a time on the page: starting a new one stops the previous.
 */

// Minimal local types: the API is not in TypeScript's DOM lib everywhere.
interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}
interface RecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: RecognitionAlternative;
}
interface RecognitionResultList {
  readonly length: number;
  [index: number]: RecognitionResult;
}
export interface RecognitionEventLike {
  resultIndex: number;
  results: RecognitionResultList;
}
export interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionEventLike) => void) | null;
  onerror: ((e: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
export type RecognitionCtor = new () => RecognitionLike;

/** Normalized error codes. */
export type DictationErrorCode =
  | 'unsupported' // the browser has no Web Speech API (e.g. Firefox)
  | 'not-allowed' // microphone permission denied
  | 'no-microphone' // no microphone found
  | 'network' // some browsers transcribe in the cloud: no connection
  | 'no-speech' // nothing was heard
  | 'language-not-supported'
  | 'aborted'
  | 'unknown';

export function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** `true` when the browser can dictate (Chrome, Edge, Safari; not Firefox). */
export function isDictationSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export function normalizeError(error: string | undefined): DictationErrorCode {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'not-allowed';
    case 'audio-capture':
      return 'no-microphone';
    case 'network':
      return 'network';
    case 'no-speech':
      return 'no-speech';
    case 'language-not-supported':
      return 'language-not-supported';
    case 'aborted':
      return 'aborted';
    default:
      return 'unknown';
  }
}

export interface DictationOptions {
  /** BCP-47 language, e.g. `es-CO`, `en-US`, `pt-BR`. Default: `<html lang>` or the browser language. */
  lang?: string;
  /** Keep listening across pauses (long texts). Default `true`. */
  continuous?: boolean;
  /** Stop after this many ms without hearing anything. Default 15 000. `0` disables it. */
  silenceTimeoutMs?: number;
  /** A finished phrase. */
  onFinal?: (text: string) => void;
  /** The phrase being heard right now (changes as you speak). */
  onInterim?: (text: string) => void;
  onStart?: () => void;
  /** Always called once when listening stops, for any reason. */
  onEnd?: () => void;
  onError?: (code: DictationErrorCode) => void;
  /** Inject a SpeechRecognition implementation (tests, polyfills). */
  recognition?: RecognitionCtor;
}

export interface Dictation {
  start(): void;
  /** Stops and delivers what was already heard. */
  stop(): void;
  /** Stops and discards pending audio. */
  abort(): void;
  readonly listening: boolean;
}

let active: Dictation | null = null;

export function defaultLang(): string {
  if (typeof document !== 'undefined' && document.documentElement.lang) return document.documentElement.lang;
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language;
  return 'en-US';
}

/**
 * Creates a dictation session.
 *
 * ```ts
 * const d = createDictation({ lang: 'es-CO', onFinal: (t) => console.log(t) });
 * d.start();
 * ```
 */
export function createDictation(options: DictationOptions = {}): Dictation {
  let rec: RecognitionLike | null = null;
  let listening = false;
  let silence: ReturnType<typeof setTimeout> | null = null;

  const clearSilence = () => {
    if (silence) clearTimeout(silence);
    silence = null;
  };
  const armSilence = () => {
    clearSilence();
    const ms = options.silenceTimeoutMs ?? 15_000;
    if (ms > 0) silence = setTimeout(() => rec?.stop(), ms);
  };

  const self: Dictation = {
    get listening() {
      return listening;
    },
    start() {
      if (listening) return;
      const Ctor = options.recognition ?? getRecognitionCtor();
      if (!Ctor) {
        options.onError?.('unsupported');
        options.onEnd?.();
        return;
      }
      if (active && active !== self) active.abort();
      active = self;

      const r = new Ctor();
      rec = r;
      r.lang = options.lang ?? defaultLang();
      r.continuous = options.continuous ?? true;
      r.interimResults = true;
      r.maxAlternatives = 1;

      r.onstart = () => {
        options.onStart?.();
        armSilence();
      };
      r.onresult = (e) => {
        armSilence();
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const result = e.results[i]!;
          const text = result[0]?.transcript ?? '';
          if (result.isFinal) {
            if (text.trim()) options.onFinal?.(text.trim());
          } else {
            interim += text;
          }
        }
        options.onInterim?.(interim.trim());
      };
      r.onerror = (e) => {
        const code = normalizeError(e.error);
        if (code !== 'aborted') options.onError?.(code);
      };
      r.onend = () => {
        if (rec !== r) return;
        clearSilence();
        listening = false;
        rec = null;
        if (active === self) active = null;
        options.onInterim?.('');
        options.onEnd?.();
      };

      listening = true;
      try {
        r.start();
      } catch {
        listening = false;
        rec = null;
        options.onError?.('unknown');
        options.onEnd?.();
      }
    },
    stop() {
      rec?.stop();
    },
    abort() {
      rec?.abort();
    },
  };
  return self;
}
