import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { auth } from "@/features/auth/auth";
import ExportButton from "@/features/account/ExportButton";
import DeleteAccountForm from "@/features/account/DeleteAccountForm";

async function AccountContent() {
  await connection();

  // Le proxy ne vérifie que la présence du cookie : le contrôle réel se fait ici
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/connexion");

  return (
    <div className="space-y-8">
      <section className="space-y-1">
        <h2 className="text-xl font-semibold">Mes informations</h2>
        <p>{session.user.name}</p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">{session.user.email}</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Exporter mes données</h2>
        <p className="text-sm">
          Un fichier JSON avec ton profil, tes crises et ta fiche d&apos;urgence. Il ne contient
          ni mot de passe ni jeton de connexion.
        </p>
        <ExportButton />
      </section>

      <section className="space-y-3 rounded-xl border border-red-600 p-5">
        <h2 className="text-xl font-semibold">Supprimer mon compte</h2>
        <p className="text-sm">Toutes tes données seront effacées définitivement.</p>
        <DeleteAccountForm />
      </section>
    </div>
  );
}

export default function ComptePage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-10">
      <h1 className="text-3xl font-bold">Mon compte</h1>
      <Suspense fallback={<p>Chargement…</p>}>
        <AccountContent />
      </Suspense>
    </div>
  );
}