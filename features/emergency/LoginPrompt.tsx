import Link from "next/link";

// Invitation affichée aux visiteurs non connectés. Masquée à l'impression.
export default function LoginPrompt() {
  return (
    <aside
      aria-label="Enregistrer ma fiche"
      className="w-full max-w-[190mm] space-y-3 rounded-xl border border-zinc-400 p-4 text-sm print:hidden"
    >
      <p>
        Connecte-toi pour remplir ta fiche directement sur le site : tes informations seront
        enregistrées et tu pourras la retrouver et l&apos;imprimer à tout moment.
      </p>
      <p className="text-zinc-700 dark:text-zinc-300">
        Sans compte, tu peux imprimer cette fiche et la remplir à la main.
      </p>
      <div className="flex gap-3">
        <Link href="/connexion" className="rounded border px-4 py-2 font-medium">
          Se connecter
        </Link>
        <Link
          href="/inscription"
          className="rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          S&apos;inscrire
        </Link>
      </div>
    </aside>
  );
}