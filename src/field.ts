import { insertFragment, type FormatOptions } from './punctuation';

export type DictationTarget = HTMLInputElement | HTMLTextAreaElement | HTMLElement;

function isTextControl(el: Element): el is HTMLInputElement | HTMLTextAreaElement {
  return el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement;
}

/** Sets a value the way React/Vue/Angular notice (native setter + `input` event). */
function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  if (setter) setter.call(el, value);
  else el.value = value;
}

/**
 * Inserts a dictated fragment into an `<input>`, `<textarea>` or
 * `contenteditable` element at the caret (or replacing the selection), with
 * spoken punctuation and smart spacing. Fires `input` so frameworks update.
 */
export function insertIntoField(el: DictationTarget, fragment: string, options: FormatOptions = {}): void {
  if (isTextControl(el)) {
    const value = el.value;
    const focused = typeof document !== 'undefined' && document.activeElement === el;
    let start = value.length;
    let end = value.length;
    try {
      if (focused && el.selectionStart !== null) {
        start = el.selectionStart;
        end = el.selectionEnd ?? start;
      }
    } catch {
      /* inputs like type=email have no selection API */
    }
    const next = insertFragment(value, fragment, start, end, options);
    setNativeValue(el, next.value);
    try {
      el.setSelectionRange(next.caret, next.caret);
    } catch {
      /* ignore */
    }
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }

  // contenteditable: append as text at the end (keeps it simple and safe).
  const text = el.textContent ?? '';
  const next = insertFragment(text, fragment, text.length, text.length, options);
  el.textContent = next.value;
  el.dispatchEvent(new Event('input', { bubbles: true }));
}
