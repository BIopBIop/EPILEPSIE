import { Pool } from "@neondatabase/serverless";
import { getTestDatabaseUrl } from "./env";

// Retrouve le nom réel de la table des utilisateurs (User ou user selon le schéma)
async function userTable(pool: Pool): Promise<string | null> {
  const { rows } = await pool.query(
    `SELECT table_name FROM information_schema.tables
     WHERE table_schema = 'public' AND lower(table_name) = 'user'`,
  );
  return rows.length === 1 ? (rows[0].table_name as string) : null;
}

// Simule le clic sur le lien de confirmation reçu par email
export async function markEmailVerified(email: string) {
  const pool = new Pool({ connectionString: getTestDatabaseUrl() });
  try {
    const table = await userTable(pool);
    if (!table) throw new Error("Table des utilisateurs introuvable");

    const { rows } = await pool.query(
      `UPDATE "${table}" SET "emailVerified" = true WHERE email = $1 RETURNING id`,
      [email],
    );
    if (rows.length !== 1) throw new Error(`Compte de test introuvable : ${email}`);
  } finally {
    await pool.end();
  }
}

// Supprime les comptes créés par les tests (leurs crises partent en cascade)
export async function deleteE2eUsers() {
  const pool = new Pool({ connectionString: getTestDatabaseUrl() });
  try {
    const table = await userTable(pool);
    if (!table) {
    console.warn("Nettoyage E2E ignoré : table des utilisateurs introuvable.");
      return;
    }
    // Comptes par email (@e2e.local) et comptes par identifiant (préfixe e2e_)
    await pool.query(`DELETE FROM "${table}" WHERE email LIKE $1 OR username LIKE $2`, [
      "%@e2e.local",
      "e2e\\_%", // \_ : tiret bas littéral dans LIKE
    ]);
  } finally {
    await pool.end();
  }
}
