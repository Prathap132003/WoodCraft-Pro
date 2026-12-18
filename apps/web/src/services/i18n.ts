import { initReactI18next } from 'react-i18next';
import { createI18n, isLanguage, type Language } from '@woodcraft/shared-i18n';

const STORAGE_KEY = 'woodcraft.language';

function initialLanguage(): Language {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (isLanguage(stored)) return stored;
  return navigator.language.toLowerCase().startsWith('ta') ? 'ta' : 'en';
}

export const i18n = createI18n(initialLanguage(), [initReactI18next]);

function applyDocumentLanguage(lang: string) {
  document.documentElement.lang = lang;
}
applyDocumentLanguage(i18n.language);

/** Changes UI language locally. Profile persistence is handled by the caller. */
export async function setLanguage(lang: Language) {
  localStorage.setItem(STORAGE_KEY, lang);
  applyDocumentLanguage(lang);
  await i18n.changeLanguage(lang);
}
