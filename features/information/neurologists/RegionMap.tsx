import { cn } from "@/components/ui/cn";
import { INSETS, MAP_HEIGHT, MAP_WIDTH, REGION_PATHS } from "@/features/information/neurologists/region-paths";
import { REGIONS, type RegionSlug } from "@/features/information/neurologists/regions";
import { regionHref } from "@/features/information/neurologists/search";
import { getI18n } from "@/lib/i18n/server";

// Carte de France en SVG intégré : chaque région est un lien (?region=…), donc focusable,
// activable au clavier (Entrée) et à la souris, sans JavaScript ni fond de carte externe.
// La région choisie a un contour épais et aria-current="page" : elle n'est pas signalée par
// la couleur seule, et le titre de la liste répète son nom.
type RegionMapProps = {
  active: RegionSlug | null;
  counts: Record<RegionSlug, number>;
};

export default async function RegionMap({ active, counts }: RegionMapProps) {
  const { t, format, plural } = await getI18n();
  const n = t.information.neurologists;
  // La région active est dessinée en dernier : son contour épais n'est recouvert par aucune voisine
  const ordered = REGIONS.toSorted((a, b) => Number(a.slug === active) - Number(b.slug === active));

  return (
    <nav aria-label={n.mapLabel}>
      <svg
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="h-auto w-full"
        aria-describedby="carte-regions-aide"
      >
        {INSETS.map((inset) => (
          <g key={inset.slug} aria-hidden="true">
            <rect
              x={inset.x}
              y={inset.y}
              width={inset.width}
              height={inset.height}
              rx={8}
              className="fill-none stroke-line"
            />
            <text
              x={inset.x + inset.width / 2}
              y={inset.y + inset.height + 18}
              textAnchor="middle"
              className="fill-ink-muted text-[13px]"
            >
              {n.regions[inset.slug]}
            </text>
          </g>
        ))}
        {ordered.map(({ slug }) => {
          const isActive = slug === active;
          const label = format(n.regionLink, { region: n.regions[slug], count: plural(n.count, counts[slug]) });
          return (
            <a
              key={slug}
              href={regionHref(slug)}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className="group outline-none"
            >
              <title>{label}</title>
              <path
                d={REGION_PATHS[slug]}
                vectorEffect="non-scaling-stroke"
                className={cn(
                  "cursor-pointer stroke-line-strong transition-colors",
                  "group-focus-visible:stroke-ink group-focus-visible:stroke-[3px]",
                  isActive
                    ? "fill-brand stroke-ink stroke-[3px]"
                    : "fill-surface-muted stroke-1 group-hover:fill-brand-soft group-focus-visible:fill-brand-soft",
                )}
              />
            </a>
          );
        })}
      </svg>
      <p id="carte-regions-aide" className="mt-2 text-xs text-ink-subtle">
        {n.mapHint}
      </p>
    </nav>
  );
}
