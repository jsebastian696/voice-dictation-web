import { insertIntoField, type DictationTarget } from './field';
import { messagesFor } from './messages';
import type { FormatOptions } from './punctuation';
import { createDictation, defaultLang, isDictationSupported, type Dictation } from './recognition';

// Lets the module be imported during SSR without crashing (it registers nothing there).
const Base = (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) as typeof HTMLElement;

const MIC =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

const STYLE = `
:host{display:inline-block;position:relative;vertical-align:middle;line-height:0}
button{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;
  width:var(--dictation-size,36px);height:var(--dictation-size,36px);border-radius:50%;
  color:var(--dictation-color,#444);background:var(--dictation-bg,transparent);transition:background .15s,color .15s}
button:hover{background:var(--dictation-hover-bg,rgba(0,0,0,.06))}
button:focus-visible{outline:2px solid var(--dictation-active,#e5484d);outline-offset:2px}
button[aria-pressed="true"]{color:#fff;background:var(--dictation-active,#e5484d);animation:pulse 1.4s ease-out infinite}
button:disabled{opacity:.4;cursor:not-allowed}
svg{width:55%;height:55%}
@keyframes pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--dictation-active,#e5484d) 45%,transparent)}100%{box-shadow:0 0 0 12px transparent}}
@media (prefers-reduced-motion:reduce){button[aria-pressed="true"]{animation:none}}
.bubble{position:absolute;bottom:calc(100% + 6px);right:0;max-width:min(320px,80vw);width:max-content;
  font:13px/1.4 system-ui,sans-serif;padding:6px 10px;border-radius:8px;background:#111;color:#fff;
  box-shadow:0 4px 16px rgba(0,0,0,.2);white-space:normal;line-height:1.4;z-index:1}
.bubble.error{background:#b42318}
[hidden]{display:none!important}
`;

/**
 * `<dictation-button for="field-id">` — a microphone button that dictates into a field.
 *
 * Attributes:
 *  - `for`          id (or CSS selector) of the input/textarea/contenteditable. Default: the previous sibling field.
 *  - `lang`         BCP-47 language (`es-CO`, `en-US`, `pt-BR`). Default: `<html lang>` / browser.
 *  - `punctuation`  `off` to disable spoken punctuation.
 *  - `capitalize`   `sentence` (default), `fragment` or `off`.
 *  - `single`       stop after the first phrase (good for short inputs).
 *  - `silence`      ms of silence before stopping (default 15000).
 *  - `show-unsupported` keep the button visible (disabled) where dictation is not available.
 *
 * Events: `dictation-start`, `dictation-end`, `dictation-text` (detail `{ text }`),
 * `dictation-error` (detail `{ code, message }`).
 */
export class DictationButton extends Base {
  static readonly tag = 'dictation-button';
  static get observedAttributes() {
    return ['lang'];
  }

  private dictation: Dictation | null = null;
  private button!: HTMLButtonElement;
  private bubble!: HTMLDivElement;
  private bubbleTimer: ReturnType<typeof setTimeout> | null = null;

  connectedCallback(): void {
    if (!this.shadowRoot) {
      const shadow = this.attachShadow({ mode: 'open' });
      shadow.innerHTML = `<style>${STYLE}</style><button type="button" part="button" aria-pressed="false">${MIC}</button><div class="bubble" part="bubble" role="status" aria-live="polite" hidden></div>`;
      this.button = shadow.querySelector('button')!;
      this.bubble = shadow.querySelector('.bubble') as HTMLDivElement;
      // Keep the caret in the field: don't let the button steal focus.
      this.button.addEventListener('mousedown', (e) => e.preventDefault());
      this.button.addEventListener('click', () => this.toggle());
    }
    this.render();
  }

  disconnectedCallback(): void {
    this.dictation?.abort();
  }

  attributeChangedCallback(): void {
    if (this.button) this.render();
  }

  private get speechLang(): string {
    return this.getAttribute('lang') || defaultLang();
  }

  private render(): void {
    const t = messagesFor(this.speechLang);
    const supported = isDictationSupported();
    this.hidden = !supported && !this.hasAttribute('show-unsupported');
    this.button.disabled = !supported;
    const on = Boolean(this.dictation?.listening);
    this.button.setAttribute('aria-pressed', String(on));
    const label = !supported ? t.unsupported : on ? t.stop : t.start;
    this.button.setAttribute('aria-label', label);
    this.button.title = label;
  }

  /** The field this button writes into. */
  get target(): DictationTarget | null {
    const ref = this.getAttribute('for');
    if (ref) {
      const root = this.getRootNode() as Document | ShadowRoot;
      return (
        (root.getElementById?.(ref) as DictationTarget | null) ??
        (document.getElementById(ref) as DictationTarget | null) ??
        (document.querySelector(ref) as DictationTarget | null)
      );
    }
    let prev = this.previousElementSibling;
    while (prev) {
      if (prev.matches('input, textarea, [contenteditable=""], [contenteditable="true"]')) return prev as DictationTarget;
      prev = prev.previousElementSibling;
    }
    return null;
  }

  private formatOptions(): FormatOptions {
    const cap = this.getAttribute('capitalize');
    return {
      lang: this.speechLang,
      punctuation: this.getAttribute('punctuation') !== 'off',
      capitalize: cap === 'off' ? false : cap === 'fragment' ? 'fragment' : 'sentence',
    };
  }

  private showBubble(text: string, error = false, ms = 0): void {
    if (this.bubbleTimer) clearTimeout(this.bubbleTimer);
    this.bubble.textContent = text;
    this.bubble.classList.toggle('error', error);
    this.bubble.hidden = !text;
    if (ms) this.bubbleTimer = setTimeout(() => (this.bubble.hidden = true), ms);
  }

  private emit(name: string, detail?: unknown): void {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }));
  }

  /** Starts or stops dictation. */
  toggle(): void {
    if (this.dictation?.listening) this.stop();
    else this.start();
  }

  start(): void {
    const field = this.target;
    if (!field) {
      console.warn('[dictation-button] no target field found');
      return;
    }
    const t = messagesFor(this.speechLang);
    if (field instanceof HTMLElement && document.activeElement !== field) field.focus({ preventScroll: true });
    const silence = Number(this.getAttribute('silence'));
    this.dictation = createDictation({
      lang: this.speechLang,
      continuous: !this.hasAttribute('single'),
      silenceTimeoutMs: Number.isFinite(silence) && this.hasAttribute('silence') ? silence : undefined,
      onStart: () => {
        this.render();
        this.showBubble(t.listening);
        this.emit('dictation-start');
      },
      onInterim: (text) => {
        if (this.dictation?.listening) this.showBubble(text || t.listening);
      },
      onFinal: (text) => {
        insertIntoField(field, text, this.formatOptions());
        this.emit('dictation-text', { text: text });
      },
      onError: (code) => {
        const message = t.errors[code];
        if (message) this.showBubble(message, true, 5000);
        this.emit('dictation-error', { code: code, message: message });
      },
      onEnd: () => {
        this.render();
        if (!this.bubble.classList.contains('error')) this.showBubble('');
        this.emit('dictation-end');
      },
    });
    this.dictation.start();
    this.render();
  }

  stop(): void {
    this.dictation?.stop();
  }
}

if (typeof customElements !== 'undefined' && !customElements.get(DictationButton.tag)) {
  customElements.define(DictationButton.tag, DictationButton);
}

/**
 * Adds a `<dictation-button>` right after every field matching `selector`
 * (default `[data-dictation]`). The field's `data-dictation` value, if any,
 * is used as the language. Returns the buttons created.
 */
export function attachDictation(selector: string | Element | Iterable<Element> = '[data-dictation]', root: ParentNode = document): DictationButton[] {
  const fields: Element[] =
    typeof selector === 'string'
      ? Array.from(root.querySelectorAll(selector))
      : selector instanceof Element
        ? [selector]
        : Array.from(selector);
  const created: DictationButton[] = [];
  for (const field of fields) {
    if ((field as HTMLElement).dataset.dictationAttached === '1') continue;
    (field as HTMLElement).dataset.dictationAttached = '1';
    if (!field.id) field.id = `dictation-${Math.random().toString(36).slice(2, 9)}`;
    const button = document.createElement(DictationButton.tag) as DictationButton;
    button.setAttribute('for', field.id);
    const lang = (field as HTMLElement).dataset.dictation;
    if (lang) button.setAttribute('lang', lang);
    if (field instanceof HTMLInputElement) button.setAttribute('single', '');
    field.insertAdjacentElement('afterend', button);
    created.push(button);
  }
  return created;
}

declare global {
  interface HTMLElementTagNameMap {
    'dictation-button': DictationButton;
  }
}
