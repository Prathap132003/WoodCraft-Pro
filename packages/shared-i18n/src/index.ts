import i18next, { type i18n as I18n, type InitOptions } from 'i18next';
import { en } from './en';
import { ta } from './ta';

export { en, ta };
export type { Translation } from './types';

export const SUPPORTED_LANGUAGES = ['en', 'ta'] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const resources = {
  en: { translation: en },
  ta: { translation: ta },
} as const;

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'ta';
}

/**
 * Creates an i18next instance. Platform bindings (react-i18next's
 * initReactI18next) are passed in as plugins by each app.
 */
export function createI18n(language: Language = 'en', plugins: Parameters<I18n['use']>[0][] = []): I18n {
  const instance = i18next.createInstance();
  for (const p of plugins) instance.use(p);
  const options: InitOptions = {
    resources,
    lng: language,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false,
  };
  void instance.init(options);
  return instance;
}

/** Collects every dotted key in a resource tree (used by tests and tooling). */
export function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flattenKeys(v as Record<string, unknown>, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}
