import { Alert } from "@/components/ui/Alert";
import { ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Card";
import Icon, { type IconName } from "@/components/ui/Icon";
import type { IconTone } from "@/components/ui/IconTile";
import { Page, SectionHeading } from "@/components/ui/Layout";
import { FeatureCard } from "@/components/ui/LinkCard";
import { SOURCE_CODE_URL } from "@/components/layout/Footer";
import { getI18n } from "@/lib/i18n/server";
import type { Messages } from "@/lib/i18n/messages/fr";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.nav.about, description: t.about.intro };
}

// Engagements du site (textes : t.about.values)
const VALUES: { key: keyof Messages["about"]["values"]; icon: IconName; tone: IconTone }[] = [
  { key: "free", icon: "check", tone: "green" },
  { key: "privacy", icon: "lock", tone: "brand" },
  { key: "openSource", icon: "code", tone: "orange" },
  { key: "simple", icon: "calendar", tone: "neutral" },
];

export default async function AboutPage() {
  const { t } = await getI18n();
  const a = t.about;

  return (
    <Page width="md" title={t.nav.about} intro={a.intro}>
      <Panel id="about-why" title={a.whyTitle} padding="lg">
        <div className="space-y-3 leading-7 text-ink-muted">
          <p>{a.whyText}</p>
          <p>{a.whyResources}</p>
        </div>
      </Panel>

      <section aria-labelledby="about-values" className="space-y-5">
        <SectionHeading id="about-values" title={a.valuesTitle} />
        <div className="grid gap-4 sm:grid-cols-2">
          {VALUES.map((value) => (
            <FeatureCard key={value.key} icon={value.icon} tone={value.tone} title={a.values[value.key].title}>
              {a.values[value.key].text}
            </FeatureCard>
          ))}
        </div>
      </section>

      <Alert tone="warning" title={a.notMedicalTitle}>
        <p>{a.notMedicalText}</p>
      </Alert>

      <Panel id="about-project" title={a.projectTitle} tone="brand" padding="lg">
        <p className="leading-7 text-ink-muted">{a.projectText}</p>
        <div className="flex flex-wrap gap-3">
          <a
            href={SOURCE_CODE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClasses({ variant: "secondary" })}
          >
            <Icon name="code" />
            {a.sourceCode}
            <span className="sr-only">{t.information.newTab}</span>
          </a>
          <ButtonLink href="/contact" iconAfter="arrowRight">
            {a.contactUs}
          </ButtonLink>
        </div>
      </Panel>
    </Page>
  );
}
