# voice-dictation-web

[![CI](https://github.com/jsebastian696/voice-dictation-web/actions/workflows/ci.yml/badge.svg)](https://github.com/jsebastian696/voice-dictation-web/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/voice-dictation-web.svg)](https://www.npmjs.com/package/voice-dictation-web)
[![licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

Agrega **dictado por voz** a cualquier `<input>`, `<textarea>` o `contenteditable` con una sola etiqueta.
Di *«coma»*, *«punto»*, *«nueva línea»* — o *"comma"*, *"period"* en inglés, *«vírgula»*, *«ponto»* en portugués — y la puntuación se escribe sola. Las frases empiezan con mayúscula y el texto va donde está el cursor.

**▶ Demo en vivo: [Español](https://jsebastian696.github.io/voice-dictation-web/?lang=es) · [English](https://jsebastian696.github.io/voice-dictation-web/?lang=en)** · [Read in English](README.md)

- **Una etiqueta:** `<dictation-button for="notas">` o simplemente `data-dictation` en tus campos.
- **Puntuación hablada** en español, inglés y portugués — los motores de los navegadores no lo hacen en estos idiomas.
- **Formato inteligente:** espacios correctos alrededor de los signos, mayúscula después de `. ? !`, y `¿…?` y `¡…!` bien puestos.
- **Inserta donde está el cursor** (o reemplaza la selección) y dispara `input`, así que los formularios de React, Vue y Angular se actualizan.
- **Sin dependencias, ~13 KB.** Usa la Web Speech API del navegador: sin servidor ni API key.
- **Un micrófono a la vez:** al empezar un dictado se detiene cualquier otro de la página; se apaga solo tras 15 s de silencio.

## Instalación

```bash
npm install voice-dictation-web
```

o

```html
<script src="https://cdn.jsdelivr.net/npm/voice-dictation-web/dist/voice-dictation.global.js"></script>
```

## Uso

### Sin código

Con la etiqueta `<script>`, todo campo con `data-dictation` recibe un botón de micrófono. El valor es el idioma (opcional):

```html
<textarea data-dictation="es-CO"></textarea>
<input data-dictation>   <!-- usa <html lang> o el idioma del navegador -->
```

### El elemento

```html
<textarea id="notas"></textarea>
<dictation-button for="notas" lang="es-CO"></dictation-button>
```

| Atributo           | Significado                                                     | Por defecto              |
|--------------------|-----------------------------------------------------------------|--------------------------|
| `for`              | id o selector del campo                                         | el campo anterior        |
| `lang`             | idioma BCP-47 (`es-CO`, `en-US`, `pt-BR`…)                       | `<html lang>` / navegador |
| `punctuation`      | `off` para apagar la puntuación hablada                         | encendida                |
| `capitalize`       | `sentence`, `fragment` u `off`                                  | `sentence`               |
| `single`           | se detiene tras la primera frase (campos cortos)               | —                        |
| `silence`          | ms de silencio antes de detenerse                               | `15000`                  |
| `show-unsupported` | deja el botón visible (deshabilitado) donde no hay dictado      | oculto                   |

Eventos: `dictation-start`, `dictation-text` (`detail.text`), `dictation-end`, `dictation-error` (`detail.code`, `detail.message`).
Personalízalo con `--dictation-size`, `--dictation-color`, `--dictation-active`, `--dictation-bg`, `--dictation-hover-bg`, o `::part(button)` / `::part(bubble)`.

Con un bundler: `import 'voice-dictation-web/element';` (y `attachDictation()` desde la misma entrada para el comportamiento de `data-dictation`).

### React

```tsx
import { useState } from 'react';
import { insertFragment } from 'voice-dictation-web';
import { useDictation } from 'voice-dictation-web/react';

function Notas() {
  const [texto, setTexto] = useState('');
  const { toggle, listening, interim } = useDictation({
    lang: 'es-CO',
    onFinal: (t) => setTexto((v) => insertFragment(v, t, v.length, v.length, { lang: 'es-CO' }).value),
  });
  return (
    <>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} />
      <button onClick={toggle}>{listening ? 'Detener' : '🎤'}</button>
      {interim && <small>{interim}</small>}
    </>
  );
}
```

### Solo el formateador (funciona también en Node)

```ts
import { formatFragment } from 'voice-dictation-web';

formatFragment('abre interrogación qué hora es cierra interrogación', '', { lang: 'es' });
// → '¿Qué hora es?'
formatFragment('hello comma how are you question mark', '', { lang: 'en' });
// → 'Hello, how are you?'
```

Sirve para corregir transcripciones de cualquier servicio de voz a texto.

## Comandos hablados

| | Español | Inglés | Portugués |
|---|---|---|---|
| `.` | punto · punto y seguido · punto final | period · full stop | ponto · ponto final |
| `,` | coma | comma | vírgula |
| `;` `:` | punto y coma · dos puntos | semicolon · colon | ponto e vírgula · dois pontos |
| `?` `!` | cierra interrogación / exclamación · signo de … | question mark · exclamation mark | ponto de interrogação / exclamação |
| `¿` `¡` | abre interrogación / exclamación | — | — |
| `(` `)` | abre / cierra paréntesis | open / close parenthesis | abre / fecha parênteses |
| `…` | puntos suspensivos | ellipsis | reticências |
| salto de línea | nueva línea · nuevo renglón · salto de línea · punto y aparte (`.` + ↵) | new line | nova linha |
| párrafo nuevo | nuevo párrafo | new paragraph | novo parágrafo |

¿Necesitas otras palabras? Pasa tu propio mapa: `formatFragment(texto, antes, { punctuation: { 'guion': '-' } })`.

> **Ojo con textos clínicos:** en español *«coma»* también es un término médico. Si tus usuarios la dictan como palabra, apaga la puntuación hablada (`punctuation="off"`) o pasa un mapa sin ella.

## Navegadores

La Web Speech API está en **Chrome, Edge y Safari** (escritorio y móvil). **Firefox no la tiene**: ahí el botón se oculta (o aparece deshabilitado con `show-unsupported`).
Algunos navegadores (Chrome, sobre todo) envían el audio al servicio de voz del fabricante, así que ahí el dictado necesita conexión. La página debe servirse por https (o `localhost`).

## Licencia

[MIT](LICENSE) © Juan Sebastian Nieto
