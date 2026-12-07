import Link from "next/link";
import { Alert } from "@/components/ui/Alert";
import Icon, { type IconName } from "@/components/ui/Icon";
import IconTile, { type IconTone } from "@/components/ui/IconTile";
import { Page, SectionHeading } from "@/components/ui/Layout";
import { LinkCard } from "@/components/ui/LinkCard";
import { SOURCE_CODE_URL } from "@/components/layout/Footer";
import { EUROPEAN_EMERGENCY, SAMU } from "@/features/emergency/EmergencyGuide";
import { getI18n } from "@/lib/i18n/server";
import { rich } from "@/lib/i18n/rich";
import type { Messages } from "@/lib/i18n/messages/fr";

export async function generateMetadata() {
  const { t } = await getI18n();
  return { title: t.nav.contact, description: t.contact.intro };
}

// Moyens de contact, tous sur le dépôt GitHub (textes : t.contact.channels). La faille de
// sécurité passe par le signalement privé, jamais par une issue publique (voir SECURITY.md).
const CHANNELS: { key: keyof Messages["contact"]["channels"]; href: string; icon: IconName; tone: IconTone }[] = [
  { key: "feedback", href: `${SOURCE_CODE_URL}/issues/new/choose`, icon: "pencil", tone: "brand" },
  { key: "security", href: `${SOURCE_CODE_URL}/security/advisories/new`, icon: "shield", tone: "red" },
  { key: "contribute", href: `${SOURCE_CODE_URL}/blob/main/CONTRIBUTING.md`, icon: "code", tone: "green" },
];

// Ressources publiques du site pour être accompagné (textes : t.home.resources)
const SUPPORT: { key: "associations" | "directory"; href: string; icon: IconName }[] = [
  { key: "associations", href: "/associations", icon: "users" },
  { key: "directory", href: "/annuaire", icon: "mapPin" },
];

export default async function ContactPage() {
  const { t } = await getI18n();
  const c = t.contact;

  return (
    <Page width="md" title={t.nav.contact} intro={c.intro}>
      <Alert tone="danger" title={c.emergencyTitle}>
        <p>{rich(c.emergencyText, { samu: <strong>{SAMU}</strong>, eu: <strong>{EUROPEAN_EMERGENCY}</strong> })}</p>
      </Alert>

      <section aria-labelledby="contact-channels" className="space-y-5">
        <SectionHeading id="contact-channels" title={c.channelsTitle} description={c.channelsIntro} />
        <ul className="grid gap-3">
          {CHANNELS.map((channel) => (
            <li key={channel.key}>
              <a
                href={channel.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-5 text-ink transition-colors hover:border-brand-line hover:bg-brand-soft"
              >
                <IconTile name={channel.icon} tone={channel.tone} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{c.channels[channel.key].title}</span>
                  <span className="block text-sm text-ink-muted">{c.channels[channel.key].text}</span>
                  <span className="sr-only">{t.information.newTab}</span>
                </span>
                <Icon name="external" className="text-lg text-brand-text" />
              </a>
            </li>
          ))}
        </ul>
        <Alert tone="warning" title={c.publicWarningTitle}>
          <p>{c.publicWarning}</p>
        </Alert>
        <p className="text-sm text-ink-muted">
          {rich(c.privacyText, {
            link: (
              <Link href="/confidentialite" className="font-medium text-brand-text underline underline-offset-4">
                {c.privacyLink}
              </Link>
            ),
          })}
        </p>
      </section>

      <section aria-labelledby="contact-support" className="space-y-5">
        <SectionHeading id="contact-support" title={c.supportTitle} description={c.supportIntro} />
        <div className="grid gap-3 sm:grid-cols-2">
          {SUPPORT.map((item) => (
            <LinkCard
              key={item.key}
              href={item.href}
              icon={item.icon}
              title={t.home.resources[item.key].title}
              description={t.home.resources[item.key].text}
            />
          ))}
        </div>
      </section>
    </Page>
  );
}
