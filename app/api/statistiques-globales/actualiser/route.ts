import { NextResponse } from "next/server";
import { isAuthorizedRefresh, refreshCommunityStats } from "@/features/community-stats/refresh";
import { loadCommunityStatsInput, saveSnapshot } from "@/features/community-stats/repository";

// Recalcul des statistiques globales anonymisées (issue #106).
// Appelé une fois par jour par la tâche planifiée (vercel.json) avec le secret CRON_SECRET ;
// peut être relancé à la main avec le même secret (voir features/community-stats/README.md).
// Le calcul tourne en dehors des requêtes des utilisateurs : il ne ralentit pas l'application.

async function handle(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: "Actualisation non configurée." }, { status: 503 });
  }
  if (!isAuthorizedRefresh(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ ok: false, error: "Non autorisé." }, { status: 401 });
  }

  try {
    const result = await refreshCommunityStats({ load: loadCommunityStatsInput, save: saveSnapshot });
    // Seuls des compteurs sans donnée individuelle sont renvoyés et journalisés
    console.info(`[statistiques-globales] instantané ${result.day} : ${result.contributors} participant(s)`);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    // Ni message ni entrée : seulement le type de l'erreur (pas de donnée de santé dans le journal)
    console.error(`[statistiques-globales] échec du calcul : ${error instanceof Error ? error.name : typeof error}`);
    return NextResponse.json({ ok: false, error: "Le calcul a échoué. Réessaie plus tard." }, { status: 500 });
  }
}

// Vercel Cron appelle la route en GET ; POST pour un relancement manuel
export const GET = handle;
export const POST = handle;
