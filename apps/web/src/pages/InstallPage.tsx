import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'qrcode';
import { Apple, Download, ShieldCheck, Smartphone } from 'lucide-react';
import { ANDROID_APK_URL } from '@/config/app';

/** Download page for the Android app (APK) with QR code and install steps. */
export function InstallPage() {
  const { t } = useTranslation();
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    void QRCode.toDataURL(ANDROID_APK_URL, { margin: 1, width: 260, color: { dark: '#3B2416', light: '#FFFCF8' } }).then(setQr);
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-20 animate-in">
      <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="eyebrow !justify-start">{t('install.cta')}</p>
          <h1 className="mt-3 font-display text-4xl font-bold text-wood sm:text-5xl">{t('install.title')}</h1>
          <p className="mt-4 max-w-xl text-lg text-ink/80">{t('install.body')}</p>
          <a
            href={ANDROID_APK_URL}
            className="mt-8 inline-flex h-14 items-center gap-3 rounded-full bg-walnut px-7 text-lg font-semibold text-cream shadow-[var(--shadow-lift)] hover:bg-wood"
          >
            <Download className="size-6" /> {t('install.download')}
          </a>
          <ol className="mt-8 space-y-3">
            {(['one', 'two', 'three'] as const).map((k, i) => (
              <li key={k} className="flex gap-3">
                <span className="icon-badge size-8 text-sm font-bold">{i + 1}</span>
                <span className="pt-1 text-ink/85">{t(`install.steps.${k}`)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-center gap-2 text-sm text-muted">
            <ShieldCheck className="size-4 text-forest" /> {t('install.updateNote')}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted">
            <Apple className="size-4" /> {t('install.iosSoon')}
          </p>
        </div>
        <div className="card mx-auto flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
          <span className="icon-badge-soft size-14">
            <Smartphone className="size-7" />
          </span>
          {qr ? <img src={qr} alt="" className="size-60 rounded-xl" /> : <div className="size-60 animate-pulse rounded-xl bg-beige" />}
          <p className="text-sm text-muted">{t('install.scan')}</p>
        </div>
      </div>
    </div>
  );
}
