import { z } from "zod";

// Schéma partagé par le formulaire de la fiche d'urgence (contrôle immédiat) et par la
// Server Action (contrôle de référence). Aucune dépendance serveur : importable partout.

const PHONE_REGEX = /^[+\d][\d\s.()-]{5,29}$/;

// Texte nettoyé (espaces de début et de fin retirés) et limité en longueur
function text(label: string, max: number) {
  return z
    .string({ error: `${label} : champ manquant ou invalide.` })
    .trim()
    .max(max, `${label} : ${max} caractères au maximum.`);
}

// Téléphone facultatif : vide accepté, sinon format vérifié
function phone(label: string) {
  return text(label, 30).refine(
    (value) => value === "" || PHONE_REGEX.test(value),
    `${label} : numéro invalide.`,
  );
}

// Les champs inconnus (userId injecté, etc.) sont retirés par z.object.
export const emergencyCardSchema = z.object({
  fullName: text("Nom complet", 100).min(1, "Nom complet : champ obligatoire."),
  contactName: text("Personne à contacter", 100),
  contactPhone: phone("Téléphone de la personne à contacter"),
  epilepsyType: text("Type d'épilepsie", 100),
  usualDuration: text("Durée habituelle", 50),
  doList: text("Gestes à faire", 1000),
  dontList: text("Gestes à éviter", 1000),
  medications: text("Médicaments", 1000),
  allergies: text("Allergies", 500),
  neurologistName: text("Nom du neurologue", 100),
  neurologistPhone: phone("Téléphone du neurologue"),
});
