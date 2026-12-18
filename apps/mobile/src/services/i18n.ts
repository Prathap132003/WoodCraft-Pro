import { initReactI18next } from 'react-i18next';
import * as SecureStore from 'expo-secure-store';
import { getLocales } from 'expo-localization';
import { createI18n, isLanguage, type Language } from '@woodcraft/shared-i18n';

const KEY = 'woodcraft.language';

function deviceLanguage(): Language {
  const stored = SecureStore.getItem(KEY);
  if (isLanguage(stored)) return stored;
  return getLocales()[0]?.languageCode === 'ta' ? 'ta' : 'en';
}

export const i18n = createI18n(deviceLanguage(), [initReactI18next]);

export async function setLanguage(lang: Language) {
  await SecureStore.setItemAsync(KEY, lang);
  await i18n.changeLanguage(lang);
}
