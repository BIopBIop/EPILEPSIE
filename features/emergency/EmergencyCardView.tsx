import type { EmergencyCardData } from "@/features/emergency/types";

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

export default function EmergencyCardView({
  card,
  blank = false,
}: {
  card: EmergencyCardData;
  blank?: boolean;
}) {
  return (
    <article className="emergency-sheet mx-auto w-full max-w-[190mm] space-y-3 rounded-xl border-2 border-red-700 bg-white p-6 text-sm text-black">
      <header className="flex items-start justify-between gap-4 border-b-2 border-red-700 pb-3">
        <div className="flex-1">
          <p className="text-xs font-bold uppercase text-red-700">Fiche d&apos;urgence — Épilepsie</p>
          {card.fullName || !blank ? (
            <h1 className="text-2xl font-bold">{card.fullName}</h1>
          ) : (
            <>
              <h1 className="text-2xl font-bold">Nom :</h1>
              <Blank />
            </>
          )}
        </div>
        <a
          href="tel:112"
          className="rounded-lg bg-red-700 px-4 py-2 text-center font-bold text-white print:border print:border-red-700 print:bg-white print:text-red-700"
        >
          Appeler le 112
        </a>
      </header>

      <div className="grid grid-cols-2 gap-3">
        <Section title="Personne à contacter">
          <Value text={card.contactName} blank={blank} bold />
          <Value text={card.contactPhone} blank={blank} />
        </Section>
        <Section title="Neurologue">
          <Value text={card.neurologistName} blank={blank} bold />
          <Value text={card.neurologistPhone} blank={blank} />
        </Section>
        <Section title="Type d'épilepsie">
          <Value text={card.epilepsyType} blank={blank} />
        </Section>
        <Section title="Durée habituelle d'une crise">
          <Value text={card.usualDuration} blank={blank} />
        </Section>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Section title="À faire">
          <List text={card.doList} marker="✔" blank={blank} />
        </Section>
        <Section title="À éviter">
          <List text={card.dontList} marker="✘" blank={blank} />
        </Section>
      </div>

      <Section title="Appeler le 112 si">
        <p>
          la crise dure plus de 5 minutes, si les crises se répètent sans réveil complet entre
          elles, en cas de blessure ou de difficultés respiratoires, ou s&apos;il s&apos;agit d&apos;une
          première crise.
        </p>
      </Section>

      <div className="grid grid-cols-2 gap-3">
        <Section title="Médicaments importants">
          <List text={card.medications} marker="•" blank={blank} />
        </Section>
        <Section title="Allergies">
          <List text={card.allergies} marker="•" blank={blank} />
        </Section>
      </div>

      <p className="text-xs text-zinc-600">
        {blank
          ? "Fiche à compléter à la main. Elle ne constitue pas un avis médical."
          : "Fiche rédigée par le patient. Elle ne constitue pas un avis médical."}
      </p>
    </article>
  );
}