import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { Container } from "@/components/ui/Layout";
import { getI18n } from "@/lib/i18n/server";

// Code source public du projet
export const SOURCE_CODE_URL = "https://github.com/BIopBIop/EPILEPSIE";

const LINKS = [
  { href: "/about", label: "about" },
  { href: "/contact", label: "contact" },
  { href: "/mentions-legales", label: "legal" },
  { href: "/confidentialite", label: "privacy" },
] as const;

export default async function Footer() {
  const { t } = await getI18n();
  const f = t.footer;

  return (
    <footer className="mt-16 border-t border-line bg-canvas-subtle print:hidden">
      <Container className="flex flex-col gap-6 py-8 text-sm text-ink-muted xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-6">
          <p className="flex items-center gap-2">
            <Icon name="lock" className="text-brand-text" />
            {f.privateData}
          </p>
          <a
            href={SOURCE_CODE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-fit items-center gap-2 rounded-md hover:text-ink"
          >
            <Icon name="code" className="text-brand-text" />
            {f.openSource}
            <span className="sr-only">{t.information.newTab}</span>
          </a>
          <p className="max-lg:order-last">{f.disclaimer}</p>
        </div>

        <nav aria-label={f.linksLabel}>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:flex-wrap">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-brand-text underline underline-offset-4 hover:text-ink">
                  {f[link.label]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>
    </footer>
  );
}
