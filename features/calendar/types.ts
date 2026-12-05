export type Seizure = {
  id?: string;
  date: string; // AAAA-MM-JJ
  time: string;
  type: string;
  duration: string; // texte saisi, affiché tel quel
  // Durée en secondes lue dans `duration` (null si illisible). Absente des données de démonstration.
  durationSeconds?: number | null;
  trigger: string;
};

