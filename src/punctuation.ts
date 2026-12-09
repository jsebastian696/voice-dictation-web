/**
 * Spoken punctuation and smart formatting for dictated text. Pure functions:
 * no DOM, easy to test, usable in Node.
 */

export type Language = 'es' | 'en' | 'pt';

/** Map of spoken phrase → symbol. Phrases are matched case- and accent-insensitively. */
export type CommandMap = Record<string, string>;

const NEW_LINE = '\n';
const NEW_PARAGRAPH = '\n\n';

export const COMMANDS: Record<Language, CommandMap> = {
  es: {
    'punto y coma': ';',
    'punto y aparte': '.' + NEW_LINE,
    'punto aparte': '.' + NEW_LINE,
    'punto y seguido': '.',
    'punto final': '.',
    punto: '.',
    coma: ',',
    'dos puntos': ':',
    'puntos suspensivos': '…',
    'abre interrogacion': '¿',
    'abrir interrogacion': '¿',
    'cierra interrogacion': '?',
    'cerrar interrogacion': '?',
    'signo de interrogacion': '?',
    'abre exclamacion': '¡',
    'abrir exclamacion': '¡',
    'cierra exclamacion': '!',
    'cerrar exclamacion': '!',
    'signo de exclamacion': '!',
    'abre parentesis': '(',
    'abrir parentesis': '(',
    'cierra parentesis': ')',
    'cerrar parentesis': ')',
    'nueva linea': NEW_LINE,
    'nuevo renglon': NEW_LINE,
    'salto de linea': NEW_LINE,
    'nuevo parrafo': NEW_PARAGRAPH,
  },
  en: {
    'full stop': '.',
    period: '.',
    comma: ',',
    colon: ':',
    semicolon: ';',
    ellipsis: '…',
    'question mark': '?',
    'exclamation mark': '!',
    'exclamation point': '!',
    'open parenthesis': '(',
    'close parenthesis': ')',
    'new line': NEW_LINE,
    'new paragraph': NEW_PARAGRAPH,
  },
  pt: {
    'ponto e virgula': ';',
    'ponto final': '.',
    'ponto de interrogacao': '?',
    'ponto de exclamacao': '!',
    ponto: '.',
    virgula: ',',
    'dois pontos': ':',
    reticencias: '…',
    'abre parenteses': '(',
    'fecha parenteses': ')',
    'nova linha': NEW_LINE,
    'novo paragrafo': NEW_PARAGRAPH,
  },
};

/** `es-CO` → `es`. Unknown languages fall back to `null` (no spoken commands). */
export function baseLanguage(lang: string | undefined): Language | null {
  const base = (lang ?? '').slice(0, 2).toLowerCase();
  return base === 'es' || base === 'en' || base === 'pt' ? base : null;
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Symbols that attach to the previous word: `hola,` not `hola ,`. */
const CLOSING = new Set(['.', ',', ';', ':', '?', '!', ')', '…']);
/** Symbols that attach to the next word: `¿qué` not `¿ qué`. */
const OPENING = new Set(['¿', '¡', '(']);
/** After these the next word starts a sentence. */
const SENTENCE_END = /[.?!…¿¡]$/;

type Token = { kind: 'word' | 'symbol'; text: string };

function tokenize(fragment: string, commands: CommandMap): Token[] {
  const words = fragment.trim().split(/\s+/).filter(Boolean);
  const folded = words.map(fold);
  const phrases = Object.keys(commands)
    .map((k) => ({ key: fold(k), parts: fold(k).split(' '), symbol: commands[k]! }))
    .sort((a, b) => b.parts.length - a.parts.length);

  const tokens: Token[] = [];
  let i = 0;
  outer: while (i < words.length) {
    for (const p of phrases) {
      const n = p.parts.length;
      if (i + n > words.length) continue;
      let match = true;
      for (let j = 0; j < n; j++) {
        // Ignore punctuation the engine may already have glued to the word.
        if (folded[i + j]!.replace(/[.,;:?!¿¡]/g, '') !== p.parts[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        tokens.push({ kind: 'symbol', text: p.symbol });
        i += n;
        continue outer;
      }
    }
    tokens.push({ kind: 'word', text: words[i]! });
    i++;
  }
  return tokens;
}

const capitalizeFirst = (s: string) => s.replace(/^(\p{L})/u, (c) => c.toLocaleUpperCase());

/** Does the text before the caret end a sentence (or is it empty)? */
export function startsSentence(before: string): boolean {
  const t = before.replace(/[ \t]+$/, '');
  return t === '' || t.endsWith('\n') || SENTENCE_END.test(t);
}

export interface FormatOptions {
  /** BCP-47 language of the dictation; picks the spoken commands. */
  lang?: string;
  /** Turn spoken punctuation on/off, or pass your own command map. Default `true`. */
  punctuation?: boolean | CommandMap;
  /**
   * `sentence` (default): capitalize at the start of the text and after `. ? !`.
   * `fragment`: capitalize every dictated fragment. `false`: never.
   */
  capitalize?: 'sentence' | 'fragment' | false;
}

/**
 * Formats a dictated fragment so it can be inserted right after `before`
 * (the text that precedes the caret): applies spoken punctuation, fixes
 * spacing around symbols and capitalizes where a sentence starts.
 *
 * ```ts
 * formatFragment('hola coma cómo estás signo de interrogación', '', { lang: 'es' })
 * // → 'Hola, cómo estás?'
 * ```
 */
export function formatFragment(fragment: string, before = '', options: FormatOptions = {}): string {
  const lang = baseLanguage(options.lang);
  const p = options.punctuation ?? true;
  const commands: CommandMap = typeof p === 'object' ? p : p && lang ? COMMANDS[lang] : {};
  const capitalize = options.capitalize ?? 'sentence';

  const tokens = tokenize(fragment, commands);
  if (tokens.length === 0) return '';

  let out = '';
  let context = before;
  let attachNext = before === '' || /[\s(¿¡]$/.test(before);

  for (const t of tokens) {
    if (t.kind === 'symbol') {
      const sym = t.text;
      if (sym.startsWith('\n')) {
        out = out.replace(/[ \t]+$/, '') + sym;
        if (out === sym) context = context.replace(/[ \t]+$/, '');
        attachNext = true;
      } else if (CLOSING.has(sym[0]!)) {
        out = out.replace(/[ \t]+$/, '') + sym;
        attachNext = sym.endsWith('\n');
      } else if (OPENING.has(sym)) {
        out += (attachNext ? '' : ' ') + sym;
        attachNext = true;
      } else {
        out += (attachNext ? '' : ' ') + sym;
        attachNext = false;
      }
      continue;
    }

    let word = t.text;
    const sentence = startsSentence(context + out);
    const firstOfFragment = out.trim() === '';
    if ((capitalize === 'sentence' && sentence) || (capitalize === 'fragment' && firstOfFragment)) {
      word = capitalizeFirst(word);
    }
    out += (attachNext ? '' : ' ') + word;
    attachNext = false;
  }

  // A fragment that only closes something ("coma") must not start with a space.
  return out;
}

/**
 * Inserts a formatted fragment into `value` at `[start, end)` and returns the
 * new value and caret position.
 */
export function insertFragment(
  value: string,
  fragment: string,
  start: number = value.length,
  end: number = start,
  options: FormatOptions = {},
): { value: string; caret: number } {
  const before = value.slice(0, start);
  const after = value.slice(end);
  let piece = formatFragment(fragment, before, options);
  if (!piece) return { value, caret: start };
  // Keep one space between the insertion and a following word.
  if (after && !/^[\s.,;:?!)…]/.test(after) && !/[\s(¿¡]$/.test(piece)) piece += ' ';
  return { value: before + piece + after, caret: before.length + piece.length };
}
