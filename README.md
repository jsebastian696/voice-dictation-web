# voice-dictation-web

[![CI](https://github.com/jsebastian696/voice-dictation-web/actions/workflows/ci.yml/badge.svg)](https://github.com/jsebastian696/voice-dictation-web/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/voice-dictation-web.svg)](https://www.npmjs.com/package/voice-dictation-web)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

Add **voice dictation** to any `<input>`, `<textarea>` or `contenteditable` with one tag.
Say *"comma"*, *"period"*, *"new line"* — or *"coma"*, *"punto"*, *"nueva línea"* in Spanish, *"vírgula"*, *"ponto"* in Portuguese — and the punctuation is written for you. Sentences are capitalized, text goes where the caret is.

**[▶ Live demo](https://jsebastian696.github.io/voice-dictation-web/)** · [Español](#español)

- **One tag:** `<dictation-button for="notes">` or just `data-dictation` on your fields.
- **Spoken punctuation** in Spanish, English and Portuguese — the browser engines don't do this for these languages.
- **Smart formatting:** spacing around symbols, capital letters after `. ? !`, `¿…?` and `¡…!` done right.
- **Inserts at the caret** (or replaces the selection) and fires `input`, so React, Vue and Angular forms update.
- **No dependencies, ~13 KB.** Uses the browser's Web Speech API: no server, no API key.
- **One mic at a time:** starting a dictation stops any other on the page; stops by itself after 15 s of silence.

## Install

```bash
npm install voice-dictation-web
```

or

```html
<script src="https://cdn.jsdelivr.net/npm/voice-dictation-web/dist/voice-dictation.global.js"></script>
```

## Usage

### Zero code

With the `<script>` tag, every field with `data-dictation` gets a microphone button. The value is the language (optional):

```html
<textarea data-dictation="es-CO"></textarea>
<input data-dictation>   <!-- uses <html lang> or the browser language -->
```

### The element

```html
<textarea id="notes"></textarea>
<dictation-button for="notes" lang="en-US"></dictation-button>
```

| Attribute          | Meaning                                                        | Default                |
|--------------------|----------------------------------------------------------------|------------------------|
| `for`              | id or selector of the field                                    | previous sibling field |
| `lang`             | BCP-47 language (`es-CO`, `en-US`, `pt-BR`…)                   | `<html lang>` / browser |
| `punctuation`      | `off` to disable spoken punctuation                            | on                     |
| `capitalize`       | `sentence`, `fragment` or `off`                                | `sentence`             |
| `single`           | stop after the first phrase (short inputs)                     | —                      |
| `silence`          | ms of silence before stopping                                  | `15000`                |
| `show-unsupported` | keep the button visible (disabled) where dictation isn't available | hidden             |

Events: `dictation-start`, `dictation-text` (`detail.text`), `dictation-end`, `dictation-error` (`detail.code`, `detail.message`).
Style it with `--dictation-size`, `--dictation-color`, `--dictation-active`, `--dictation-bg`, `--dictation-hover-bg`, or `::part(button)` / `::part(bubble)`.

With a bundler: `import 'voice-dictation-web/element';` (and `attachDictation()` from the same entry for the `data-dictation` behaviour).

### React

```tsx
import { useState } from 'react';
import { insertFragment } from 'voice-dictation-web';
import { useDictation } from 'voice-dictation-web/react';

function Notes() {
  const [text, setText] = useState('');
  const { toggle, listening, interim } = useDictation({
    lang: 'es-CO',
    onFinal: (t) => setText((v) => insertFragment(v, t, v.length, v.length, { lang: 'es-CO' }).value),
  });
  return (
    <>
      <textarea value={text} onChange={(e) => setText(e.target.value)} />
      <button onClick={toggle}>{listening ? 'Stop' : '🎤'}</button>
      {interim && <small>{interim}</small>}
    </>
  );
}
```

### Just the formatter (works in Node too)

```ts
import { formatFragment } from 'voice-dictation-web';

formatFragment('abre interrogación qué hora es cierra interrogación', '', { lang: 'es' });
// → '¿Qué hora es?'
formatFragment('hello comma how are you question mark', '', { lang: 'en' });
// → 'Hello, how are you?'
```

Useful to post-process transcripts from any speech-to-text service.

## Spoken commands

| | Spanish | English | Portuguese |
|---|---|---|---|
| `.` | punto · punto y seguido · punto final | period · full stop | ponto · ponto final |
| `,` | coma | comma | vírgula |
| `;` `:` | punto y coma · dos puntos | semicolon · colon | ponto e vírgula · dois pontos |
| `?` `!` | cierra interrogación / exclamación · signo de … | question mark · exclamation mark | ponto de interrogação / exclamação |
| `¿` `¡` | abre interrogación / exclamación | — | — |
| `(` `)` | abre / cierra paréntesis | open / close parenthesis | abre / fecha parênteses |
| `…` | puntos suspensivos | ellipsis | reticências |
| new line | nueva línea · nuevo renglón · salto de línea · punto y aparte (`.` + ↵) | new line | nova linha |
| new paragraph | nuevo párrafo | new paragraph | novo parágrafo |

Need different words? Pass your own map: `formatFragment(text, before, { punctuation: { 'guion': '-' } })`.

> **Heads-up for clinical text:** in Spanish *"coma"* is also a medical term. If your users dictate it as a word, turn spoken punctuation off (`punctuation="off"`) or pass a map without it.

## Browser support

The Web Speech API is available in **Chrome, Edge and Safari** (desktop and mobile). **Firefox does not support it**: there the button hides itself (or shows disabled with `show-unsupported`).
Some browsers (Chrome notably) send the audio to the vendor's speech service, so dictation needs a connection there. The page must be served over https (or `localhost`).

## License

[MIT](LICENSE) © Juan Sebastian Nieto

---

## Español

Agrega **dictado por voz** a cualquier campo con una etiqueta. Di «coma», «punto», «nueva línea», «abre interrogación»… y la puntuación se escribe sola; las mayúsculas también.

```html
<script src="https://cdn.jsdelivr.net/npm/voice-dictation-web/dist/voice-dictation.global.js"></script>

<textarea data-dictation="es-CO"></textarea>
```

- Inserta el texto donde está el cursor y avisa al formulario (React, Vue, Angular).
- Funciona en Chrome, Edge y Safari. Firefox no tiene dictado.
- En textos clínicos, «coma» también es una palabra médica: si la dictan como palabra, apaga la puntuación hablada con `punctuation="off"`.
