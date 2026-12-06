import Icon, { type IconName } from "@/components/ui/Icon";
import { cn } from "@/components/ui/cn";

// Icône posée sur un carré de couleur douce (cartes de fonctionnalités, logo).
export type IconTone = "brand" | "orange" | "green" | "red" | "neutral";

const TONES: Record<IconTone, string> = {
  brand: "bg-brand-soft text-brand-text",
  orange: "bg-tone-orange-soft text-tone-orange-ink",
  green: "bg-tone-green-soft text-tone-green-ink",
  red: "bg-tone-red-soft text-tone-red-ink",
  neutral: "bg-surface-muted text-ink-muted",
};

const SIZES = {
  sm: "h-9 w-9 rounded-lg text-base",
  md: "h-11 w-11 rounded-xl text-xl",
} as const;

type IconTileProps = {
  name: IconName;
  tone?: IconTone;
  size?: keyof typeof SIZES;
  className?: string;
};

export default function IconTile({ name, tone = "brand", size = "md", className }: IconTileProps) {
  return (
    <span aria-hidden="true" className={cn("inline-flex shrink-0 items-center justify-center", TONES[tone], SIZES[size], className)}>
      <Icon name={name} />
    </span>
  );
}
