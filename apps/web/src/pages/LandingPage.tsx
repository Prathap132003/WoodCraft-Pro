import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import {
  Armchair,
  ArrowRight,
  DoorClosed,
  Download,
  Gem,
  Hammer,
  Headphones,
  Home,
  Lightbulb,
  PencilRuler,
  Smartphone,
  Sofa,
  UtensilsCrossed,
} from 'lucide-react';
import { whatsappLink } from '@woodcraft/shared-utils';
import { BUSINESS_WHATSAPP } from '@/services/supabase';

const SERVICES = [
  { key: 'kitchens', img: 'svc-kitchen', icon: UtensilsCrossed },
  { key: 'wardrobes', img: 'svc-wardrobe', icon: DoorClosed },
  { key: 'living', img: 'svc-living', icon: Sofa },
  { key: 'furniture', img: 'svc-furniture', icon: Armchair },
] as const;

const STEPS = [
  { key: 'consult', icon: Lightbulb },
  { key: 'design', icon: PencilRuler },
  { key: 'craft', icon: Hammer },
  { key: 'install', icon: Home },
] as const;

export function LandingPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const wa = whatsappLink(BUSINESS_WHATSAPP, 'Hello Triple Dot WoodCraft, I would like a free consultation.');

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero]', { y: 26, opacity: 0, duration: 0.85, ease: 'power3.out', stagger: 0.1 });
      gsap.from('[data-hero-img]', { scale: 1.06, opacity: 0, duration: 1.2, ease: 'power2.out' });
      gsap.from('[data-reveal]', { y: 22, opacity: 0, duration: 0.7, ease: 'power2.out', stagger: 0.05, delay: 0.4 });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <div ref={root}>
      {/* Hero */}
      <section id="home" className="relative overflow-hidden">
        <div className="absolute inset-y-0 right-0 hidden w-[60%] lg:block" data-hero-img>
          <img src="/brand/interiors/hero-living.webp" alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-cream via-cream/40 to-transparent" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-28">
          <div className="max-w-2xl">
            <h1 data-hero className="font-display text-4xl font-bold leading-[1.15] text-wood sm:text-5xl xl:text-[3.5rem]">
              {t('landing.heroTitleA')}
              <span className="mt-1 block text-[#8a5a33]">{t('landing.heroTitleB')}</span>
            </h1>
            <p data-hero className="mt-5 max-w-lg text-lg text-ink/80">
              {t('landing.heroBody')}
            </p>
            <div data-hero className="mt-8 flex flex-wrap gap-3">
              <Link to="/designs" className="inline-flex h-12 items-center gap-2 rounded-full bg-walnut px-6 font-semibold text-cream shadow-[var(--shadow-soft)] transition hover:bg-wood">
                {t('landing.exploreDesigns')} <ArrowRight className="size-5" />
              </Link>
              <a
                href={wa ?? '/signup'}
                target={wa ? '_blank' : undefined}
                rel="noreferrer"
                className="inline-flex h-12 items-center rounded-full border-2 border-walnut px-6 font-semibold text-walnut transition hover:bg-walnut hover:text-cream"
              >
                {t('landing.freeConsultation')}
              </a>
            </div>
            <ul data-hero className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink/80">
              {[
                { icon: Gem, label: t('landing.badges.quality') },
                { icon: Home, label: t('landing.badges.modern') },
                { icon: Headphones, label: t('landing.badges.support') },
              ].map((b) => (
                <li key={b.label} className="flex items-center gap-2.5">
                  <span className="icon-badge-soft size-9">
                    <b.icon className="size-4" />
                  </span>
                  {b.label}
                </li>
              ))}
            </ul>
          </div>
          <img src="/brand/interiors/hero-living.webp" alt="" className="mt-10 aspect-[4/3] w-full rounded-3xl object-cover shadow-[var(--shadow-lift)] lg:hidden" />
        </div>
      </section>

      {/* Services */}
      <section id="services" className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <p className="eyebrow">{t('landing.servicesEyebrow')}</p>
        <h2 className="mt-3 text-center font-display text-3xl font-bold text-wood sm:text-4xl">{t('landing.servicesTitle')}</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <Link to="/designs" data-reveal key={s.key} className="card group overflow-hidden">
              <div className="aspect-[16/10] overflow-hidden">
                <img src={`/brand/interiors/${s.img}.webp`} alt="" loading="lazy" className="size-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex items-center gap-3 p-4">
                <span className="icon-badge-soft size-11">
                  <s.icon className="size-5" />
                </span>
                <div>
                  <p className="font-semibold text-wood">{t(`landing.services.${s.key}`)}</p>
                  <p className="text-sm text-muted">{t(`landing.services.${s.key}Sub`)}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Projects */}
      <section id="projects" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <p className="eyebrow">{t('landing.projectsEyebrow')}</p>
        <h2 className="mt-3 text-center font-display text-3xl font-bold text-wood sm:text-4xl">{t('landing.projectsTitle')}</h2>
        <p className="mt-2 text-center text-xs text-muted">{t('landing.sampleNotice')}</p>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} data-reveal className="aspect-[4/3] overflow-hidden rounded-2xl shadow-[var(--shadow-soft)]">
              <img src={`/brand/interiors/proj-${n}.webp`} alt="" loading="lazy" className="size-full object-cover transition duration-500 hover:scale-105" />
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <Link to="/designs" className="inline-flex items-center gap-2 rounded-full bg-walnut px-5 py-2.5 text-sm font-semibold text-cream hover:bg-wood">
            {t('landing.viewAllProjects')} <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* Process */}
      <section id="about" className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <p className="eyebrow">{t('landing.processEyebrow')}</p>
        <h2 className="mt-3 text-center font-display text-3xl font-bold text-wood">{t('landing.processTitle')}</h2>
        <ol className="mt-10 grid grid-cols-2 gap-8 sm:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.key} data-reveal className="relative flex flex-col items-center text-center">
              {i < STEPS.length - 1 && <span className="absolute left-[calc(50%+40px)] top-8 hidden h-px w-[calc(100%-80px)] border-t border-dashed border-caramel/60 sm:block" aria-hidden />}
              <span className="icon-badge size-16">
                <s.icon className="size-7" />
              </span>
              <p className="mt-3 font-semibold text-wood">{t(`landing.steps.${s.key}`)}</p>
              <p className="text-sm text-muted">{t(`landing.steps.${s.key}Sub`)}</p>
            </li>
          ))}
        </ol>
        <p className="mx-auto mt-12 max-w-2xl text-center text-muted">{t('landing.aboutBody')}</p>
      </section>

      {/* App download */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <div className="card flex flex-col items-start gap-5 p-7 sm:flex-row sm:items-center sm:p-9">
          <span className="icon-badge size-16 shrink-0">
            <Smartphone className="size-8" />
          </span>
          <div className="flex-1">
            <h2 className="font-display text-2xl font-bold text-wood">{t('install.title')}</h2>
            <p className="mt-1 text-muted">{t('install.body')}</p>
          </div>
          <Link to="/install" className="inline-flex h-12 items-center gap-2 rounded-full bg-walnut px-6 font-semibold text-cream hover:bg-wood">
            <Download className="size-5" /> {t('install.cta')}
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section id="contact" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="wood relative grid items-center gap-6 overflow-hidden rounded-[2rem] p-8 text-cream shadow-[var(--shadow-lift)] sm:p-12 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">{t('landing.ctaTitle')}</h2>
            <p className="mt-2 text-cream/80">{t('landing.ctaBody')}</p>
          </div>
          <a
            href={wa ?? '/signup'}
            target={wa ? '_blank' : undefined}
            rel="noreferrer"
            className="inline-flex h-12 items-center gap-2 justify-self-start rounded-full bg-cream px-6 font-semibold text-walnut hover:bg-white"
          >
            {t('landing.contactUs')} <ArrowRight className="size-5" />
          </a>
        </div>
      </section>
    </div>
  );
}
