const bcrypt = require('bcryptjs');
const config = require('../config');
const { pool, transaction } = require('../db');
const ErreurHttp = require('../utils/erreur-http');
const sessions = require('./sessions.service');

const COLONNES = 'id, email, prenom, nom, cree_le';

const HASH_FACTICE = bcrypt.hashSync('aucun-compte', config.COUT_BCRYPT);

async function parId(id) {
  const { rows } = await pool.query(`SELECT ${COLONNES} FROM utilisateurs WHERE id = $1`, [id]);
  return rows[0] || null;
}

async function parEmail(email) {
  const { rows } = await pool.query(`SELECT ${COLONNES} FROM utilisateurs WHERE email = $1`, [email]);
  return rows[0] || null;
}

async function creer({ email, prenom, nom, motDePasse }) {
  const hash = await bcrypt.hash(motDePasse, config.COUT_BCRYPT);
  try {
    const { rows } = await pool.query(
      `INSERT INTO utilisateurs (email, prenom, nom, mot_de_passe_hash)
       VALUES ($1, $2, $3, $4) RETURNING ${COLONNES}`,
      [email, prenom, nom, hash]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') { 
      throw new ErreurHttp(409, 'EMAIL_DEJA_UTILISE', 'Un compte existe déjà avec cet email.');
    }
    throw err;
  }
}

async function verifierIdentifiants(email, motDePasse) {
  const { rows } = await pool.query(
    `SELECT ${COLONNES}, mot_de_passe_hash FROM utilisateurs WHERE email = $1`,
    [email]
  );
  const ligne = rows[0];
  if (!ligne) {
    await bcrypt.compare(motDePasse, HASH_FACTICE); 
    return null;
  }
  if (!(await bcrypt.compare(motDePasse, ligne.mot_de_passe_hash))) return null;
  const { mot_de_passe_hash, ...compte } = ligne;
  return compte;
}

async function changerMotDePasse(id, ancien, nouveau, sidCourant) {
  const { rows } = await pool.query('SELECT mot_de_passe_hash FROM utilisateurs WHERE id = $1', [id]);
  if (!rows[0] || !(await bcrypt.compare(ancien, rows[0].mot_de_passe_hash))) {
    throw new ErreurHttp(400, 'MOT_DE_PASSE_ACTUEL_INCORRECT', 'Le mot de passe actuel est incorrect.');
  }
  const hash = await bcrypt.hash(nouveau, config.COUT_BCRYPT);
  await transaction(async (client) => {
    await client.query('UPDATE utilisateurs SET mot_de_passe_hash = $1 WHERE id = $2', [hash, id]);
    await sessions.fermerAutresSessions(id, sidCourant, client);
  });
}

module.exports = { parId, parEmail, creer, verifierIdentifiants, changerMotDePasse };
