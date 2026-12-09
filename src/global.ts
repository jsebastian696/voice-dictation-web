// <script> build: exposes everything on window.VoiceDictation, registers
// <dictation-button> and auto-attaches to [data-dictation] fields.
import { attachDictation } from './element';
export * from './index';
export { DictationButton, attachDictation } from './element';

if (typeof document !== 'undefined') {
  const run = () => attachDictation();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run, { once: true });
  else run();
}
