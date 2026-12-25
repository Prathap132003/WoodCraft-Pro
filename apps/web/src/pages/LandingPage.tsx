import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  Armchair,
  ArrowRight,
  ArrowUp,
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
import { HERO_VIDEO_URL } from '@/config/app';
import { cx } from '@/components/ui';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const SECTIONS = ['home', 'about', 'services', 'projects', 'process', 'app', 'contact'] as const;

const SERVICES = [
  { key: 'kitchens', img: 'kitchen-green', icon: UtensilsCrossed },
  { key: 'wardrobes', img: 'wardrobe-lit', icon: DoorClosed },
  { key: 'living', img: 'tv-unit-marble', icon: Sofa },
  { key: 'furniture', img: 'pooja-unit', icon: Armchair },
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

type ProjectKind = 'kitchens' | 'wardrobes' | 'doors' | 'living';

/** Our own finished work, laid out as a bento grid (spans are for the 4-column desktop grid). */
const PROJECTS: { img: string; kind: ProjectKind; wide?: boolean; tall?: boolean }[] = [
  { img: 'living-partition', kind: 'living', wide: true, tall: true },
  { img: 'carved-door', kind: 'doors', tall: true },
  { img: 'kitchen-green', kind: 'kitchens', tall: true },
  { img: 'wardrobe-lit', kind: 'wardrobes', wide: true, tall: true },
  { img: 'tv-wall', kind: 'living' },
  { img: 'kitchen-maroon', kind: 'kitchens' },
  { img: 'door-teak', kind: 'doors', tall: true },
  { img: 'wardrobe-pink', kind: 'wardrobes', tall: true },
  { img: 'pooja-unit', kind: 'living', wide: true },
  { img: 'kitchen-grey', kind: 'kitchens', tall: true },
  { img: 'wardrobe-sage', kind: 'wardrobes', wide: true },
  { img: 'tv-unit-stairs', kind: 'living', tall: true },
  { img: 'door-oval', kind: 'doors', tall: true },
  { img: 'kitchen-white', kind: 'kitchens' },
];

/** Label for each kind (reuses the project-type names). */
const KIND_LABEL: Record<ProjectKind, string> = {
  kitchens: 'enums.projectType.KITCHEN_INTERIORS',
  wardrobes: 'enums.projectType.WARDROBES',
  doors: 'enums.projectType.WOODEN_DOORS',
  living: 'landing.services.living',
};

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';
const HSCROLL_QUERY = '(min-width: 1024px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)';
const INTRO_KEY = 'td-intro-seen';

let lenis: Lenis | null = null;

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { duration: 1.6 });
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

/** One of our project photos (public/work), served small to phones and full size to big screens. */
function Pic({ name, className, sizes = '(max-width: 768px) 100vw, 50vw', eager }: { name: string; className?: string; sizes?: string; eager?: boolean }) {
  return (
    <img
      src={`/work/${name}.webp`}
      srcSet={`/work/${name}-sm.webp 800w, /work/${name}.webp 1600w`}
      sizes={sizes}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
    />
  );
}

/** Splits text into masked words for reveal animations. */
function Words({ text, className }: { text: string; className: string }) {
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <span className={cx('inline-block', className)}>{w}&nbsp;</span>
        </span>
      ))}
    </>
  );
}

/** Small numbered label used above every section heading. */
function Label({ n, children, light }: { n: string; children: React.ReactNode; light?: boolean }) {
  return (
    <p className={cx('flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.35em]', light ? 'text-[#d9b382]' : 'text-caramel')}>
      <span className="font-luxe text-base italic tracking-normal">{n}</span>
      <span className={cx('h-px w-12', light ? 'bg-[#d9b382]/50' : 'bg-caramel/50')} />
      {children}
    </p>
  );
}

/** Gold logo intro with a counter, then a curtain wipe. Once per browser session. */
function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const n = { v: 0 };
      const tl = gsap.timeline({ onComplete: onDone });
      tl.from('.pl-logo', { scale: 0.85, opacity: 0, duration: 0.8, ease: 'expo.out' })
        .from('.pl-name', { y: 16, opacity: 0, duration: 0.6, ease: 'power3.out' }, 0.2)
        .to(n, { v: 100, duration: 1.1, ease: 'power2.inOut', onUpdate: () => count.current && (count.current.textContent = String(Math.round(n.v)).padStart(3, '0')) }, 0)
        .to('.pl-bar', { scaleX: 1, duration: 1.1, ease: 'power2.inOut' }, 0)
        .to('.pl-inner', { opacity: 0, duration: 0.3 }, '+=0.05')
        .to('.pl-top', { yPercent: -100, duration: 0.8, ease: 'expo.inOut' }, '-=0.05')
        .to('.pl-bottom', { yPercent: 100, duration: 0.8, ease: 'expo.inOut' }, '<');
    }, root);
    return () => ctx.revert();
  }, [onDone]);

  return (
    <div ref={root} className="fixed inset-0 z-[100]" aria-hidden>
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-[#120a06]" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#120a06]" />
      <div className="pl-inner absolute inset-0 flex flex-col items-center justify-center px-6">
        <img src="/brand/logo-mark.png" alt="" className="pl-logo w-52 max-w-[64vw]" />
        <p className="pl-name mt-5 text-center font-luxe text-2xl font-semibold tracking-[0.18em] text-[#e7c49a] sm:text-3xl">TRIPLE DOT WOODCRAFT</p>
        <div className="mt-8 h-px w-52 max-w-[64vw] bg-white/10">
          <div className="pl-bar h-full origin-left scale-x-0 bg-[#e7c49a]" />
        </div>
        <span ref={count} className="mt-4 text-[11px] tracking-[0.4em] text-cream/40">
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
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.1 });
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.1 });
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.35, ease: 'power3' });
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.35, ease: 'power3' });
    const r = ring.current;
    let hovering = false;
    const move = (e: PointerEvent) => {
      dx(e.clientX);
      dy(e.clientY);
      rx(e.clientX);
      ry(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const h = !!(e.target as Element).closest?.('a,button,[data-cursor]');
      if (h !== hovering) {
        hovering = h;
        r.classList.toggle('is-hover', h);
      }
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerover', over, { passive: true });
    return () => {
      html.classList.remove('has-cursor');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerover', over);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <>
      <div ref={ring} className="cursor-ring" aria-hidden>
        <span />
      </div>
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
    <nav aria-label="Sections" className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-3 rounded-full bg-[#120a06]/40 px-2 py-3 xl:flex">
      {SECTIONS.map((id) => (
        <button key={id} onClick={() => scrollToSection(id)} className="group relative flex justify-center" aria-label={labels[id]} aria-current={active === id}>
          <span className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#120a06]/85 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-[#e7c49a] opacity-0 transition group-hover:opacity-100">
            {labels[id]}
          </span>
          <span className={cx('block w-1.5 rounded-full transition-all duration-500', active === id ? 'h-7 bg-[#e7c49a]' : 'h-1.5 bg-[#e7c49a]/45 group-hover:bg-[#e7c49a]')} />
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

/** Filterable bento grid of our projects. */
function ProjectsShowcase() {
  const { t } = useTranslation();
  const [kind, setKind] = useState<ProjectKind | 'all'>('all');
  const grid = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const shown = PROJECTS.filter((p) => kind === 'all' || p.kind === kind);

  // Tiles settle in after a filter change.
  useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!window.matchMedia(MOTION_QUERY).matches || !grid.current) return;
    const tiles = grid.current.querySelectorAll('.proj-tile');
    const tw = gsap.fromTo(tiles, { opacity: 0, y: 30, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.05, ease: 'power3.out', overwrite: true });
    ScrollTrigger.refresh();
    return () => {
      tw.kill();
    };
  }, [kind]);

  const chips: Array<ProjectKind | 'all'> = ['all', 'kitchens', 'wardrobes', 'doors', 'living'];
  return (
    <div className="relative rounded-t-[2.5rem] bg-cream pb-24 pt-24 sm:pb-32 sm:pt-28">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <Label n="04">{t('landing.projectsEyebrow')}</Label>
            <h2 className="mt-5 max-w-2xl font-luxe text-[clamp(2.6rem,5vw,4.6rem)] font-semibold leading-[0.98] text-wood">
              <Words text={t('landing.showreelTitle')} className="reel-word" />
            </h2>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label={t('common.filter')}>
            {chips.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={kind === c}
                onClick={() => setKind(c)}
                className={cx(
                  'rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.15em] transition-colors',
                  kind === c ? 'border-wood bg-wood text-cream' : 'border-wood/15 text-wood/70 hover:border-wood/50 hover:text-wood',
                )}
              >
                {c === 'all' ? t('common.all') : t(KIND_LABEL[c])}
              </button>
            ))}
          </div>
        </div>

        <div ref={grid} className="proj-grid mt-12 grid grid-flow-dense auto-rows-[150px] grid-cols-2 gap-3 sm:auto-rows-[190px] sm:gap-4 lg:auto-rows-[210px] lg:grid-cols-4">
          {shown.map((p) => (
            <Link
              key={p.img}
              to="/designs"
              className={cx('proj-tile group relative overflow-hidden rounded-[1.4rem] bg-sand', p.wide && 'col-span-2', p.tall && 'row-span-2')}
            >
              <Pic name={p.img} sizes="(max-width: 1024px) 50vw, 25vw" className="size-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#120a06]/75 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-cream/90">{t(KIND_LABEL[p.kind])}</p>
                <span className="flex size-9 translate-y-2 items-center justify-center rounded-full bg-cream text-wood opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  <ArrowRight className="size-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link to="/designs" className="group inline-flex items-center gap-2 rounded-full bg-walnut px-8 py-4 text-sm font-semibold text-cream shadow-[var(--shadow-lift)] transition-colors hover:bg-wood">
            {t('landing.viewAllProjects')} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </div>
  );
}

const primaryBtn =
  'group inline-flex items-center gap-2 rounded-full bg-[#e7c49a] px-7 py-3.5 text-sm font-semibold text-[#2b1a0f] shadow-[0_12px_40px_-12px_rgba(231,196,154,0.6)] transition-colors hover:bg-[#f1d3a3]';
const ghostBtn =
  'inline-flex items-center gap-2 rounded-full border border-cream/30 px-7 py-3.5 text-sm font-semibold text-cream transition-colors hover:border-cream hover:bg-cream hover:text-[#2b1a0f]';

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

  // Light inertial scrolling, driven by GSAP's ticker so pinned scenes stay in sync.
  useEffect(() => {
    if (!motion) return;
    // Always start at the doors – a restored mid-page position would skip the opening scene.
    if (!window.location.hash) window.scrollTo(0, 0);
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.4, smoothWheel: true, anchors: { duration: 1.6 } });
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
      gsap.to(progress.current, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });
    }, root);

    const mm = gsap.matchMedia(root);
    // Scenes are created top-to-bottom so pinned sections measure correctly.
    mm.add(MOTION_QUERY, () => {
      // 1 · DOORS – the page holds while the doors swing open into the room.
      gsap.set('.hero-word', { yPercent: 105 });
      gsap.set('.hero-fade', { opacity: 0, y: 24 });
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '#home', start: 'top top', end: '+=120%', pin: true, scrub: true, anticipatePin: 1 },
        })
        .to('.door-title', { opacity: 0, y: -40, scale: 1.08, duration: 0.2 }, 0)
        .to('.door-glow', { opacity: 1, scaleX: 3, duration: 0.1 }, 0.04)
        .to('.door-left', { rotationY: -105, duration: 0.55, ease: 'power2.in' }, 0.08)
        .to('.door-right', { rotationY: 105, duration: 0.55, ease: 'power2.in' }, 0.08)
        .to('.door-glow', { opacity: 0, duration: 0.15 }, 0.25)
        .to('.door-shade', { opacity: 0, duration: 0.4 }, 0.15)
        .fromTo('.hero-bg', { scale: 1.35 }, { scale: 1.05, duration: 0.8, ease: 'power2.out' }, 0.08)
        .set('.doors', { autoAlpha: 0 }, 0.66)
        .to('.hero-word', { yPercent: 0, stagger: 0.025, duration: 0.16, ease: 'power3.out' }, 0.5)
        .to('.hero-fade', { opacity: 1, y: 0, stagger: 0.03, duration: 0.14 }, 0.62)
        .to({}, { duration: 0.12 });

      gsap.from('.door-title > *', { y: 30, opacity: 0, stagger: 0.1, duration: 1, ease: 'expo.out', delay: intro ? 2.1 : 0.15 });

      // 2 · KINETIC TYPE
      gsap.fromTo('.kin-a', { xPercent: 0 }, { xPercent: -30, ease: 'none', scrollTrigger: { trigger: '.kinetic', start: 'top bottom', end: 'bottom top', scrub: true } });
      gsap.fromTo('.kin-b', { xPercent: -30 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: '.kinetic', start: 'top bottom', end: 'bottom top', scrub: true } });

      // 3 · STATEMENT – words light up as you read
      gsap.fromTo('.stmt-word', { opacity: 0.14 }, { opacity: 1, stagger: 0.05, ease: 'none', scrollTrigger: { trigger: '.statement', start: 'top 80%', end: 'bottom 50%', scrub: true } });
      gsap.fromTo('.about-img-a', { y: 40 }, { y: -40, ease: 'none', scrollTrigger: { trigger: '.about-grid', scrub: true } });
      gsap.fromTo('.about-img-b', { y: -20 }, { y: 50, ease: 'none', scrollTrigger: { trigger: '.about-grid', scrub: true } });

      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
        gsap.from(el, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: 'power3.out',
          delay: Number(el.dataset.delay ?? 0),
          scrollTrigger: { trigger: el, start: 'top 90%', once: true },
        });
      });
    });

    // 4 · SERVICES – pinned sideways journey through the cards (desktop)
    mm.add(HSCROLL_QUERY, () => {
      const track = document.querySelector<HTMLElement>('.h-track');
      if (!track) return;
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const slide = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: '#services', start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: true, invalidateOnRefresh: true, anticipatePin: 1 },
      });
      gsap.utils.toArray<HTMLElement>('.h-card').forEach((card) => {
        gsap.from(card, {
          y: 80,
          rotate: 3,
          opacity: 0.2,
          ease: 'power2.out',
          scrollTrigger: { trigger: card, containerAnimation: slide, start: 'left 100%', end: 'left 60%', scrub: true },
        });
      });
      gsap.to('.h-progress', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '#services', start: 'top top', end: () => `+=${distance()}`, scrub: true } });
    });

    mm.add(MOTION_QUERY, () => {
      // 5 · PROJECTS – heading rises, tiles arrive in waves as they scroll in
      gsap.from('.reel-word', { yPercent: 105, stagger: 0.05, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.proj-grid', start: 'top 95%', once: true } });
      gsap.set('.proj-tile', { opacity: 0, y: 60 });
      ScrollTrigger.batch('.proj-tile', {
        start: 'top 92%',
        once: true,
        onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', overwrite: true }),
      });

      // Framed photo grows to full screen (transform only, so it stays smooth)
      gsap
        .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.reel', start: 'top top', end: '+=110%', pin: true, scrub: true, anticipatePin: 1 } })
        .fromTo('.reel-frame', { scale: 0.55, borderRadius: 36 }, { scale: 1, borderRadius: 0, duration: 1 }, 0)
        .fromTo('.reel-media', { scale: 1.35 }, { scale: 1, duration: 1 }, 0)
        .fromTo('.reel-caption', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3 }, 0.75);

      // 6 · PROCESS – the wave draws itself, steps rise in
      const path = document.querySelector<SVGPathElement>('.process-path');
      if (path) {
        const len = path.getTotalLength();
        gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '#process', start: 'top 65%', end: 'center 45%', scrub: true } });
      }
      gsap.from('.process-step', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: '#process', start: 'top 60%', once: true } });

      // 7 · APP – phone rises with the scroll
      gsap.fromTo('.app-phone', { y: 120, rotate: 6 }, { y: 0, rotate: 0, ease: 'none', scrollTrigger: { trigger: '#app', start: 'top bottom', end: 'center center', scrub: true } });

      // 8 · CONTACT
      gsap.fromTo('.contact-img', { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: true } });
      gsap.from('.cta-word', { yPercent: 105, stagger: 0.05, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '#contact', start: 'top 65%', once: true } });
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    return () => {
      window.removeEventListener('load', refresh);
      mm.revert();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hscroll]);

  const kinetic = (keys: readonly string[]) =>
    [...keys, ...keys].map((k, i) => (
      <span key={i} className="flex shrink-0 items-center gap-[3vw] pr-[3vw]">
        {t(`enums.projectType.${k}`)}
        <span className="text-[0.3em] text-caramel">✦</span>
      </span>
    ));

  return (
    <div ref={root} className="overflow-x-clip bg-[#120a06] font-body">
      {intro && <Preloader onDone={finishIntro} />}
      {motion && <div className="grain" aria-hidden />}
      <Cursor />
      <div ref={progress} className="fixed inset-x-0 top-0 z-[60] h-[2px] origin-left scale-x-0 bg-[#e7c49a]" aria-hidden />
      <SectionDots active={active} />

      {/* 1 · HERO – wooden doors open into the room */}
      <section id="home" className="relative h-[100svh] min-h-[620px] overflow-hidden bg-[#120a06]">
        {/* The room behind the doors – our own living-room partition work */}
        <div className="hero-bg absolute inset-0">
          {HERO_VIDEO_URL ? (
            <video className="size-full object-cover" src={HERO_VIDEO_URL} poster="/work/living-partition.webp" autoPlay muted loop playsInline preload="metadata" aria-hidden />
          ) : (
            <Pic name="living-partition" sizes="100vw" eager className="size-full object-cover" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#120a06]/95 via-[#120a06]/70 to-[#120a06]/15" />
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#120a06] to-transparent" />

        <div className="relative mx-auto flex h-full w-full max-w-7xl items-center px-5 pb-10 pt-24 sm:px-8">
          <div className="relative z-[1] max-w-3xl">
            <p className="hero-fade mb-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-[#d9b382]">
              <span className="h-px w-10 bg-[#d9b382]/60" /> {t('app.tagline')}
            </p>
            <h1 className="font-luxe text-[clamp(2.8rem,min(7vw,11.5vh),7rem)] font-semibold leading-[0.92] tracking-[-0.01em] text-cream">
              <span className="block">
                <Words text={t('landing.heroTitleA')} className="hero-word" />
              </span>
              <span className="block italic text-[#e7c49a]">
                <Words text={t('landing.heroTitleB')} className="hero-word" />
              </span>
            </h1>
            <p className="hero-fade mt-7 max-w-md text-base leading-relaxed text-cream/70 sm:text-lg">{t('landing.heroBody')}</p>
            <div className="hero-fade mt-9 flex flex-wrap gap-3">
              <Link to="/designs" className={primaryBtn}>
                {t('landing.exploreDesigns')} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
              </Link>
              <a href={wa ?? '/signup'} target={wa ? '_blank' : undefined} rel="noreferrer" className={ghostBtn}>
                <MessageCircle className="size-4" /> {t('landing.freeConsultation')}
              </a>
            </div>
            <ul className="hero-fade mt-12 flex flex-wrap gap-x-8 gap-y-3 text-xs uppercase tracking-[0.2em] text-cream/55">
              {[t('landing.badges.quality'), t('landing.badges.modern'), t('landing.badges.support')].map((b) => (
                <li key={b} className="flex items-center gap-2.5">
                  <span className="size-1 rotate-45 bg-[#e7c49a]" /> {b}
                </li>
              ))}
            </ul>
          </div>

        </div>

        {motion && (
          <div className="doors absolute inset-0 z-10" aria-hidden>
            <div className="door-shade absolute inset-0 bg-[#120a06]" />
            <div className="absolute inset-0 flex" style={{ perspective: '1600px' }}>
              <Door side="left" />
              <Door side="right" />
            </div>
            <div className="door-glow absolute inset-y-0 left-1/2 w-1.5 -translate-x-1/2 bg-[#ffe2b0] opacity-40" style={{ boxShadow: '0 0 40px 12px rgba(255,214,150,0.35)' }} />
            <div className="door-title pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <div className="rounded-[2rem] bg-[#120a06]/55 px-8 py-8 shadow-2xl sm:px-14">
                <img src="/brand/logo-mark.png" alt="" className="mx-auto w-40 sm:w-52" />
                <p className="mt-5 font-luxe text-[clamp(2.2rem,5.5vw,4.5rem)] font-semibold leading-none text-[#f1d3a3]">Triple Dot WoodCraft</p>
                <p className="mt-3 text-[11px] uppercase tracking-[0.4em] text-cream/75">{t('app.tagline')}</p>
              </div>
              <p className="mt-10 flex flex-col items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-cream/75">
                {t('landing.doorsHint')}
                <span className="flex h-9 w-5 justify-center rounded-full border border-cream/50 pt-1.5">
                  <span className="size-1 animate-bounce rounded-full bg-cream" />
                </span>
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 2 · KINETIC TYPE */}
      <div className="kinetic relative overflow-hidden bg-[#120a06] py-12 font-luxe font-semibold uppercase leading-[0.9] sm:py-20" aria-hidden>
        <div className="kin-a kin-row text-outline-gold flex w-max whitespace-nowrap text-[clamp(3.5rem,10vw,9.5rem)]">{kinetic(KINETIC_A)}</div>
        <div className="kin-b kin-row mt-3 flex w-max whitespace-nowrap text-[clamp(3.5rem,10vw,9.5rem)] italic text-cream/85">{kinetic(KINETIC_B)}</div>
      </div>

      {/* 3 · ABOUT – statement + why us */}
      <section id="about" className="relative overflow-hidden rounded-t-[2.5rem] bg-cream py-24 sm:py-32">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <Label n="01">{t('landing.statementEyebrow')}</Label>
          <p className="statement mt-8 font-luxe text-[clamp(2rem,4.4vw,3.9rem)] font-medium leading-[1.12] text-wood">
            {t('landing.aboutBody')
              .split(' ')
              .map((w, i) => (
                <span key={i} className="stmt-word">
                  {w}{' '}
                </span>
              ))}
          </p>
        </div>

        <div className="about-grid mx-auto mt-20 grid w-full max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="relative mx-auto w-full max-w-md pb-24 pr-16">
            <Pic name="wardrobe-glass" sizes="(max-width: 1024px) 80vw, 420px" className="about-img-a aspect-[4/5] w-full rounded-3xl object-cover shadow-[var(--shadow-lift)]" />
            <Pic name="carved-door" sizes="(max-width: 1024px) 45vw, 240px" className="about-img-b absolute bottom-0 right-0 aspect-[3/4] w-[48%] rounded-3xl border-[6px] border-cream object-cover shadow-[var(--shadow-lift)]" />
          </div>
          <div>
            <Label n="02">{t('landing.aboutEyebrow')}</Label>
            <h2 className="mt-5 font-luxe text-[clamp(2.4rem,4.5vw,4rem)] font-semibold leading-[1] text-wood" data-reveal>
              {t('landing.whyTitle')}
            </h2>
            <div className="mt-10 grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {WHY.map((w, i) => (
                <div key={w.key} className="border-t border-wood/10 pt-5" data-reveal data-delay={i * 0.06}>
                  <w.icon className="size-5 text-caramel" />
                  <p className="mt-3 font-semibold text-wood">{t(`landing.why.${w.key}`)}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{t(`landing.why.${w.key}Sub`)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 · SERVICES – sideways scroll on desktop */}
      <section id="services" className={cx('relative overflow-hidden bg-[#1a100a]', hscroll ? 'h-[100svh]' : 'py-24')}>
        <div className="wood absolute inset-0 opacity-20" />
        <div className={cx('h-track relative flex', hscroll ? 'h-full w-max items-center gap-8 pl-[7vw] pr-[7vw]' : 'mx-auto max-w-3xl flex-col gap-8 px-5')}>
          <div className={cx('shrink-0', hscroll ? 'w-[34vw] max-w-[520px] pr-8' : '')}>
            <Label n="03" light>
              {t('landing.servicesEyebrow')}
            </Label>
            <h2 className="mt-6 font-luxe text-[clamp(2.6rem,4.8vw,4.6rem)] font-semibold leading-[0.98] text-cream">{t('landing.servicesTitle')}</h2>
            {hscroll && (
              <p className="mt-10 flex items-center gap-3 text-[11px] uppercase tracking-[0.3em] text-cream/50">
                {t('landing.swipeHint')} <ArrowRight className="size-4" />
              </p>
            )}
          </div>
          {SERVICES.map((s, i) => (
            <Link
              to="/designs"
              key={s.key}
              className={cx(
                'h-card group relative flex shrink-0 flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-[#24170f] p-3 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] transition-colors hover:border-[#e7c49a]/40',
                hscroll ? 'w-[min(30vw,440px)]' : 'w-full',
              )}
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-[1.25rem]">
                <Pic name={s.img} sizes="(max-width: 1024px) 100vw, 440px" className="size-full object-cover transition duration-700 group-hover:scale-105" />
              </div>
              <div className="flex flex-1 flex-col px-3 pb-3 pt-6">
                <div className="flex min-h-[4.2rem] items-start justify-between gap-4">
                  <p className="font-luxe text-[2rem] font-semibold leading-[1.05] text-cream">{t(`landing.services.${s.key}`)}</p>
                  <span className="text-outline-gold font-luxe text-5xl font-semibold leading-none">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <p className="mt-2 text-sm text-cream/60">{t(`landing.services.${s.key}Sub`)}</p>
                <span className="mt-8 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#e7c49a]">
                  {t('landing.exploreDesigns')}
                  <span className="flex size-9 items-center justify-center rounded-full border border-[#e7c49a]/40 transition group-hover:bg-[#e7c49a] group-hover:text-[#2b1a0f]">
                    <s.icon className="size-4" />
                  </span>
                </span>
              </div>
            </Link>
          ))}
        </div>
        {hscroll && (
          <div className="absolute inset-x-[7vw] bottom-10 h-px bg-white/10">
            <div className="h-progress h-full origin-left scale-x-0 bg-[#e7c49a]" />
          </div>
        )}
      </section>

      {/* 5 · PROJECTS – filterable bento grid of our work, then a photo that fills the screen */}
      <section id="projects" className="relative bg-[#1a100a]">
        <ProjectsShowcase />
        {/* A framed photo that opens up to fill the whole screen */}
        <div className="reel relative h-[100svh] overflow-hidden bg-[#120a06]">
          <div className="reel-frame absolute inset-0 overflow-hidden">
            <Pic name="tv-unit-marble" sizes="100vw" className="reel-media size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#120a06]/85 via-[#120a06]/10 to-transparent" />
          </div>
          <div className="reel-caption absolute inset-x-0 bottom-0 mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-5 pb-14 sm:px-8">
            <p className="font-luxe text-[clamp(2.2rem,5vw,4.5rem)] font-semibold leading-none text-cream">{t('landing.services.living')}</p>
            <Link to="/designs" className={ghostBtn}>
              {t('landing.exploreDesigns')} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

      </section>

      {/* 6 · PROCESS */}
      <section id="process" className="relative overflow-hidden bg-[#120a06] py-24 sm:py-32">
        <div className="relative mx-auto w-full max-w-6xl px-5 sm:px-8">
          <Label n="05" light>
            {t('landing.processEyebrow')}
          </Label>
          <h2 className="mt-6 max-w-2xl font-luxe text-[clamp(2.4rem,4.6vw,4.2rem)] font-semibold leading-[1] text-cream" data-reveal>
            {t('landing.processTitle')}
          </h2>
          <div className="relative mt-20">
            <svg className="absolute inset-x-[12.5%] top-3 hidden h-16 w-3/4 sm:block" viewBox="0 0 600 80" preserveAspectRatio="none" fill="none" aria-hidden>
              <path d="M0 40 C 75 -10, 125 90, 200 40 S 325 -10, 400 40 S 525 90, 600 40" stroke="rgb(231 196 154 / 0.12)" strokeWidth="1.5" />
              <path className="process-path" d="M0 40 C 75 -10, 125 90, 200 40 S 325 -10, 400 40 S 525 90, 600 40" stroke="#e7c49a" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <ol className="relative grid grid-cols-2 gap-y-14 sm:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.key} className="process-step flex flex-col items-center text-center">
                  <span className="flex size-20 items-center justify-center rounded-full border border-[#e7c49a]/40 bg-[#1e130c] text-[#e7c49a] ring-8 ring-[#120a06]">
                    <s.icon className="size-7" />
                  </span>
                  <span className="mt-5 font-luxe text-sm italic text-[#d9b382]">{String(i + 1).padStart(2, '0')}</span>
                  <p className="mt-1 font-luxe text-3xl font-semibold text-cream">{t(`landing.steps.${s.key}`)}</p>
                  <p className="mt-1 text-sm text-cream/55">{t(`landing.steps.${s.key}Sub`)}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 7 · APP */}
      <section id="app" className="relative overflow-hidden rounded-t-[2.5rem] bg-cream py-24 sm:py-28">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <Label n="06">{t('landing.appEyebrow')}</Label>
            <h2 className="mt-5 font-luxe text-[clamp(2.4rem,4.5vw,4rem)] font-semibold leading-[1] text-wood" data-reveal>
              {t('install.title')}
            </h2>
            <p className="mt-5 max-w-md leading-relaxed text-muted" data-reveal>
              {t('install.body')}
            </p>
            <ul className="mt-8 grid max-w-md grid-cols-2 gap-3" data-reveal>
              {[t('nav.measurements'), t('nav.quotations'), t('projects.photos'), t('nav.invoices')].map((x) => (
                <li key={x} className="flex items-center gap-2.5 text-sm text-ink/85">
                  <span className="flex size-5 items-center justify-center rounded-full bg-forest-soft text-[11px] text-forest">✓</span> {x}
                </li>
              ))}
            </ul>
            <div className="mt-10 flex flex-wrap items-center gap-4" data-reveal>
              <Link to="/install" className="inline-flex items-center gap-2 rounded-full bg-walnut px-7 py-3.5 text-sm font-semibold text-cream shadow-[var(--shadow-lift)] transition-colors hover:bg-wood">
                <Download className="size-4" /> {t('install.cta')}
              </Link>
              <p className="text-sm text-muted">{t('install.iosSoon')}</p>
            </div>
          </div>
          <div className="order-1 flex justify-center lg:order-2">
            <div className="app-phone relative">
              <div className="absolute -inset-8 rounded-full bg-caramel/20 blur-2xl" aria-hidden />
              <div className="relative h-[520px] w-[260px] rounded-[2.8rem] border-[9px] border-[#2b1a0f] bg-cream shadow-2xl">
                <div className="absolute left-1/2 top-2 z-10 h-5 w-20 -translate-x-1/2 rounded-full bg-[#2b1a0f]" />
                <div className="h-full overflow-hidden rounded-[2.2rem]">
                  <div className="relative h-40">
                    <img src="/work/living-partition-sm.webp" alt="" className="absolute right-0 top-0 h-full w-3/5 rounded-bl-[5rem] object-cover" />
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
      <section id="contact" className="relative flex min-h-[90svh] items-center overflow-hidden bg-[#120a06] py-24">
        <Pic name="kitchen-l-shape" sizes="100vw" className="contact-img absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-[#120a06]/80" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(231,196,154,0.16),transparent_60%)]" />
        <div className="relative mx-auto w-full max-w-5xl px-5 text-center sm:px-8">
          <div className="flex justify-center">
            <Label n="07" light>
              {t('landing.contactEyebrow')}
            </Label>
          </div>
          <h2 className="mt-7 font-luxe text-[clamp(2.8rem,7vw,6.5rem)] font-semibold leading-[0.95] text-cream">
            <Words text={t('landing.ctaTitle')} className="cta-word" />
          </h2>
          <p className="mx-auto mt-6 max-w-md text-cream/65">{t('landing.ctaBody')}</p>
          <div className="mt-11 flex flex-wrap justify-center gap-3">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-whatsapp px-7 py-3.5 text-sm font-semibold text-white shadow-xl hover:brightness-110">
                <MessageCircle className="size-4" /> WhatsApp
              </a>
            )}
            {tel && (
              <a href={tel} className={primaryBtn}>
                <Phone className="size-4" /> {t('landing.callUs')}
              </a>
            )}
            <Link to="/signup" className={ghostBtn}>
              {t('auth.signUp')} <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
        <button
          onClick={() => scrollToSection('home')}
          className="absolute bottom-6 left-1/2 flex size-11 -translate-x-1/2 items-center justify-center rounded-full border border-cream/20 text-cream/70 transition hover:border-cream hover:text-white"
          aria-label={t('landing.nav.home')}
        >
          <ArrowUp className="size-4" />
        </button>
      </section>
    </div>
  );
}
