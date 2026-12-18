import { describe, expect, it } from 'vitest';
import { createI18n, en, flattenKeys, ta } from './index';

describe('translations', () => {
  it('Tamil has exactly the same keys as English', () => {
    expect(flattenKeys(ta).sort()).toEqual(flattenKeys(en).sort());
  });

  it('every Tamil string is non-empty and keeps interpolation placeholders', () => {
    const enKeys = flattenKeys(en);
    const get = (obj: unknown, key: string) =>
      key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], obj) as string;
    for (const key of enKeys) {
      const e = get(en, key);
      const t = get(ta, key);
      expect(t.trim().length, key).toBeGreaterThan(0);
      const placeholders = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort();
      expect(placeholders(t), key).toEqual(placeholders(e));
    }
  });

  it('uses Tamil Unicode for core navigation', () => {
    for (const s of Object.values(ta.nav)) expect(s).toMatch(/[஀-௿]|3D/);
  });

  it('switches language at runtime', async () => {
    const i18n = createI18n('en');
    expect(i18n.t('nav.projects')).toBe('Projects');
    await i18n.changeLanguage('ta');
    expect(i18n.t('nav.projects')).toBe('திட்டங்கள்');
    expect(i18n.t('dashboard.greeting', { name: 'Ravi' })).toBe('வணக்கம், Ravi');
  });
});
