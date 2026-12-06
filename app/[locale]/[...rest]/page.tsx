import { notFound } from "next/navigation";

// Toute adresse sans page : le proxy l'envoie sous app/[locale], où cette route la reçoit
// pour afficher not-found.tsx dans le layout et la langue du visiteur.

// Cette route ne rend jamais de contenu (toujours 404) : rien à valider pour la
// navigation instantanée, ce qui évite une erreur de validation en développement.
export const instant = false;

export default function CatchAllPage() {
  notFound();
}
