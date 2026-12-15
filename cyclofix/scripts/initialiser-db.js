const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const config = require('../config');
const { pool } = require('../db');

const EXEMPLES = [
  { email: 'lucas.frichet@exemple.fr', prenom: 'lulu', nom: 'frichet', motDePasse: 'lucasAntiblocus' },
  { email: 'paul.non@exemple.fr', prenom: 'Paul', nom: 'non', motDePasse: 'lemotdepasse123' },
];

async function main() {
  config.verifierConfig(config.REGLAGES_BASE); 
  const schema = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  await pool.query(schema);
  console.log('Tables créées (utilisateurs, sessions, codes_recuperation).');

  for (const e of EXEMPLES) {
    const hash = await bcrypt.hash(e.motDePasse, config.COUT_BCRYPT);
    const { rowCount } = await pool.query(
      `INSERT INTO utilisateurs (email, prenom, nom, mot_de_passe_hash)
       VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO NOTHING`,
      [e.email, e.prenom, e.nom, hash]
    );
    console.log(rowCount ? `Compte d'exemple créé : ${e.email}` : `Compte d'exemple déjà présent : ${e.email}`);
  }
}

main()
  .catch((err) => {
    console.error('Échec :', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());