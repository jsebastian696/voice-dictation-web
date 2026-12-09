import { describe, expect, it, vi } from 'vitest';
import { createDictation, normalizeError, type RecognitionLike } from '../src';

class FakeRecognition implements RecognitionLike {
  static last: FakeRecognition | null = null;
  lang = '';
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: RecognitionLike['onresult'] = null;
  onerror: RecognitionLike['onerror'] = null;
  onend: RecognitionLike['onend'] = null;
  onstart: RecognitionLike['onstart'] = null;
  started = false;
  constructor() {
    FakeRecognition.last = this;
  }
  start() {
    this.started = true;
    this.onstart?.();
  }
  stop() {
    this.onend?.();
  }
  abort() {
    this.onerror?.({ error: 'aborted' });
    this.onend?.();
  }
  say(chunks: Array<[string, boolean]>) {
    const results = chunks.map(([t, isFinal]) => Object.assign([{ transcript: t, confidence: 1 }], { isFinal }));
    this.onresult?.({ resultIndex: 0, results: results as never });
  }
}

describe('createDictation', () => {
  it('configures the engine and reports final and interim text', () => {
    const onFinal = vi.fn();
    const onInterim = vi.fn();
    const d = createDictation({ lang: 'es-CO', recognition: FakeRecognition, onFinal, onInterim });
    d.start();
    const r = FakeRecognition.last!;
    expect(r.lang).toBe('es-CO');
    expect(r.continuous).toBe(true);
    expect(r.interimResults).toBe(true);
    expect(d.listening).toBe(true);
    r.say([
      ['  hola mundo ', true],
      ['cómo', false],
    ]);
    expect(onFinal).toHaveBeenCalledWith('hola mundo');
    expect(onInterim).toHaveBeenLastCalledWith('cómo');
    d.stop();
    expect(d.listening).toBe(false);
  });

  it('only one dictation listens at a time', () => {
    const endA = vi.fn();
    const a = createDictation({ recognition: FakeRecognition, onEnd: endA });
    const b = createDictation({ recognition: FakeRecognition });
    a.start();
    b.start();
    expect(endA).toHaveBeenCalledTimes(1);
    expect(a.listening).toBe(false);
    expect(b.listening).toBe(true);
    b.stop();
  });

  it('aborted is not reported as an error', () => {
    const onError = vi.fn();
    const d = createDictation({ recognition: FakeRecognition, onError });
    d.start();
    d.abort();
    expect(onError).not.toHaveBeenCalled();
  });

  it('reports unsupported browsers', () => {
    const onError = vi.fn();
    const onEnd = vi.fn();
    createDictation({ onError, onEnd }).start();
    expect(onError).toHaveBeenCalledWith('unsupported');
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('stops after the silence timeout', () => {
    vi.useFakeTimers();
    const onEnd = vi.fn();
    const d = createDictation({ recognition: FakeRecognition, silenceTimeoutMs: 1000, onEnd });
    d.start();
    vi.advanceTimersByTime(999);
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('normalizeError', () => {
  it.each([
    ['not-allowed', 'not-allowed'],
    ['service-not-allowed', 'not-allowed'],
    ['audio-capture', 'no-microphone'],
    ['network', 'network'],
    ['no-speech', 'no-speech'],
    ['whatever', 'unknown'],
  ])('%s → %s', (input, out) => {
    expect(normalizeError(input)).toBe(out);
  });
});
