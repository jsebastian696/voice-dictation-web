import type { DictationErrorCode } from './recognition';
import { baseLanguage } from './punctuation';

export interface DictationMessages {
  start: string;
  stop: string;
  listening: string;
  unsupported: string;
  errors: Record<DictationErrorCode, string>;
}

export const MESSAGES: Record<'es' | 'en' | 'pt', DictationMessages> = {
  es: {
    start: 'Dictar por voz',
    stop: 'Detener dictado',
    listening: 'Escuchando…',
    unsupported: 'Tu navegador no permite dictar por voz. Usa Chrome, Edge o Safari.',
    errors: {
      unsupported: 'Tu navegador no permite dictar por voz. Usa Chrome, Edge o Safari.',
      'not-allowed': 'Permite el uso del micrófono en tu navegador para dictar.',
      'no-microphone': 'No encontramos un micrófono en este dispositivo.',
      network: 'El dictado necesita conexión a internet en este navegador.',
      'no-speech': 'No te escuchamos. Intenta de nuevo más cerca del micrófono.',
      'language-not-supported': 'Este navegador no reconoce ese idioma.',
      aborted: '',
      unknown: 'No se pudo usar el dictado. Intenta de nuevo.',
    },
  },
  en: {
    start: 'Dictate',
    stop: 'Stop dictation',
    listening: 'Listening…',
    unsupported: 'Your browser cannot dictate. Use Chrome, Edge or Safari.',
    errors: {
      unsupported: 'Your browser cannot dictate. Use Chrome, Edge or Safari.',
      'not-allowed': 'Allow microphone access in your browser to dictate.',
      'no-microphone': 'No microphone found on this device.',
      network: 'Dictation needs an internet connection in this browser.',
      'no-speech': 'We did not hear anything. Try again closer to the microphone.',
      'language-not-supported': 'This browser does not recognize that language.',
      aborted: '',
      unknown: 'Dictation failed. Please try again.',
    },
  },
  pt: {
    start: 'Ditar por voz',
    stop: 'Parar ditado',
    listening: 'Ouvindo…',
    unsupported: 'Seu navegador não permite ditar por voz. Use Chrome, Edge ou Safari.',
    errors: {
      unsupported: 'Seu navegador não permite ditar por voz. Use Chrome, Edge ou Safari.',
      'not-allowed': 'Permita o uso do microfone no navegador para ditar.',
      'no-microphone': 'Nenhum microfone encontrado neste dispositivo.',
      network: 'O ditado precisa de conexão com a internet neste navegador.',
      'no-speech': 'Não ouvimos nada. Tente de novo mais perto do microfone.',
      'language-not-supported': 'Este navegador não reconhece esse idioma.',
      aborted: '',
      unknown: 'Não foi possível usar o ditado. Tente novamente.',
    },
  },
};

/** Messages for a BCP-47 language; English when the language has no translation. */
export function messagesFor(lang: string | undefined): DictationMessages {
  return MESSAGES[baseLanguage(lang) ?? 'en'];
}
