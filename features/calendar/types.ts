export type Seizure = {
  id?: string;
  date: string; // AAAA-MM-JJ
  time: string;
  type: string;
  duration: string;
  trigger: string;
};

// Résultat des actions d'écriture : un refus attendu (limite atteinte) est renvoyé,
// pas levé, car Next.js masque le message des erreurs levées en production.
export type SeizureActionResult =
  | { ok: true; seizure: Seizure }
  | { ok: false; error: string };
