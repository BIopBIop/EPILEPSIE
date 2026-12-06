import Badge from "@/components/ui/Badge";
import Icon from "@/components/ui/Icon";
import { Container, Section } from "@/components/ui/Layout";
import { FeatureCard, LinkCard } from "@/components/ui/LinkCard";
import type { IconName } from "@/components/ui/Icon";
import type { IconTone } from "@/components/ui/IconTile";
import StartCalendarButton from "@/features/auth/StartCalendarButton";
import SeizureCalendar from "@/features/calendar/SeizureCalendar";
import EmergencyGuide from "@/features/emergency/EmergencyGuide";
import { getI18n } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n/messages/fr";

// Outils du compte présentés sur l'accueil (textes : t.home.features)
const FEATURES: { key: keyof Messages["home"]["features"]; icon: IconName; tone: IconTone }[] = [
  { key: "calendar", icon: "calendar", tone: "brand" },
  { key: "treatments", icon: "pill", tone: "orange" },
  { key: "stats", icon: "chart", tone: "green" },
  { key: "emergency", icon: "firstAid", tone: "red" },
];

// Pages publiques mises en avant (textes : t.home.resources)
const RESOURCES: { key: keyof Messages["home"]["resources"]; href: string; icon: IconName }[] = [
  { key: "articles", href: "/articles", icon: "book" },
  { key: "associations", href: "/associations", icon: "users" },
  { key: "directory", href: "/annuaire", icon: "mapPin" },
  { key: "community", href: "/statistiques-globales", icon: "pie" },
];

export default async function HomePage() {
  const { t } = await getI18n();
  const h = t.home;

  return (
    <>
      {/* Présentation et calendrier d'exemple */}
      <section className="border-b border-line bg-canvas-subtle">
        <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
          <div className="space-y-6">
            <Badge tone="outline" icon="shield">
              <span className="max-sm:hidden">{h.badge}</span>
              <span className="sm:hidden">{h.badgeShort}</span>
            </Badge>
            <h1 className="text-4xl font-bold leading-[1.1] text-ink sm:text-5xl lg:text-6xl">
              {h.titleLead}
              <br />
              <span className="text-brand-text">{h.titleHighlight}</span>
            </h1>
            <p className="max-w-xl text-lg leading-8 text-ink-muted">{h.intro}</p>
            <StartCalendarButton />
            <p className="text-sm text-ink-muted max-sm:text-center">{h.signupNote}</p>
          </div>

          <div role="region" aria-label={h.demoLabel}>
            <SeizureCalendar mode="demo" />
          </div>
        </Container>
      </section>

      {/* Outils du compte */}
      <Section
        id="avec-compte"
        title={h.featuresTitle}
        description={h.featuresIntro}
        aside={
          <p className="flex items-center gap-2 text-sm text-ink-muted">
            <Icon name="lock" className="text-brand-text" />
            {h.privateBadge}
          </p>
        }
        className="pt-14 sm:pt-20"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <FeatureCard key={feature.key} icon={feature.icon} tone={feature.tone} title={h.features[feature.key].title}>
              {h.features[feature.key].text}
            </FeatureCard>
          ))}
        </div>
      </Section>

      {/* Ressources publiques */}
      <Section id="sans-compte" title={h.resourcesTitle} description={h.resourcesIntro} className="pt-0 sm:pt-0">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {RESOURCES.map((resource) => (
            <LinkCard
              key={resource.key}
              href={resource.href}
              icon={resource.icon}
              title={h.resources[resource.key].title}
              description={h.resources[resource.key].text}
            />
          ))}
        </div>
      </Section>

      {/* Gestes d'urgence pour un témoin */}
      <Container className="pb-4">
        <EmergencyGuide />
      </Container>
    </>
  );
}
