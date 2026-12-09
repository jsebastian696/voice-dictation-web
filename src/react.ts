import { useCallback, useEffect, useRef, useState } from 'react';
import { createDictation, isDictationSupported, type Dictation, type DictationErrorCode, type DictationOptions } from './recognition';

export type { DictationErrorCode } from './recognition';

export interface UseDictationResult {
  start: () => void;
  stop: () => void;
  toggle: () => void;
  listening: boolean;
  /** What is being heard right now. */
  interim: string;
  error: DictationErrorCode | null;
  supported: boolean;
}

/**
 * React hook for dictation. Pair it with `insertFragment()` to write into a
 * controlled input with spoken punctuation:
 *
 * ```tsx
 * const [text, setText] = useState('');
 * const { toggle, listening, interim } = useDictation({
 *   lang: 'es-CO',
 *   onFinal: (t) => setText((v) => insertFragment(v, t, v.length, v.length, { lang: 'es-CO' }).value),
 * });
 * ```
 */
export function useDictation(options: Omit<DictationOptions, 'onStart' | 'onEnd' | 'onInterim' | 'onError'> = {}): UseDictationResult {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<DictationErrorCode | null>(null);
  const optsRef = useRef(options);
  optsRef.current = options;
  const ref = useRef<Dictation | null>(null);

  useEffect(() => () => ref.current?.abort(), []);

  const start = useCallback(() => {
    setError(null);
    const o = optsRef.current;
    ref.current = createDictation({
      ...o,
      onFinal: (t) => optsRef.current.onFinal?.(t),
      onStart: () => setListening(true),
      onInterim: setInterim,
      onError: setError,
      onEnd: () => {
        setListening(false);
        setInterim('');
      },
    });
    ref.current.start();
  }, []);
  const stop = useCallback(() => ref.current?.stop(), []);
  const toggle = useCallback(() => (ref.current?.listening ? stop() : start()), [start, stop]);

  return { start, stop, toggle, listening, interim, error, supported: isDictationSupported() };
}
