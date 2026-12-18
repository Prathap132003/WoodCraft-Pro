import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';
import type { Language } from '@woodcraft/shared-i18n';
import { setLanguage } from '@/services/i18n';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { cx } from './ui';

/** Switches UI language and stores the preference on the user's profile. */
export function LanguageSwitcher({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const { i18n, t } = useTranslation();
  const profile = useAuth((s) => s.profile);
  const refreshProfile = useAuth((s) => s.refreshProfile);

  const change = async (lang: Language) => {
    await setLanguage(lang);
    if (profile && profile.language !== lang) {
      try {
        await services.auth.updateMyProfile({ language: lang });
        await refreshProfile();
      } catch {
        /* the UI language already changed; the preference will retry next time */
      }
    }
  };

  return (
    <div
      className={cx(
        'inline-flex items-center gap-1 rounded-xl p-1 text-sm',
        tone === 'dark' ? 'bg-white/10 text-cream' : 'bg-beige/60 text-ink',
      )}
      role="group"
      aria-label={t('common.language')}
    >
      <Languages className="mx-1 size-4 opacity-70" aria-hidden />
      {(['en', 'ta'] as const).map((lang) => (
        <button
          key={lang}
          onClick={() => void change(lang)}
          aria-pressed={i18n.language === lang}
          className={cx(
            'rounded-lg px-2.5 py-1 font-medium transition',
            i18n.language === lang ? (tone === 'dark' ? 'bg-cream text-wood' : 'bg-white shadow-sm') : 'opacity-70 hover:opacity-100',
          )}
        >
          {lang === 'en' ? 'EN' : 'தமிழ்'}
        </button>
      ))}
    </div>
  );
}
