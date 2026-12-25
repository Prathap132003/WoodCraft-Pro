import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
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
import { HERO_VIDEO_URL, SHOWREEL_VIDEO_URL } from '@/config/app';
import { cx } from '@/components/ui';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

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

const KINETIC_A = ['WOODEN_DOORS', 'WOODEN_WINDOWS', 'WARDROBES', 'KITCHEN_INTERIORS', 'TV_SHOWCASES'] as const;
const KINETIC_B = ['BEDROOM_INTERIORS', 'CUPBOARDS', 'CUSTOM_FURNITURE', 'FULL_HOME_INTERIORS', 'PLYWOOD_FURNITURE'] as const;

const GALLERY = ['proj-1', 'svc-living', 'proj-2', 'svc-kitchen', 'proj-3', 'svc-wardrobe', 'proj-4', 'promo-room', 'proj-5', 'svc-furniture'];

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const HSCROLL_QUERY = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
const INTRO_KEY = 'td-intro-seen';

let lenis: Lenis | null = null;

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.8 });
  else el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function useMedia(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Splits text into masked words for reveal animations. */
function Words({ text, className }: { text: string; className: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <span className={cx('inline-block', className)}>{w}&nbsp;</span>
        </span>
      ))}
    </>
  );
}

/** Photo, or a looping clip when one is configured (poster = the photo). */
function Media({ img, video, className }: { img: string; video?: string; className?: string }) {
  if (video) {
    return <video className={className} src={video} poster={img} autoPlay muted loop playsInline preload="metadata" aria-hidden />;
  }
  return <img src={img} alt="" className={className} />;
}

/** Gold logo intro with a counter, then a curtain wipe. Once per browser session. */
function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const n = { v: 0 };
      const tl = gsap.timeline({ onComplete: onDone });
      tl.from('.pl-logo', { scale: 0.6, opacity: 0, filter: 'blur(12px)', duration: 1, ease: 'expo.out' })
        .from('.pl-letter', { yPercent: 120, opacity: 0, stagger: 0.035, duration: 0.6, ease: 'power3.out' }, '-=0.6')
        .to(n, { v: 100, duration: 1.5, ease: 'power2.inOut', onUpdate: () => count.current && (count.current.textContent = String(Math.round(n.v)).padStart(3, '0')) }, 0)
        .to('.pl-bar', { scaleX: 1, duration: 1.5, ease: 'power2.inOut' }, 0)
        .to('.pl-inner', { opacity: 0, y: -30, duration: 0.45, ease: 'power2.in' }, '+=0.15')
        .to('.pl-top', { yPercent: -100, duration: 0.9, ease: 'expo.inOut' }, '-=0.1')
        .to('.pl-bottom', { yPercent: 100, duration: 0.9, ease: 'expo.inOut' }, '<');
    }, root);
    return () => ctx.revert();
  }, [onDone]);

  const name = 'TRIPLE DOT WOODCRAFT';
  return (
    <div ref={root} className="fixed inset-0 z-[100]" aria-hidden>
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-[#140c07]" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#140c07]" />
      <div className="pl-inner absolute inset-0 flex flex-col items-center justify-center px-6">
        <img src="/brand/logo-mark.png" alt="" className="pl-logo w-56 max-w-[70vw] drop-shadow-[0_10px_40px_rgba(200,155,100,0.35)]" />
        <p className="mt-6 flex overflow-hidden font-display text-sm tracking-[0.25em] text-[#e7c49a] sm:text-xl sm:tracking-[0.35em]">
          {name.split('').map((c, i) => (
            <span key={i} className="pl-letter inline-block whitespace-pre">
              {c}
            </span>
          ))}
        </p>
        <div className="mt-8 h-px w-56 max-w-[70vw] bg-white/10">
          <div className="pl-bar h-full origin-left scale-x-0 bg-gradient-to-r from-caramel to-[#f1d3a3]" />
        </div>
        <span ref={count} className="mt-4 font-mono text-xs tracking-[0.4em] text-cream/50">
          000
        </span>
      </div>
    </div>
  );
}

/** Dot + ring cursor that grows over links (fine pointers only). */
function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const enabled = useMedia('(pointer: fine)') && window.matchMedia(MOTION_QUERY).matches;

  useEffect(() => {
    if (!enabled || !dot.current || !ring.current) return;
    const html = document.documentElement;
    html.classList.add('has-cursor');
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.08 });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.08 });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.4, ease: 'power3' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.4, ease: 'power3' });
    const r = ring.current;
    const move = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
    };
    const over = (e: PointerEvent) => r.classList.toggle('is-hover', !!(e.target as Element).closest?.('a,button,[data-cursor]'));
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerover', over);
    return () => {
      html.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', over);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden />
      <div ref={dot} className="cursor-dot" aria-hidden />
    </>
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
    <nav aria-label="Sections" className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 mix-blend-difference lg:flex">
      {SECTIONS.map((id) => (
        <button key={id} onClick={() => scrollToSection(id)} className="group flex items-center justify-end gap-3" aria-label={labels[id]} aria-current={active === id}>
          <span className="pointer-events-none text-xs uppercase tracking-[0.2em] text-[#e7c49a] opacity-0 transition group-hover:opacity-100">{labels[id]}</span>
          <span className={cx('block rounded-full transition-all duration-500', active === id ? 'h-8 w-1.5 bg-[#e7c49a]' : 'size-1.5 bg-[#e7c49a]/60 group-hover:bg-[#e7c49a]')} />
        </button>
      ))}
    </nav>
  );
}

/** One wooden door leaf with two carved panels and a brass handle. */
function Door({ side }: { side: 'left' | 'right' }) {
  return (
    <div className={cx('door relative h-full w-1/2 px-[5%] py-[7%]', side === 'left' ? 'door-left origin-left' : 'door-right origin-right')}>
      <div className="flex h-full flex-col gap-[5%]">
        <div className="door-panel flex-[1.35]" />
        <div className="door-panel flex-1" />
      </div>
      <span className={cx('door-handle absolute top-[64%] h-24 w-2.5 -translate-y-1/2 rounded-full sm:h-32 sm:w-3', side === 'left' ? 'right-[7%]' : 'left-[7%]')} />
    </div>
  );
}

export function LandingPage() {
  const { t } = useTranslation();
  const root = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const motion = useMedia(MOTION_QUERY);
  const hscroll = useMedia(HSCROLL_QUERY);
  const [active, setActive] = useState<string>('home');
  const [intro, setIntro] = useState(() => {
    try {
      return window.matchMedia(MOTION_QUERY).matches && !sessionStorage.getItem(INTRO_KEY);
    } catch {
      return false;
    }
  });
  const wa = whatsappLink(BUSINESS_WHATSAPP, 'Hello Triple Dot WoodCraft, I would like a free consultation.');
  const tel = telLink(BUSINESS_WHATSAPP);

  const finishIntro = useRef(() => {
    try {
      sessionStorage.setItem(INTRO_KEY, '1');
    } catch {
      /* storage blocked – the intro simply plays again next time */
    }
    setIntro(false);
  }).current;

  // Inertial smooth scrolling, driven by GSAP's ticker so pinned scenes stay in sync.
  useEffect(() => {
    if (!motion) return;
    const l = new Lenis({ duration: 1.25, smoothWheel: true, anchors: { duration: 1.8 } });
    lenis = l;
    l.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => l.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      l.destroy();
      lenis = null;
    };
  }, [motion]);

  useEffect(() => {
    if (!lenis) return;
    if (intro) lenis.stop();
    else lenis.start();
  }, [intro, motion]);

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
    const ctx = gsap.context(() => {
      gsap.to(progress.current, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.3 } });
    }, root);

    const mm = gsap.matchMedia(root);
    mm.add(MOTION_QUERY, () => {
      // 1 · DOORS – the page is held while the doors swing open and the room rushes in.
      gsap.set('.hero-word', { yPercent: 110 });
      gsap.set('.hero-fade', { opacity: 0, y: 30 });
      const doors = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '#home', start: 'top top', end: '+=170%', pin: true, scrub: 1, anticipatePin: 1 },
      });
      doors
        .to('.door-title', { opacity: 0, scale: 1.35, filter: 'blur(8px)', duration: 0.25 }, 0)
        .to('.door-glow', { opacity: 1, scaleX: 3, duration: 0.12 }, 0.05)
        .to('.door-left', { rotationY: -108, x: '-6%', duration: 0.6, ease: 'power2.in' }, 0.12)
        .to('.door-right', { rotationY: 108, x: '6%', duration: 0.6, ease: 'power2.in' }, 0.12)
        .to('.door-glow', { opacity: 0, duration: 0.2 }, 0.3)
        .to('.door-shade', { opacity: 0, duration: 0.5 }, 0.2)
        .fromTo('.hero-media', { scale: 1.45 }, { scale: 1, duration: 0.85, ease: 'power1.out' }, 0.1)
        .set('.doors', { autoAlpha: 0 }, 0.75)
        .to('.hero-word', { yPercent: 0, stagger: 0.02, duration: 0.18, ease: 'power3.out' }, 0.66)
        .to('.hero-fade', { opacity: 1, y: 0, stagger: 0.03, duration: 0.15 }, 0.78)
        .to({}, { duration: 0.12 });

      // Door title intro (after the preloader when it plays)
      gsap.from('.door-title > *', { y: 40, opacity: 0, stagger: 0.12, duration: 1.1, ease: 'expo.out', delay: intro ? 2.9 : 0.2 });

      // 2 · KINETIC TYPE – giant words slide against each other with the scroll
      gsap.fromTo('.kin-a', { xPercent: 0 }, { xPercent: -35, ease: 'none', scrollTrigger: { trigger: '.kinetic', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      gsap.fromTo('.kin-b', { xPercent: -35 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.kinetic', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

      // 3 · STATEMENT – words light up one by one as you read down
      gsap.fromTo('.stmt-word', { opacity: 0.12 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 75%', end: 'bottom 45%', scrub: true } });
      gsap.to('.about-img-a', { yPercent: -14, ease: 'none', scrollTrigger: { trigger: '.about-grid', scrub: true } });
      gsap.to('.about-img-b', { yPercent: 16, ease: 'none', scrollTrigger: { trigger: '.about-grid', scrub: true } });

      // Generic reveal for every [data-reveal] element
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 60,
          opacity: 0,
          duration: 1,
          ease: 'power3.out',
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' },
        });
      });
    });

    // 4 · SERVICES – pinned sideways journey through the panels (tablet/desktop)
    mm.add(HSCROLL_QUERY, () => {
      const track = document.querySelector<HTMLElement>('.h-track');
      if (!track) return;
      const distance = () => track.scrollWidth - window.innerWidth;
      const slide = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: '#services', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.utils.toArray<HTMLElement>('.h-panel').forEach((panel) => {
        gsap.fromTo(
          panel.querySelector('.h-img'),
          { xPercent: -12, scale: 1.15 },
          { xPercent: 12, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } },
        );
        gsap.from(panel.querySelector('.h-num'), {
          yPercent: 60,
          opacity: 0,
          ease: 'power2.out',
          scrollTrigger: { trigger: panel, containerAnimation: slide, start: 'left 85%', end: 'left 35%', scrub: true },
        });
      });
      gsap.to('.h-progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#services', start: 'top top', end: () => `+=${distance()}`, scrub: true } });
    });

    mm.add(MOTION_QUERY, () => {
      // 5 · SHOWREEL – a small framed picture grows to fill the whole screen
      const reel = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '.showreel', start: 'top top', end: '+=130%', pin: true, scrub: 1, anticipatePin: 1 },
      });
      reel
        .fromTo('.reel-frame', { clipPath: 'inset(24% 30% 24% 30% round 32px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1 }, 0)
        .fromTo('.reel-media', { scale: 1.4 }, { scale: 1, duration: 1 }, 0)
        .fromTo('.reel-left', { xPercent: 0 }, { xPercent: -120, opacity: 0, duration: 0.7 }, 0)
        .fromTo('.reel-right', { xPercent: 0 }, { xPercent: 120, opacity: 0, duration: 0.7 }, 0)
        .from('.reel-word', { yPercent: 110, stagger: 0.04, duration: 0.3 }, 0.65);

      // 6 · PROCESS – the wave draws itself, steps pop in
      const path = document.querySelector<SVGPathElement>('.process-path');
      if (path) {
        const len = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '#process', start: 'top 65%', end: 'center 40%', scrub: true } });
      }
      gsap.from('.process-step', {
        scale: 0.5,
        opacity: 0,
        duration: 0.8,
        ease: 'back.out(1.8)',
        stagger: 0.18,
        scrollTrigger: { trigger: '#process', start: 'top 55%', toggleActions: 'play none none reverse' },
      });

      // 7 · APP – phone flies in and tilts with the scroll
      gsap.fromTo('.app-phone', { y: 160, rotate: 10, opacity: 0 }, { y: 0, rotate: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '#app', start: 'top 85%', end: 'center 60%', scrub: 1 } });

      // 8 · CONTACT – background settles, giant line rises
      gsap.fromTo('.contact-img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });
      gsap.from('.cta-word', { yPercent: 110, stagger: 0.06, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#contact', start: 'top 60%', toggleActions: 'play none none reverse' } });

      // Magnetic buttons
      const cleanups: Array<() => void> = [];
      if (window.matchMedia('(pointer: fine)').matches) {
        gsap.utils.toArray<HTMLElement>('[data-magnetic]').forEach((el) => {
          const x = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
          const y = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'elastic.out(1, 0.4)' });
          const move = (e: PointerEvent) => {
            const r = el.getBoundingClientRect();
            x((e.clientX - r.left - r.width / 2) * 0.35);
            y((e.clientY - r.top - r.height / 2) * 0.35);
          };
          const leave = () => {
            x(0);
            y(0);
          };
          el.addEventListener('pointermove', move);
          el.addEventListener('pointerleave', leave);
          cleanups.push(() => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerleave', leave);
          });
        });
      }
      return () => cleanups.forEach((c) => c());
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    return () => {
      window.removeEventListener('load', refresh);
      mm.revert();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hscroll]);

  const kinetic = (keys: readonly string[]) =>
    [...keys, ...keys].map((k, i) => (
      <span key={i} className="flex shrink-0 items-center gap-[4vw] pr-[4vw]">
        {t(`enums.projectType.${k}`)}
        <span className="text-[0.35em] text-caramel">✦</span>
      </span>
    ));

  return (
    <div ref={root} className="overflow-x-clip bg-[#140c07]">
      {intro && <Preloader onDone={finishIntro} />}
      {motion && <div className="grain" aria-hidden />}
      <Cursor />
      <div ref={progress} className="fixed inset-x-0 top-0 z-[60] h-[3px] origin-left scale-x-0 bg-gradient-to-r from-caramel via-[#f1d3a3] to-walnut" aria-hidden />
      <SectionDots active={active} />

      {/* 1 · HERO – wooden doors open into the room */}
      <section id="home" className="relative h-[100svh] overflow-hidden bg-[#140c07]">
        <div className="hero-media absolute inset-0">
          <Media img="/brand/interiors/hero-living.webp" video={HERO_VIDEO_URL} className="size-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#140c07]/90 via-[#1f130b]/60 to-[#1f130b]/10" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#140c07] to-transparent" />

        <div className="hero-content relative mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-5 pb-16 pt-28 sm:px-8">
          <p className="hero-fade mb-6 inline-flex w-fit items-center gap-3 text-xs font-semibold uppercase tracking-[0.35em] text-[#e7c49a]">
            <span className="h-px w-10 bg-[#e7c49a]/70" /> {t('app.tagline')}
          </p>
          <h1 className="max-w-5xl font-display text-[clamp(2.6rem,8vw,7.5rem)] font-bold leading-[0.95] text-cream">
            <span className="block">
              <Words text={t('landing.heroTitleA')} className="hero-word" />
            </span>
            <span className="text-gold block">
              <Words text={t('landing.heroTitleB')} className="hero-word" />
            </span>
          </h1>
          <p className="hero-fade mt-7 max-w-xl text-lg text-cream/80">{t('landing.heroBody')}</p>
          <div className="hero-fade mt-10 flex flex-wrap gap-4">
            <Link data-magnetic to="/designs" className="group inline-flex items-center gap-2 rounded-full bg-cream px-8 py-4 font-semibold text-walnut shadow-2xl transition-colors hover:bg-white">
              {t('landing.exploreDesigns')} <ArrowRight className="size-5 transition group-hover:translate-x-1" />
            </Link>
            <a
              data-magnetic
              href={wa ?? '/signup'}
              target={wa ? '_blank' : undefined}
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-cream/50 px-8 py-4 font-semibold text-cream backdrop-blur transition-colors hover:bg-cream hover:text-walnut"
            >
              <MessageCircle className="size-5" /> {t('landing.freeConsultation')}
            </a>
          </div>
          <ul className="hero-fade mt-14 hidden gap-10 text-sm text-cream/70 sm:flex">
            {[t('landing.badges.quality'), t('landing.badges.modern'), t('landing.badges.support')].map((b) => (
              <li key={b} className="flex items-center gap-3">
                <span className="size-1.5 rotate-45 bg-[#e7c49a]" /> {b}
              </li>
            ))}
          </ul>
        </div>

        {motion && (
          <div className="doors absolute inset-0 z-10" aria-hidden>
            <div className="door-shade absolute inset-0 bg-[#140c07]" />
            <div className="absolute inset-0 flex" style={{ perspective: '1600px' }}>
              <Door side="left" />
              <Door side="right" />
            </div>
            <div className="door-glow absolute inset-y-0 left-1/2 w-2 -translate-x-1/2 bg-[#ffe2b0] opacity-40 blur-md" />
            <div className="door-title pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <img src="/brand/logo-mark.png" alt="" className="w-48 drop-shadow-[0_12px_30px_rgba(0,0,0,0.7)] sm:w-64" />
              <p className="text-gold mt-6 font-display text-[clamp(2.2rem,6vw,5rem)] font-bold leading-none drop-shadow-xl">Triple Dot WoodCraft</p>
              <p className="mt-4 text-sm uppercase tracking-[0.4em] text-cream/85 drop-shadow">{t('app.tagline')}</p>
              <p className="mt-12 flex flex-col items-center gap-3 text-xs uppercase tracking-[0.3em] text-cream/70">
                {t('landing.doorsHint')}
                <span className="flex h-10 w-6 justify-center rounded-full border border-cream/50 pt-1.5">
                  <span className="size-1.5 animate-bounce rounded-full bg-cream" />
                </span>
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2 · KINETIC TYPE */}
      <div className="kinetic relative overflow-hidden border-y border-white/5 bg-[#140c07] py-10 font-display font-bold uppercase leading-none sm:py-16" aria-hidden>
        <div className="kin-a text-outline-gold flex w-max whitespace-nowrap text-[clamp(3.5rem,11vw,10rem)]">{kinetic(KINETIC_A)}</div>
        <div className="kin-b mt-2 flex w-max whitespace-nowrap text-[clamp(3.5rem,11vw,10rem)] text-cream/90">{kinetic(KINETIC_B)}</div>
      </div>

      {/* 3 · ABOUT – statement + why us */}
      <section id="about" className="relative overflow-hidden rounded-t-[2.5rem] bg-cream py-28 sm:py-36">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <p className="eyebrow !justify-start">{t('landing.statementEyebrow')}</p>
          <p className="statement mt-8 font-display text-[clamp(1.9rem,4.6vw,4rem)] font-semibold leading-[1.15] text-wood">
            {t('landing.aboutBody')
              .split(' ')
              .map((w, i) => (
                <span key={i} className="stmt-word">
                  {w}{' '}
                </span>
              ))}
          </p>
        </div>

        <div className="about-grid mx-auto mt-24 grid w-full max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div className="relative mx-auto h-[440px] w-full max-w-lg sm:h-[560px]">
            <img src="/brand/interiors/proj-2.webp" alt="" loading="lazy" className="about-img-a absolute left-0 top-0 h-[78%] w-[72%] rounded-[2rem] object-cover shadow-[var(--shadow-lift)]" />
            <img src="/brand/interiors/proj-4.webp" alt="" loading="lazy" className="about-img-b absolute bottom-0 right-0 h-[60%] w-[58%] rounded-[2rem] border-8 border-cream object-cover shadow-[var(--shadow-lift)]" />
            <div className="wood absolute bottom-10 left-6 rounded-2xl px-5 py-4 text-cream shadow-xl" data-reveal>
              <p className="font-display text-xl font-semibold">{t('landing.badges.quality')}</p>
              <p className="text-xs text-cream/75">{t('app.tagline')}</p>
            </div>
          </div>
          <div>
            <p className="eyebrow !justify-start" data-reveal>
              {t('landing.aboutEyebrow')}
            </p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-wood sm:text-6xl" data-reveal>
              {t('landing.whyTitle')}
            </h2>
            <div className="mt-12 grid gap-6 sm:grid-cols-2">
              {WHY.map((w, i) => (
                <div key={w.key} className="group flex gap-4 rounded-2xl p-3 transition hover:bg-surface hover:shadow-[var(--shadow-soft)]" data-reveal data-delay={i * 0.08}>
                  <span className="icon-badge size-12 shrink-0 transition group-hover:rotate-6 group-hover:scale-110">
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
      </section>

      {/* 4 · SERVICES – sideways scroll */}
      <section id="services" className={cx('wood relative overflow-hidden', hscroll ? 'h-[100svh]' : 'py-24')}>
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-black/60" />
        <div className={cx('h-track relative flex', hscroll ? 'h-full w-max items-center pt-14' : 'flex-col gap-8 px-5')}>
          <div className={cx('flex shrink-0 flex-col justify-center', hscroll ? 'h-full w-[42vw] pl-[6vw] pr-[4vw]' : '')}>
            <p className="eyebrow !justify-start !text-[#e7c49a] before:!bg-[#e7c49a]/60 after:!hidden">{t('landing.servicesEyebrow')}</p>
            <h2 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.8rem)] font-bold leading-[1.02] text-cream">{t('landing.servicesTitle')}</h2>
            {hscroll && (
              <p className="mt-10 flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-cream/60">
                {t('landing.swipeHint')} <ArrowRight className="size-4" />
              </p>
            )}
          </div>
          {SERVICES.map((s, i) => (
            <Link
              to="/designs"
              key={s.key}
              data-cursor
              className={cx('h-panel group relative block shrink-0 overflow-hidden rounded-[2rem] shadow-2xl ring-1 ring-white/10', hscroll ? 'mr-[4vw] h-[72svh] w-[58vw] lg:w-[46vw]' : 'h-[420px] w-full')}
            >
              <img src={`/brand/interiors/${s.img}.webp`} alt="" loading="lazy" className="h-img absolute inset-0 size-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#140c07]/95 via-[#140c07]/25 to-transparent" />
              <span className="h-num text-outline absolute right-6 top-2 font-display text-[clamp(5rem,12vw,11rem)] font-bold leading-none">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div className="absolute inset-x-0 bottom-0 p-7 text-cream sm:p-10">
                <span className="mb-5 flex size-14 items-center justify-center rounded-full bg-cream/15 ring-1 ring-cream/30 backdrop-blur transition group-hover:bg-[#e7c49a] group-hover:text-wood">
                  <s.icon className="size-6" />
                </span>
                <p className="font-display text-3xl font-semibold sm:text-5xl">{t(`landing.services.${s.key}`)}</p>
                <p className="mt-2 text-cream/75">{t(`landing.services.${s.key}Sub`)}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#e7c49a]">
                  {t('landing.exploreDesigns')} <ArrowRight className="size-4 transition group-hover:translate-x-2" />
                </span>
              </div>
            </Link>
          ))}
          {hscroll && <div className="w-[2vw] shrink-0" />}
        </div>
        {hscroll && (
          <div className="absolute inset-x-[6vw] bottom-8 h-px bg-white/15">
            <div className="h-progress h-full origin-left scale-x-0 bg-[#e7c49a]" />
          </div>
        )}
      </section>

      {/* 5 · PROJECTS – picture grows to full screen, then an endless gallery */}
      <section id="projects" className="relative bg-[#140c07]">
        <div className="showreel relative h-[100svh] overflow-hidden">
          <div className="reel-frame absolute inset-0 overflow-hidden" style={motion ? undefined : { clipPath: 'none' }}>
            <Media img="/brand/interiors/living-wide.webp" video={SHOWREEL_VIDEO_URL} className="reel-media size-full object-cover" />
            <div className="absolute inset-0 bg-[#140c07]/45" />
          </div>
          {motion && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-[4vw] font-display text-[clamp(2.5rem,7vw,7rem)] font-bold uppercase leading-none text-cream/90" aria-hidden>
              <span className="reel-left">{t('landing.services.living').split(' ')[0]}</span>
              <span className="reel-right text-outline-gold">{t('landing.services.kitchens').split(' ').slice(-1)[0]}</span>
            </div>
          )}
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <p className="eyebrow !text-[#e7c49a] before:!bg-[#e7c49a]/60 after:!bg-[#e7c49a]/60">{t('landing.projectsEyebrow')}</p>
            <h2 className="mt-5 max-w-5xl font-display text-[clamp(2.4rem,6.5vw,6.5rem)] font-bold leading-[1] text-cream">
              <Words text={t('landing.showreelTitle')} className="reel-word" />
            </h2>
          </div>
        </div>

        <div className="overflow-hidden rounded-b-[2.5rem] bg-cream pb-24 pt-24">
          <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
            <h2 className="text-center font-display text-4xl font-bold text-wood sm:text-6xl" data-reveal>
              {t('landing.projectsTitle')}
            </h2>
            <p className="mt-3 text-center text-xs text-muted" data-reveal>
              {t('landing.sampleNotice')}
            </p>
          </div>
          <div className="marquee-mask mt-12 space-y-5">
            {[0, 1].map((row) => (
              <div key={row} className={cx('marquee-row flex w-max gap-5', row === 1 && 'marquee-reverse')}>
                {[...GALLERY, ...GALLERY].map((img, i) => (
                  <div key={i} className="h-48 w-72 shrink-0 overflow-hidden rounded-3xl shadow-[var(--shadow-soft)] sm:h-60 sm:w-96">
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
          <div className="mt-12 flex justify-center" data-reveal>
            <Link data-magnetic to="/designs" className="group inline-flex items-center gap-2 rounded-full bg-walnut px-8 py-4 font-semibold text-cream shadow-[var(--shadow-lift)] transition-colors hover:bg-wood">
              {t('landing.viewAllProjects')} <ArrowRight className="size-5 transition group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6 · PROCESS */}
      <section id="process" className="relative overflow-hidden bg-[#140c07] py-28 sm:py-36">
        <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-caramel/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-40 size-[420px] rounded-full bg-walnut/30 blur-3xl" />
        <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
          <p className="eyebrow !text-[#e7c49a] before:!bg-[#e7c49a]/60 after:!bg-[#e7c49a]/60" data-reveal>
            {t('landing.processEyebrow')}
          </p>
          <h2 className="mt-4 text-center font-display text-4xl font-bold text-cream sm:text-6xl" data-reveal>
            {t('landing.processTitle')}
          </h2>
          <div className="relative mt-24">
            <svg className="absolute inset-x-[12.5%] top-2 hidden h-20 w-3/4 sm:block" viewBox="0 0 600 80" preserveAspectRatio="none" fill="none" aria-hidden>
              <path d="M0 40 C 75 -10, 125 90, 200 40 S 325 -10, 400 40 S 525 90, 600 40" stroke="rgb(231 196 154 / 0.15)" strokeWidth="2" />
              <path className="process-path" d="M0 40 C 75 -10, 125 90, 200 40 S 325 -10, 400 40 S 525 90, 600 40" stroke="#e7c49a" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
            <ol className="relative grid grid-cols-2 gap-y-14 sm:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.key} className="process-step flex flex-col items-center text-center">
                  <span className="relative">
                    <span className="flex size-24 items-center justify-center rounded-full bg-gradient-to-br from-[#e7c49a] to-caramel text-wood shadow-[0_0_60px_rgba(231,196,154,0.25)] ring-8 ring-[#140c07]">
                      <s.icon className="size-9" />
                    </span>
                    <span className="absolute -right-2 -top-2 font-display text-3xl font-bold text-cream/90">{String(i + 1).padStart(2, '0')}</span>
                  </span>
                  <p className="mt-6 font-display text-2xl font-semibold text-cream">{t(`landing.steps.${s.key}`)}</p>
                  <p className="text-sm text-cream/60">{t(`landing.steps.${s.key}Sub`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 7 · APP */}
      <section id="app" className="relative overflow-hidden rounded-t-[2.5rem] bg-cream py-28">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <p className="eyebrow !justify-start" data-reveal>
              {t('landing.appEyebrow')}
            </p>
            <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-wood sm:text-6xl" data-reveal>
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
              <Link data-magnetic to="/install" className="inline-flex items-center gap-2 rounded-full bg-walnut px-8 py-4 font-semibold text-cream shadow-[var(--shadow-lift)] transition-colors hover:bg-wood">
                <Download className="size-5" /> {t('install.cta')}
              </Link>
              <p className="text-sm text-muted">{t('install.iosSoon')}</p>
            </div>
          </div>
          <div className="order-1 flex justify-center lg:order-2">
            <div className="app-phone relative">
              <div className="absolute -inset-10 rounded-full bg-caramel/25 blur-3xl" aria-hidden />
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
      </section>

      {/* 8 · CONTACT */}
      <section id="contact" className="relative flex min-h-[100svh] items-center overflow-hidden py-28">
        <img src="/brand/interiors/promo-room.webp" alt="" loading="lazy" className="contact-img absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-[#140c07]/95 via-[#3b2416]/80 to-[#140c07]/75" />
        <div className="relative mx-auto w-full max-w-6xl px-5 text-center sm:px-8">
          <p className="eyebrow !text-[#e7c49a] before:!bg-[#e7c49a]/60 after:!bg-[#e7c49a]/60">{t('landing.contactEyebrow')}</p>
          <h2 className="mt-6 font-display text-[clamp(2.6rem,7.5vw,7rem)] font-bold leading-[0.98] text-cream">
            <Words text={t('landing.ctaTitle')} className="cta-word" />
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-lg text-cream/80" data-reveal>
            {t('landing.ctaBody')}
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-4" data-reveal>
            {wa && (
              <a data-magnetic href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-8 py-4 font-semibold text-white shadow-xl hover:brightness-110">
                <MessageCircle className="size-5" /> WhatsApp
              </a>
            )}
            {tel && (
              <a data-magnetic href={tel} className="inline-flex items-center gap-2 rounded-full bg-cream px-8 py-4 font-semibold text-walnut shadow-xl transition-colors hover:bg-white">
                <Phone className="size-5" /> {t('landing.callUs')}
              </a>
            )}
            <Link data-magnetic to="/signup" className="inline-flex items-center gap-2 rounded-full border border-cream/60 px-8 py-4 font-semibold text-cream transition-colors hover:bg-cream hover:text-walnut">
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
