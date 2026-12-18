import { Link } from 'react-router';
import { cx } from './ui';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" fill="#2D211B" />
      <path d="M14 46V20l9 18 9-18 9 18 9-18v26" fill="none" stroke="#B8955A" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 52h36" stroke="#E8DCCB" strokeWidth="2" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

export function Logo({ to = '/', tone = 'dark', compact }: { to?: string; tone?: 'dark' | 'light'; compact?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2.5" aria-label="WoodCraft Pro home">
      <LogoMark className="size-9" />
      {!compact && (
        <span className={cx('font-display text-2xl font-semibold leading-none tracking-tight', tone === 'light' ? 'text-cream' : 'text-wood')}>
          WoodCraft <span className="text-gold">Pro</span>
        </span>
      )}
    </Link>
  );
}
