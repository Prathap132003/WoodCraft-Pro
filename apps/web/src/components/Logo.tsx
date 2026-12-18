import { Link } from 'react-router';
import { cx } from './ui';

/** House mark from the shared Triple Dot WoodCraft logo. */
export function LogoMark({ className }: { className?: string }) {
  return <img src="/brand/logo-mark.png" alt="" aria-hidden className={cx('object-contain', className)} />;
}

/**
 * The shared Triple Dot WoodCraft logo. `compact` shows only the house mark
 * (narrow headers); otherwise the full logo with wordmark and tagline.
 */
export function Logo({ to = '/', compact, className, size = 'md' }: { to?: string; compact?: boolean; className?: string; size?: 'md' | 'lg' }) {
  return (
    <Link to={to} className={cx('inline-flex items-center', className)} aria-label="Triple Dot WoodCraft – home">
      {compact ? (
        <LogoMark className="h-9 w-auto" />
      ) : (
        <img src="/brand/logo-full.webp" alt="Triple Dot WoodCraft – Crafting Wood. Creating Spaces." className={cx('w-auto object-contain', size === 'lg' ? 'h-20' : 'h-16')} />
      )}
    </Link>
  );
}
