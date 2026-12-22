import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Armchair,
  ArrowRight,
  ChevronDown,
  DoorClosed,
  Download,
  Hammer,
  Hand,
  Home,
  Layers,
  Lightbulb,
  MessageCircle,
  PencilRuler,
  Phone,
  Ruler,
  Smartphone,
  Sofa,
  UtensilsCrossed,
} from 'lucide-react';
import { telLink, whatsappLink } from '@woodcraft/shared-utils';
import { BUSINESS_WHATSAPP } from '@/services/supabase';
import { cx } from '@/components/ui';

gsap.registerPlugin(ScrollTrigger);

const SECTIONS = ['home', 'about', 'services', 'projects', 'process', 'app', 'contact'] as const;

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

const WHY = [
  { key: 'handmade', icon: Hand },
  { key: 'materials', icon: Layers },
  { key: 'measure', icon: Ruler },
  { key: 'updates', icon: Smartphone },
] as const;

const GALLERY = ['proj-1', 'svc-living', 'proj-2', 'svc-kitchen', 'proj-3', 'svc-wardrobe', 'proj-4', 'promo-room', 'proj-5', 'svc-furniture'];

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/** "Scroll" cue at the bottom of a full-height section. */
function NextCue({ to, light }: { to: string; light?: boolean }) {
  const { t } = useTranslation();
  return (
    <button
      onClick={() => scrollToSection(to)}
      aria-label={t('landing.nextSection')}
      className={cx(
        'absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-1 text-xs font-medium uppercase tracking-[0.25em] sm:flex',
        light ? 'text-cream/80 hover:text-white' : 'text-walnut/70 hover:text-walnut',
      )}
    >
      {t('landing.scroll')}
      <span className={cx('flex h-10 w-6 justify-center rounded-full border-2 pt-1.5', light ? 'border-cream/60' : 'border-walnut/40')}>
        <span className={cx('size-1.5 animate-bounce rounded-full', light ? 'bg-cream' : 'bg-walnut')} />
      </span>
    </button>
  );
}

/** Fixed dot navigation on the right, highlighting the section in view. */
function SectionDots({ active }: { active: string }) {
  const { t } = useTranslation();
  const labels: Record<string, string> = {
    home: t('landing.nav.home'),
    about: t('landing.nav.about'),
    services: t('landing.nav.services'),
    projects: t('landing.nav.projects'),
    process: t('landing.processEyebrow'),
    app: t('landing.appEyebrow'),
    contact: t('landing.nav.contact'),
  };
  return (
    <nav aria-label="Sections" className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
      {SECTIONS.map((id) => (
        <button key={id} onClick={() => scrollToSection(id)} className="group flex items-center justify-end gap-3" aria-label={labels[id]} aria-current={active === id}>
          <span className="pointer-events-none rounded-full bg-wood/80 px-2.5 py-1 text-xs text-cream opacity-0 transition group-hover:opacity-100">{labels[id]}</span>
          <span
            className={cx(
              'block rounded-full border-2 transition-all duration-300',
              active === id ? 'h-7 w-2.5 border-caramel bg-caramel' : 'size-2.5 border-walnut/50 bg-cream/60 group-hover:border-caramel',
            )}
          />
        </button>
      ))}
    </nav>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<string>('home');
  const wa = whatsappLink(BUSINESS_WHATSAPP, 'Hello Triple Dot WoodCraft, I would like a free consultation.');
  const tel = telLink(BUSINESS_WHATSAPP);

  // Smooth scrolling + gentle snapping to the next full-height section, on this page only.
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add('landing-snap');
    return () => html.classList.remove('landing-snap');
  }, []);

  // Active section for the dot navigation.
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), {
      rootMargin: '-45% 0px -45% 0px',
    });
    SECTIONS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = gsap.context(() => {
      gsap.to(progress.current, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
      if (reduce) return;

      // HERO – word-by-word headline, slow zoom on the photo, parallax on leave
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.hero-word', { yPercent: 110, opacity: 0, duration: 1, stagger: 0.07 })
        .from('.hero-fade', { y: 24, opacity: 0, duration: 0.8, stagger: 0.1 }, '-=0.5')
        .from('.hero-card', { x: 60, opacity: 0, duration: 0.9 }, '-=0.6');
      gsap.fromTo('.hero-img', { scale: 1.18 }, { scale: 1.02, duration: 2.4, ease: 'power2.out' });
      gsap.to('.hero-img', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-content', { y: -90, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '#home', start: 'top top', end: 'bottom top', scrub: true } });

      // Generic reveal for every [data-reveal] element
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 50,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
        });
      });

      // ABOUT – image collage drifts in opposite directions
      gsap.to('.about-img-a', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '#about', scrub: true } });
      gsap.to('.about-img-b', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '#about', scrub: true } });

      // SERVICES – cards rise in 3D one after another
      gsap.from('.svc-card', {
        y: 90,
        opacity: 0,
        rotateX: 14,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.12,
        scrollTrigger: { trigger: '#services', start: 'top 60%', toggleActions: 'play none none reverse' },
      });

      // PROCESS – the connecting line draws with the scroll, steps pop in
      gsap.fromTo('.process-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#process', start: 'top 60%', end: 'center 45%', scrub: true } });
      gsap.from('.process-step', {
        scale: 0.6,
        opacity: 0,
        duration: 0.7,
        ease: 'back.out(1.8)',
        stagger: 0.18,
        scrollTrigger: { trigger: '#process', start: 'top 55%', toggleActions: 'play none none reverse' },
      });

      // APP – phone flies in
      gsap.from('.app-phone', { y: 120, rotate: 8, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '#app', start: 'top 65%', toggleActions: 'play none none reverse' } });

      // CONTACT – background slowly settles
      gsap.fromTo('.contact-img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }, root);
    return () => ctx.revert();
  }, []);

  const words = (text: string) =>
    text.split(' ').map((w, i) => (
      <span key={i} className="inline-block overflow-hidden pb-1 align-bottom">
        <span className="hero-word inline-block">{w}&nbsp;</span>
      </span>
    ));

  return (
    <div ref={root}>
      <div ref={progress} className="fixed inset-x-0 top-0 z-[60] h-1 origin-left scale-x-0 bg-gradient-to-r from-caramel to-walnut" aria-hidden />
      <SectionDots active={active} />

      {/* 1 · HERO */}
      <section id="home" className="snap-section relative flex min-h-[100svh] items-center overflow-hidden">
        <img src="/brand/interiors/hero-living.webp" alt="" className="hero-img absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#1f130b]/90 via-[#2b1a0f]/65 to-[#2b1a0f]/10" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#1f130b]/60 to-transparent" />
        <div className="hero-content relative mx-auto grid w-full max-w-7xl items-center gap-10 px-5 pb-28 pt-32 sm:px-8 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <p className="hero-fade mb-5 inline-flex items-center gap-2 rounded-full border border-cream/30 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-[#e7c49a] backdrop-blur">
              {t('app.tagline')}
            </p>
            <h1 className="font-display text-5xl font-bold leading-[1.05] text-cream sm:text-6xl xl:text-7xl">
              <span className="block">{words(t('landing.heroTitleA'))}</span>
              <span className="block text-[#e7c49a]">{words(t('landing.heroTitleB'))}</span>
            </h1>
            <p className="hero-fade mt-6 max-w-xl text-lg text-cream/85">{t('landing.heroBody')}</p>
            <div className="hero-fade mt-9 flex flex-wrap gap-3">
              <Link to="/designs" className="group inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 font-semibold text-walnut shadow-xl transition hover:bg-white">
                {t('landing.exploreDesigns')} <ArrowRight className="size-5 transition group-hover:translate-x-1" />
              </Link>
              <a
                href={wa ?? '/signup'}
                target={wa ? '_blank' : undefined}
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border-2 border-cream/70 px-7 py-3 font-semibold text-cream backdrop-blur transition hover:bg-cream hover:text-walnut"
              >
                <MessageCircle className="size-5" /> {t('landing.freeConsultation')}
              </a>
            </div>
          </div>
          <div className="hero-card hidden justify-self-end lg:block">
            <div className="w-80 rounded-3xl border border-white/20 bg-white/10 p-6 text-cream shadow-2xl backdrop-blur-xl">
              <img src="/brand/logo-full.webp" alt="Triple Dot WoodCraft" className="mx-auto h-28 w-auto rounded-2xl bg-cream/90 p-2" />
              <ul className="mt-5 space-y-3 text-sm">
                {[t('landing.badges.quality'), t('landing.badges.modern'), t('landing.badges.support')].map((b) => (
                  <li key={b} className="flex items-center gap-3">
                    <span className="size-2 rounded-full bg-[#e7c49a]" /> {b}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <NextCue to="about" light />
      </section>

      {/* 2 · ABOUT / WHY US */}
      <section id="about" className="snap-section relative flex min-h-[100svh] items-center overflow-hidden bg-cream py-24">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2">
          <div className="relative mx-auto h-[420px] w-full max-w-lg sm:h-[520px]">
            <img src="/brand/interiors/proj-2.webp" alt="" className="about-img-a absolute left-0 top-0 h-[78%] w-[72%] rounded-[2rem] object-cover shadow-[var(--shadow-lift)]" />
            <img src="/brand/interiors/proj-4.webp" alt="" className="about-img-b absolute bottom-0 right-0 h-[60%] w-[58%] rounded-[2rem] border-8 border-cream object-cover shadow-[var(--shadow-lift)]" />
            <div className="wood absolute bottom-10 left-6 rounded-2xl px-5 py-4 text-cream shadow-xl" data-reveal>
              <p className="font-display text-xl font-semibold">{t('landing.badges.quality')}</p>
              <p className="text-xs text-cream/75">{t('app.tagline')}</p>
            </div>
          </div>
          <div>
            <p className="eyebrow !justify-start" data-reveal>
              {t('landing.aboutEyebrow')}
            </p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-wood sm:text-5xl" data-reveal>
              {t('landing.whyTitle')}
            </h2>
            <p className="mt-5 text-lg text-muted" data-reveal>
              {t('landing.aboutBody')}
            </p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {WHY.map((w, i) => (
                <div key={w.key} className="group flex gap-4 rounded-2xl p-3 transition hover:bg-surface hover:shadow-[var(--shadow-soft)]" data-reveal data-delay={i * 0.08}>
                  <span className="icon-badge size-12 transition group-hover:scale-110">
                    <w.icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-wood">{t(`landing.why.${w.key}`)}</p>
                    <p className="mt-0.5 text-sm text-muted">{t(`landing.why.${w.key}Sub`)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <NextCue to="services" />
      </section>

      {/* 3 · SERVICES (wood) */}
      <section id="services" className="snap-section wood relative flex min-h-[100svh] items-center overflow-hidden py-24">
        <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30" />
        <div className="relative mx-auto w-full max-w-7xl px-5 sm:px-8" style={{ perspective: 1200 }}>
          <p className="eyebrow !text-[#e7c49a] before:!bg-[#e7c49a]/60 after:!bg-[#e7c49a]/60" data-reveal>
            {t('landing.servicesEyebrow')}
          </p>
          <h2 className="mt-4 text-center font-display text-4xl font-bold text-cream sm:text-5xl" data-reveal>
            {t('landing.servicesTitle')}
          </h2>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((s) => (
              <Link to="/designs" key={s.key} className="svc-card group relative block h-[340px] overflow-hidden rounded-[1.75rem] shadow-2xl ring-1 ring-white/10 sm:h-[380px]">
                <img src={`/brand/interiors/${s.img}.webp`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition duration-700 group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1f130b]/95 via-[#1f130b]/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-cream transition duration-500 group-hover:-translate-y-2">
                  <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-cream/15 ring-1 ring-cream/30 backdrop-blur">
                    <s.icon className="size-5" />
                  </span>
                  <p className="font-display text-2xl font-semibold">{t(`landing.services.${s.key}`)}</p>
                  <p className="text-sm text-cream/75">{t(`landing.services.${s.key}Sub`)}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[#e7c49a] opacity-0 transition group-hover:opacity-100">
                    {t('landing.exploreDesigns')} <ArrowRight className="size-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <NextCue to="projects" light />
      </section>

      {/* 4 · PROJECTS – endless moving gallery */}
      <section id="projects" className="snap-section relative flex min-h-[100svh] flex-col justify-center overflow-hidden bg-cream pb-24 pt-28">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <p className="eyebrow" data-reveal>
            {t('landing.projectsEyebrow')}
          </p>
          <h2 className="mt-4 text-center font-display text-4xl font-bold text-wood sm:text-5xl" data-reveal>
            {t('landing.projectsTitle')}
          </h2>
          <p className="mt-3 text-center text-xs text-muted" data-reveal>
            {t('landing.sampleNotice')}
          </p>
        </div>
        <div className="marquee-mask mt-10 space-y-4" data-reveal>
          {[0, 1].map((row) => (
            <div key={row} className={cx('marquee-row flex w-max gap-4', row === 1 && 'marquee-reverse')}>
              {[...GALLERY, ...GALLERY].map((img, i) => (
                <div key={i} className="h-44 w-64 shrink-0 overflow-hidden rounded-3xl shadow-[var(--shadow-soft)] sm:h-52 sm:w-80">
                  <img
                    src={`/brand/interiors/${row ? GALLERY[(i + 3) % GALLERY.length] : img}.webp`}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover transition duration-700 hover:scale-110"
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
        <div className="mt-10 flex justify-center" data-reveal>
          <Link to="/designs" className="group inline-flex items-center gap-2 rounded-full bg-walnut px-7 py-3.5 font-semibold text-cream shadow-[var(--shadow-lift)] hover:bg-wood">
            {t('landing.viewAllProjects')} <ArrowRight className="size-5 transition group-hover:translate-x-1" />
          </Link>
        </div>
        <NextCue to="process" />
      </section>

      {/* 5 · PROCESS */}
      <section id="process" className="snap-section relative flex min-h-[100svh] items-center overflow-hidden bg-gradient-to-b from-beige to-cream py-24">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-caramel/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-40 size-[420px] rounded-full bg-walnut/10 blur-3xl" />
        <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
          <p className="eyebrow" data-reveal>
            {t('landing.processEyebrow')}
          </p>
          <h2 className="mt-4 text-center font-display text-4xl font-bold text-wood sm:text-5xl" data-reveal>
            {t('landing.processTitle')}
          </h2>
          <div className="relative mt-20">
            <div className="absolute left-[12.5%] right-[12.5%] top-10 hidden h-1 rounded-full bg-sand sm:block" aria-hidden>
              <div className="process-line h-full origin-left rounded-full bg-gradient-to-r from-caramel to-walnut" />
            </div>
            <ol className="relative grid grid-cols-2 gap-y-12 sm:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.key} className="process-step flex flex-col items-center text-center">
                  <span className="relative">
                    <span className="icon-badge size-20 ring-8 ring-cream">
                      <s.icon className="size-8" />
                    </span>
                    <span className="absolute -right-1 -top-1 flex size-7 items-center justify-center rounded-full bg-caramel text-xs font-bold text-white">{i + 1}</span>
                  </span>
                  <p className="mt-5 font-display text-xl font-semibold text-wood">{t(`landing.steps.${s.key}`)}</p>
                  <p className="text-sm text-muted">{t(`landing.steps.${s.key}Sub`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <NextCue to="app" />
      </section>

      {/* 6 · APP */}
      <section id="app" className="snap-section relative flex min-h-[100svh] items-center overflow-hidden bg-cream py-24">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <p className="eyebrow !justify-start" data-reveal>
              {t('landing.appEyebrow')}
            </p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-wood sm:text-5xl" data-reveal>
              {t('install.title')}
            </h2>
            <p className="mt-5 max-w-lg text-lg text-muted" data-reveal>
              {t('install.body')}
            </p>
            <ul className="mt-8 space-y-3" data-reveal>
              {[t('nav.measurements'), t('nav.quotations'), t('projects.photos'), t('nav.invoices')].map((x) => (
                <li key={x} className="flex items-center gap-3 text-ink/85">
                  <span className="flex size-6 items-center justify-center rounded-full bg-forest-soft text-sm text-forest">✓</span> {x}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap items-center gap-4" data-reveal>
              <Link to="/install" className="inline-flex items-center gap-2 rounded-full bg-walnut px-7 py-3.5 font-semibold text-cream shadow-[var(--shadow-lift)] hover:bg-wood">
                <Download className="size-5" /> {t('install.cta')}
              </Link>
              <p className="text-sm text-muted">{t('install.iosSoon')}</p>
            </div>
          </div>
          <div className="order-1 flex justify-center lg:order-2">
            <div className="app-phone relative">
              <div className="absolute -inset-10 rounded-full bg-caramel/20 blur-3xl" aria-hidden />
              <div className="phone-float relative h-[540px] w-[270px] rounded-[3rem] border-[10px] border-[#2b1a0f] bg-cream shadow-2xl">
                <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-[#2b1a0f]" />
                <div className="h-full overflow-hidden rounded-[2.3rem]">
                  <div className="relative h-40">
                    <img src="/brand/interiors/m-owner-hero.webp" alt="" className="absolute right-0 top-0 h-full w-3/5 rounded-bl-[5rem] object-cover" />
                    <img src="/brand/logo-full.webp" alt="" className="absolute left-3 top-12 h-20 w-auto" />
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="wood rounded-2xl p-4 text-cream">
                      <p className="text-sm font-semibold">{t('brand.businessOverview')}</p>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                        {[t('dashboard.revenue'), t('nav.projects'), t('nav.enquiries')].map((x) => (
                          <div key={x}>
                            <p className="text-base font-bold">•••</p>
                            {x}
                          </div>
                        ))}
                      </div>
                    </div>
                    {[t('dashboard.addCustomer'), t('dashboard.createProject'), t('nav.designs')].map((x) => (
                      <div key={x} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-sm font-semibold text-wood">
                        <span className="icon-badge-soft size-8" />
                        {x}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <NextCue to="contact" />
      </section>

      {/* 7 · CONTACT */}
      <section id="contact" className="snap-section relative flex min-h-[100svh] items-center overflow-hidden py-24">
        <img src="/brand/interiors/living-wide.webp" alt="" className="contact-img absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#1f130b]/92 via-[#3b2416]/80 to-[#1f130b]/70" />
        <div className="relative mx-auto w-full max-w-4xl px-5 text-center sm:px-8">
          <p className="eyebrow !text-[#e7c49a] before:!bg-[#e7c49a]/60 after:!bg-[#e7c49a]/60" data-reveal>
            {t('landing.contactEyebrow')}
          </p>
          <h2 className="mt-5 font-display text-4xl font-bold leading-tight text-cream sm:text-6xl" data-reveal>
            {t('landing.ctaTitle')}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg text-cream/80" data-reveal>
            {t('landing.ctaBody')}
          </p>
          <div className="mt-10 flex flex-wrap justify-center gap-3" data-reveal>
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-7 py-3.5 font-semibold text-white shadow-xl hover:brightness-110">
                <MessageCircle className="size-5" /> WhatsApp
              </a>
            )}
            {tel && (
              <a href={tel} className="inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 font-semibold text-walnut shadow-xl hover:bg-white">
                <Phone className="size-5" /> {t('landing.callUs')}
              </a>
            )}
            <Link to="/signup" className="inline-flex items-center gap-2 rounded-full border-2 border-cream/70 px-7 py-3 font-semibold text-cream hover:bg-cream hover:text-walnut">
              {t('auth.signUp')} <ArrowRight className="size-5" />
            </Link>
          </div>
        </div>
        <button onClick={() => scrollToSection('home')} className="absolute bottom-6 left-1/2 -translate-x-1/2 text-cream/70 hover:text-white" aria-label={t('landing.nav.home')}>
          <ChevronDown className="size-7 rotate-180" />
        </button>
      </section>
    </div>
  );
}
