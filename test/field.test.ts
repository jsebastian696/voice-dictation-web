// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { insertIntoField } from '../src';

describe('insertIntoField', () => {
  it('inserts at the caret of a focused textarea and fires input', () => {
    const ta = document.createElement('textarea');
    document.body.append(ta);
    ta.value = 'Hola mundo';
    ta.focus();
    ta.setSelectionRange(4, 4);
    const onInput = vi.fn();
    ta.addEventListener('input', onInput);
    insertIntoField(ta, 'querido', { lang: 'es' });
    expect(ta.value).toBe('Hola querido mundo');
    expect(ta.selectionStart).toBe(12);
    expect(onInput).toHaveBeenCalledTimes(1);
  });

  it('appends when the field is not focused', () => {
    const input = document.createElement('input');
    document.body.append(input);
    input.value = 'Nota';
    insertIntoField(input, 'final punto', { lang: 'es' });
    expect(input.value).toBe('Nota final.');
  });

  it('writes into contenteditable', () => {
    const div = document.createElement('div');
    div.contentEditable = 'true';
    div.textContent = '';
    insertIntoField(div, 'hola coma mundo', { lang: 'es' });
    expect(div.textContent).toBe('Hola, mundo');
  });
});
