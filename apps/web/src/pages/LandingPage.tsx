import { useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import gsap from 'gsap';
import { ArrowRight, DoorOpen, Hammer, Ruler, Sofa, Truck, Wrench } from 'lucide-react';
import { PROJECT_TYPES } from '@woodcraft/shared-constants';
import { ButtonLink } from '@/components/ui';

/** Stylised illustration of a panelled wooden door – drawn, not a photograph. */
function DoorIllustration() {
  return (
    <svg viewBox="0 0 320 440" className="h-full w-full drop-shadow-2xl" aria-hidden>
      <defs>
        <linearGradient id="wood" x1="0" x2="1">
          <stop offset="0" stopColor="#5a3a2c" />
          <stop offset=".5" stopColor="#6d4636" />
          <stop offset="1" stopColor="#4a2f24" />
        </linearGradient>
        <pattern id="grain" width="10" height="440" patternUnits="userSpaceOnUse">
          <path d="M3 0 C5 110 1 220 4 440" stroke="#3a2419" strokeOpacity=".35" fill="none" />
          <path d="M8 0 C6 150 9 300 7 440" stroke="#7d5240" strokeOpacity=".3" fill="none" />
        </pattern>
      </defs>
      <rect x="10" y="10" width="300" height="420" rx="6" fill="#2d211b" />
      <g className="door-leaf" style={{ transformOrigin: '22px 220px' }}>
        <rect x="22" y="22" width="276" height="396" rx="4" fill="url(#wood)" />
        <rect x="22" y="22" width="276" height="396" rx="4" fill="url(#grain)" />
        {[
          [46, 46, 100, 150],
          [174, 46, 100, 150],
          [46, 220, 100, 174],
          [174, 220, 100, 174],
        ].map(([x, y, w, h], i) => (
          <g key={i}>
            <rect x={x} y={y} width={w} height={h} rx="3" fill="none" stroke="#2d211b" strokeOpacity=".55" strokeWidth="5" />
            <rect x={x! + 8} y={y! + 8} width={w! - 16} height={h! - 16} rx="2" fill="#B8955A" fillOpacity=".08" stroke="#B8955A" strokeOpacity=".35" />
          </g>
        ))}
        <circle cx="270" cy="230" r="9" fill="#B8955A" />
        <rect x="266" y="230" width="8" height="34" rx="4" fill="#B8955A" />
        <text x="160" y="206" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="22" fill="#E8DCCB" fillOpacity=".85">
          WoodCraft Pro
        </text>
      </g>
    </svg>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero]', { y: 28, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12 });
      gsap.from('.door-leaf', { rotateY: -55, duration: 1.6, ease: 'power2.out', delay: 0.3, transformPerspective: 900 });
      gsap.from('[data-reveal]', {
        y: 24,
        opacity: 0,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.06,
        delay: 0.5,
      });
    }, root);
    return () => ctx.revert();
  }, []);

  const steps = [
    { icon: Hammer, label: t('landing.process.enquiry') },
    { icon: Ruler, label: t('landing.process.measure') },
    { icon: Wrench, label: t('landing.process.quote') },
    { icon: Sofa, label: t('landing.process.build') },
    { icon: Truck, label: t('landing.process.install') },
  ];

  return (
    <div ref={root}>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p data-hero className="text-sm font-semibold uppercase tracking-[0.22em] text-gold">
              {t('app.tagline')}
            </p>
            <h1 data-hero className="mt-4 font-display text-5xl font-semibold leading-[1.05] text-wood sm:text-6xl">
              {t('landing.heroTitle')}
            </h1>
            <p data-hero className="mt-6 max-w-xl text-lg text-muted">
              {t('landing.heroBody')}
            </p>
            <div data-hero className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/signup" size="lg" icon={<ArrowRight className="size-5" />}>
                {t('landing.enquireNow')}
              </ButtonLink>
              <ButtonLink to="/designs" size="lg" variant="secondary">
                {t('landing.browseDesigns')}
              </ButtonLink>
            </div>
          </div>
          <div className="relative mx-auto h-[420px] w-[300px] sm:h-[480px] sm:w-[340px]" style={{ perspective: 900 }}>
            <div className="absolute -inset-10 -z-10 rounded-full bg-gold/15 blur-3xl" aria-hidden />
            <DoorIllustration />
          </div>
        </div>
      </section>

      <section className="border-y border-line/70 bg-white/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <h2 className="font-display text-4xl font-semibold text-wood">{t('landing.servicesTitle')}</h2>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {PROJECT_TYPES.filter((p) => p !== 'OTHER').map((p) => (
              <div data-reveal key={p} className="card flex items-center gap-3 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-walnut">
                  <DoorOpen className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-medium">{t(`enums.projectType.${p}`)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="process" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-4xl font-semibold text-wood">{t('landing.processTitle')}</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-5">
          {steps.map((s, i) => (
            <li data-reveal key={s.label} className="relative rounded-2xl bg-white p-5 shadow-[var(--shadow-soft)]">
              <span className="font-display text-4xl font-semibold text-gold/60">{String(i + 1).padStart(2, '0')}</span>
              <s.icon className="mt-3 size-6 text-forest" aria-hidden />
              <p className="mt-2 font-medium">{s.label}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="wood-grain grid items-center gap-8 overflow-hidden rounded-[2rem] p-8 text-cream sm:p-12 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl font-semibold">{t('landing.portalTitle')}</h2>
            <p className="mt-3 text-cream/75">{t('landing.portalBody')}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <ButtonLink to="/signup" variant="secondary">
                {t('auth.signUp')}
              </ButtonLink>
              <Link to="/login" className="inline-flex h-11 items-center rounded-xl px-4 text-sm font-medium text-cream ring-1 ring-white/25 hover:bg-white/10">
                {t('auth.signIn')}
              </Link>
            </div>
          </div>
          <ul className="grid grid-cols-2 gap-3 text-sm">
            {[t('nav.measurements'), t('nav.quotations'), t('projects.photos'), t('nav.invoices')].map((x) => (
              <li key={x} className="rounded-2xl bg-white/8 px-4 py-5 ring-1 ring-white/10">
                {x}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
