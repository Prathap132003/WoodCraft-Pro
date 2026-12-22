import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Heart, ImageOff, MessageCircle } from 'lucide-react';
import { queryKeys } from '@woodcraft/shared-services';
import { formatINR, whatsappShareLink } from '@woodcraft/shared-utils';
import { services } from '@/services/supabase';
import { useAuth } from '@/stores/auth';
import { useAppMutation } from '@/hooks/useAppMutation';
import { Badge, Button, ButtonLink, EmptyState, PageHeader, QueryState, cx } from '@/components/ui';

export function DesignsPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { status, profile } = useAuth();
  const [category, setCategory] = useState<string | undefined>();
  const categories = useQuery({ queryKey: queryKeys.designs.categories, queryFn: () => services.designs.categories() });
  const designs = useQuery({ queryKey: queryKeys.designs.list(category), queryFn: () => services.designs.list(category) });
  const favourites = useQuery({ queryKey: queryKeys.designs.favourites, queryFn: () => services.designs.favourites(), enabled: status === 'signed-in' });
  const favSet = new Set((favourites.data ?? []).map((f) => f.design_id));
  const toggle = useAppMutation((v: { id: string; on: boolean }) => services.designs.toggleFavourite(v.id, v.on), {
    invalidate: [queryKeys.designs.favourites],
    success: false,
  });
  const ta = i18n.language === 'ta';

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 animate-in">
      <PageHeader
        title={t('designs.title')}
        subtitle={t('designs.subtitle')}
        actions={profile?.role === 'OWNER' && <ButtonLink to="/owner/gallery">{t('gallery.manage')}</ButtonLink>}
      />
      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setCategory(undefined)}
          className={cx('shrink-0 rounded-full px-4 py-2 text-sm font-medium', !category ? 'bg-walnut text-cream' : 'bg-white text-ink ring-1 ring-line')}
        >
          {t('designs.allCategories')}
        </button>
        {(categories.data ?? []).map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={cx('shrink-0 rounded-full px-4 py-2 text-sm font-medium', category === c.id ? 'bg-walnut text-cream' : 'bg-white text-ink ring-1 ring-line')}
          >
            {ta ? c.name_ta : c.name_en}
          </button>
        ))}
      </div>
      <QueryState query={designs} isEmpty={(d) => d.length === 0} empty={<EmptyState title={t('designs.empty')} />}>
        {(rows) => (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((d) => {
              const img = d.image_paths[0] ? services.designs.publicUrl(d.image_paths[0]) : null;
              const title = ta && d.title_ta ? d.title_ta : d.title;
              return (
                <article key={d.id} className="card overflow-hidden">
                  <div className="relative aspect-[4/3] bg-beige">
                    {img ? (
                      <img src={img} alt={title} loading="lazy" className="size-full object-cover" />
                    ) : (
                      <div className="wood-grain flex size-full flex-col items-center justify-center gap-2 text-cream/70">
                        <ImageOff className="size-8" aria-hidden />
                        <span className="text-xs">{t('designs.demoNotice')}</span>
                      </div>
                    )}
                    {d.is_demo && (
                      <Badge tone="warning" className="absolute left-3 top-3">
                        {t('common.demo')}
                      </Badge>
                    )}
                    {status === 'signed-in' && (
                      <button
                        onClick={() => toggle.mutate({ id: d.id, on: !favSet.has(d.id) })}
                        className="absolute right-3 top-3 rounded-full bg-white/90 p-2 shadow"
                        aria-pressed={favSet.has(d.id)}
                        aria-label={t('designs.favourite')}
                      >
                        <Heart className={cx('size-5', favSet.has(d.id) ? 'fill-danger text-danger' : 'text-muted')} />
                      </button>
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-medium uppercase tracking-wide text-gold">{ta ? d.category?.name_ta : d.category?.name_en}</p>
                    <h3 className="mt-1 text-lg font-semibold text-wood">{title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{ta && d.description_ta ? d.description_ta : d.description}</p>
                    <dl className="mt-3 space-y-1 text-sm">
                      {d.dimensions && (
                        <div className="flex gap-2">
                          <dt className="text-muted">{t('designs.dimensions')}:</dt>
                          <dd>{d.dimensions}</dd>
                        </div>
                      )}
                      {d.material_info && (
                        <div className="flex gap-2">
                          <dt className="text-muted">{t('designs.material')}:</dt>
                          <dd>{d.material_info}</dd>
                        </div>
                      )}
                      {d.price_estimate_min != null && (
                        <div className="flex gap-2">
                          <dt className="text-muted">{t('designs.priceEstimate')}:</dt>
                          <dd className="font-medium">
                            {formatINR(d.price_estimate_min, { compact: true })}
                            {d.price_estimate_max != null && ` – ${formatINR(d.price_estimate_max, { compact: true })}`}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <div className="mt-4 flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() =>
                          navigate(status === 'signed-in' && profile?.role === 'CUSTOMER' ? `/customer/enquiries?design=${d.id}` : '/signup')
                        }
                      >
                        {t('designs.enquire')}
                      </Button>
                      <a
                        href={whatsappShareLink(`${title} – Triple Dot WoodCraft ${window.location.origin}/designs`)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center rounded-xl border border-line px-3 text-sm hover:border-gold"
                        aria-label={t('common.share')}
                      >
                        <MessageCircle className="size-4" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </QueryState>
    </div>
  );
}
