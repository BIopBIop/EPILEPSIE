import Link from "next/link";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/components/ui/cn";
import type { Messages } from "@/lib/i18n/messages/fr";

// Logo du site : pictogramme, nom et slogan, lien vers l'accueil. Les textes sont passés
// par l'appelant (t.brand) : le composant s'utilise côté serveur comme côté client.
// compact : slogan masqué sous 640 px (barre chargée, par exemple avec le menu du compte).
type LogoProps = { brand: Messages["brand"]; onClick?: () => void; compact?: boolean };

export default function Logo({ brand, onClick, compact = false }: LogoProps) {
  return (
    <Link href="/" onClick={onClick} aria-label={brand.homeLabel} className="flex min-w-0 shrink-0 items-center gap-3 rounded-xl">
      <IconTile name="brain" />
      <span className="min-w-0 leading-tight">
        <span className="block font-display text-lg font-semibold text-brand-text">{brand.name}</span>
        <span className={cn("block whitespace-nowrap text-xs text-ink-muted max-[360px]:hidden", compact && "max-sm:hidden")}>{brand.tagline}</span>
      </span>
    </Link>
  );
}
