// Rendez-vous tel qu'échangé entre le serveur et le navigateur (jamais de userId).
export type Appointment = {
  id: string;
  date: string; // AAAA-MM-JJ
  time: string; // HH:MM
  type: string;
  professional: string;
  address: string;
  description: string;
  notes: string;
  questions: string;
  observations: string;
  reminder: string;
};

// Champs d'une crise utiles au récapitulatif de consultation
export type RecapSeizure = { date: string; time: string; type: string; trigger: string };

// Instant de référence (date et heure locales du fuseau de l'application)
export type LocalNow = { date: string; time: string };
