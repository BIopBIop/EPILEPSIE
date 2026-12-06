import type { EmergencyCardData } from "@/features/emergency/types";
import { createI18n, type I18n } from "@/lib/i18n/i18n";

function lines(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean);
}

// Lignes à remplir à la main sur la version imprimée
function Blank({ count = 1 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="space-y-4 pt-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-px w-full bg-zinc-600" />
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="break-inside-avoid rounded-lg border border-zinc-400 p-3">
      <h2 className="mb-1 text-sm font-bold uppercase tracking-wide">{title}</h2>
      {children}
    </section>
  );
}

function Value({
  text,
  blank,
  count = 1,
  bold = false,
}: {
  text: string;
  blank: boolean;
  count?: number;
  bold?: boolean;
}) {
  if (!text && blank) return <Blank count={count} />;
  return <p className={bold ? "font-semibold" : undefined}>{text || "—"}</p>;
}

function List({ text, marker, blank }: { text: string; marker: string; blank: boolean }) {
  const items = lines(text);
  if (items.length === 0) return blank ? <Blank count={3} /> : <p>—</p>;
  return (
    <ul className="space-y-0.5">
      {items.map((item) => (
        <li key={item}>
          <span aria-hidden="true">{marker} </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

// Composant sans état, rendu par le serveur : la page lui passe la langue (getI18n).
// Sans langue fournie (tests), la fiche est en français.
export default function EmergencyCardView({
  card,
  blank = false,
  i18n = createI18n("fr"),
}: {
  card: EmergencyCardData;
  blank?: boolean;
  i18n?: I18n;
}) {
  const v = i18n.t.emergency.view;
  return (
    <article className="emergency-sheet mx-auto w-full max-w-[190mm] space-y-3 rounded-xl border-2 border-red-700 bg-white p-6 text-sm text-black">
      <header className="flex items-start justify-between gap-4 border-b-2 border-red-700 pb-3">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase text-red-700">{v.eyebrow}</p>
          {card.fullName || !blank ? (
            <h1 className="text-2xl font-bold">{card.fullName}</h1>
          ) : (
            <>
              <h1 className="text-2xl font-bold">{v.nameBlank}</h1>
              <Blank />
            </>
          )}
        </div>
        <a
          href="tel:112"
          className="rounded-lg bg-red-700 px-4 py-2 text-center font-bold text-white print:border print:border-red-700 print:bg-white print:text-red-700"
        >
          {v.call112}
        </a>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Section title={v.contact}>
          <Value text={card.contactName} blank={blank} bold />
          <Value text={card.contactPhone} blank={blank} />
        </Section>
        <Section title={v.neurologist}>
          <Value text={card.neurologistName} blank={blank} bold />
          <Value text={card.neurologistPhone} blank={blank} />
        </Section>
        <Section title={v.epilepsyType}>
          <Value text={card.epilepsyType} blank={blank} />
        </Section>
        <Section title={v.usualDuration}>
          <Value text={card.usualDuration} blank={blank} />
        </Section>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Section title={v.doList}>
          <List text={card.doList} marker="✔" blank={blank} />
        </Section>
        <Section title={v.dontList}>
          <List text={card.dontList} marker="✘" blank={blank} />
        </Section>
      </div>

      <Section title={v.call112If}>
        <p>{v.call112When}</p>
      </Section>

      <div className="grid grid-cols-2 gap-3">
        <Section title={v.medications}>
          <List text={card.medications} marker="•" blank={blank} />
        </Section>
        <Section title={v.allergies}>
          <List text={card.allergies} marker="•" blank={blank} />
        </Section>
      </div>

      <p className="text-xs text-zinc-600">
        {blank ? v.blankFooter : v.filledFooter}
      </p>
    </article>
  );
}