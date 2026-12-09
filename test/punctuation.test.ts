import { describe, expect, it } from 'vitest';
import { baseLanguage, formatFragment, insertFragment, startsSentence } from '../src';

const es = { lang: 'es-CO' };

describe('formatFragment — Spanish', () => {
  it('applies spoken punctuation and capitalizes the sentence', () => {
    expect(formatFragment('hola coma cómo estás signo de interrogación', '', es)).toBe('Hola, cómo estás?');
  });
  it('handles opening marks', () => {
    expect(formatFragment('abre interrogación qué hora es cierra interrogación', '', es)).toBe('¿Qué hora es?');
    expect(formatFragment('abre exclamación hola cierra exclamación', '', es)).toBe('¡Hola!');
  });
  it('prefers the longest command (punto y coma vs punto)', () => {
    expect(formatFragment('uno punto y coma dos punto', '', es)).toBe('Uno; dos.');
  });
  it('matches commands without accents and in any case', () => {
    expect(formatFragment('fin Punto Y Aparte siguiente', '', es)).toBe('Fin.\nSiguiente');
  });
  it('capitalizes after a period inside the fragment', () => {
    expect(formatFragment('dolor de cabeza punto refiere fiebre', '', es)).toBe('Dolor de cabeza. Refiere fiebre');
  });
  it('new line and new paragraph', () => {
    expect(formatFragment('uno nueva línea dos nuevo párrafo tres', '', es)).toBe('Uno\nDos\n\nTres');
  });
  it('parentheses attach to their words', () => {
    expect(formatFragment('dosis abre paréntesis diaria cierra paréntesis', '', es)).toBe('Dosis (diaria)');
  });
});

describe('formatFragment — context', () => {
  it('adds a leading space and keeps lowercase mid-sentence', () => {
    expect(formatFragment('y luego', 'Hola', es)).toBe(' y luego');
  });
  it('capitalizes after a previous sentence', () => {
    expect(formatFragment('nuevo tema', 'Listo.', es)).toBe(' Nuevo tema');
    expect(formatFragment('nuevo tema', 'Listo. ', es)).toBe('Nuevo tema');
  });
  it('a fragment that is only punctuation attaches to the previous text', () => {
    expect(formatFragment('coma', 'Hola', es)).toBe(',');
    expect(formatFragment('punto', 'Hola ', es)).toBe('.');
  });
  it('fragment capitalization mode', () => {
    expect(formatFragment('y luego', 'Hola', { ...es, capitalize: 'fragment' })).toBe(' Y luego');
  });
  it('can disable capitalization and punctuation', () => {
    expect(formatFragment('hola coma mundo', '', { ...es, capitalize: false, punctuation: false })).toBe('hola coma mundo');
  });
  it('accepts a custom command map', () => {
    expect(formatFragment('a guion b', '', { lang: 'es', punctuation: { guion: '-' } })).toBe('A - b');
  });
  it('ignores punctuation the engine already added', () => {
    expect(formatFragment('hola, punto', '', es)).toBe('Hola,.');
  });
});

describe('other languages', () => {
  it('English', () => {
    expect(formatFragment('hello comma how are you question mark', '', { lang: 'en-US' })).toBe('Hello, how are you?');
  });
  it('Portuguese', () => {
    expect(formatFragment('olá vírgula tudo bem ponto de interrogação', '', { lang: 'pt-BR' })).toBe('Olá, tudo bem?');
  });
  it('unknown languages get no spoken commands but still capitalize', () => {
    expect(formatFragment('bonjour virgule', '', { lang: 'fr-FR' })).toBe('Bonjour virgule');
  });
  it('baseLanguage', () => {
    expect(baseLanguage('es-CO')).toBe('es');
    expect(baseLanguage('PT')).toBe('pt');
    expect(baseLanguage('de-DE')).toBeNull();
    expect(baseLanguage(undefined)).toBeNull();
  });
});

describe('startsSentence', () => {
  it.each([
    ['', true],
    ['Hola.', true],
    ['Hola. ', true],
    ['¿', true],
    ['línea\n', true],
    ['Hola', false],
    ['Hola,', false],
  ])('%j → %s', (before, expected) => {
    expect(startsSentence(before)).toBe(expected);
  });
});

describe('insertFragment', () => {
  it('appends at the end', () => {
    expect(insertFragment('Hola', 'mundo', undefined, undefined, es)).toEqual({ value: 'Hola mundo', caret: 10 });
  });
  it('inserts in the middle and keeps a space before the next word', () => {
    const r = insertFragment('Hola mundo', 'querido', 5, 5, es);
    expect(r.value).toBe('Hola querido mundo');
    expect(r.caret).toBe(13); // after the space, ready for the next phrase
  });
  it('replaces a selection', () => {
    expect(insertFragment('Hola XXX mundo', 'gran', 5, 8, es).value).toBe('Hola gran mundo');
  });
  it('does not add a space before following punctuation', () => {
    expect(insertFragment('Hola.', 'mundo', 4, 4, es).value).toBe('Hola mundo.');
  });
  it('empty fragment changes nothing', () => {
    expect(insertFragment('Hola', '   ', 4, 4, es)).toEqual({ value: 'Hola', caret: 4 });
  });
});
