// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { attachDictation, DictationButton } from '../src/element';

describe('<dictation-button>', () => {
  it('is registered and hides itself where dictation is unsupported', () => {
    document.body.innerHTML = '<textarea id="t"></textarea><dictation-button for="t"></dictation-button>';
    const b = document.querySelector('dictation-button') as DictationButton;
    expect(b).toBeInstanceOf(DictationButton);
    expect(b.hidden).toBe(true);
    expect(b.target).toBe(document.getElementById('t'));
  });

  it('finds the previous sibling field when there is no "for"', () => {
    document.body.innerHTML = '<input id="a"><dictation-button show-unsupported></dictation-button>';
    const b = document.querySelector('dictation-button') as DictationButton;
    expect(b.target?.id).toBe('a');
    expect(b.hidden).toBe(false);
  });

  it('attachDictation adds one button per [data-dictation] field, once', () => {
    document.body.innerHTML = '<textarea data-dictation="pt-BR"></textarea><input data-dictation>';
    expect(attachDictation()).toHaveLength(2);
    expect(attachDictation()).toHaveLength(0);
    const buttons = document.querySelectorAll('dictation-button');
    expect(buttons[0]!.getAttribute('lang')).toBe('pt-BR');
    expect(buttons[1]!.hasAttribute('single')).toBe(true);
  });
});
