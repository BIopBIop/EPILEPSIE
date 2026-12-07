import Icon from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";
import { REGIONS, type RegionSlug } from "@/features/information/neurologists/regions";
import { regionHref } from "@/features/information/neurologists/search";
import { getI18n } from "@/lib/i18n/server";

// Alternative textuelle à la carte : les 18 régions en liens, avec leur nombre de neurologues.
// Sert aux lecteurs d'écran et aux petits écrans, où les petites régions sont difficiles à
// toucher sur la carte. La région choisie est marquée par une coche, du gras et aria-current.
type RegionListProps = {
  active: RegionSlug | null;
  counts: Record<RegionSlug, number>;
};

export default async function RegionList({ active, counts }: RegionListProps) {
  const { t, plural, intlLocale } = await getI18n();
  const n = t.information.neurologists;
  const groups = [
    { id: "regions-metropole", title: n.regionsTitle, regions: REGIONS.filter((r) => !r.overseas) },
    { id: "regions-outre-mer", title: n.overseas, regions: REGIONS.filter((r) => r.overseas) },
  ];
  const collator = new Intl.Collator(intlLocale);

  return (
    <nav aria-label={n.regionsLabel} className="space-y-4">
      {groups.map((group) => (
        <div key={group.id} className="space-y-2">
          <h2 id={group.id} className="text-sm font-semibold text-ink">
            {group.title}
          </h2>
          <ul aria-labelledby={group.id} className="grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
            {group.regions
              .toSorted((a, b) => collator.compare(n.regions[a.slug], n.regions[b.slug]))
              .map(({ slug }) => {
                const isActive = slug === active;
                return (
                  <li key={slug}>
                    <a
                      href={regionHref(slug)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-sm transition-colors",
                        isActive
                          ? "border-ink bg-brand-soft font-semibold text-ink"
                          : "border-transparent text-brand-text hover:bg-surface-muted",
                      )}
                    >
                      <span className="flex items-center gap-1.5">
                        {isActive && <Icon name="check" className="shrink-0" />}
                        {n.regions[slug]}
                      </span>
                      <span className="text-xs text-ink-muted">{plural(n.count, counts[slug])}</span>
                    </a>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
