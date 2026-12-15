const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const config = require('../config');
const { pool, transaction } = require('../db');
const ErreurHttp = require('../utils/erreur-http');
const sessions = require('./sessions.service');

function genererCode() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

async function creerCode(email) {
  const { rows } = await pool.query('SELECT id FROM utilisateurs WHERE email = $1', [email]);
  if (!rows[0]) return;
  const utilisateurId = rows[0].id;

  await pool.query('DELETE FROM codes_recuperation WHERE expire_le <= now()');
  for (let essai = 0; essai < 10; essai++) {
    try {
      await pool.query(
        `INSERT INTO codes_recuperation (utilisateur_id, code, expire_le)
         VALUES ($1, $2, now() + make_interval(mins => $3))
         ON CONFLICT (utilisateur_id)
         DO UPDATE SET code = EXCLUDED.code, expire_le = EXCLUDED.expire_le`,
        [utilisateurId, genererCode(), config.DUREE_CODE_MINUTES]
      );
      return;
    } catch (err) {

      if (err.code !== '23505') throw err;
    }
  }
  throw new Error('Impossible de fabriquer un code de récupération.');
}

async function codePourEmail(email) {
  const { rows } = await pool.query(
    `SELECT c.code, c.expire_le
       FROM codes_recuperation c JOIN utilisateurs u ON u.id = c.utilisateur_id
      WHERE u.email = $1 AND c.expire_le > now()`,
    [email]
  );
  return rows[0] || null;
}

async function reinitialiserMotDePasse(code, nouveau) {
  const hash = await bcrypt.hash(nouveau, config.COUT_BCRYPT);
  await transaction(async (client) => {
    const { rows } = await client.query(
      'SELECT utilisateur_id FROM codes_recuperation WHERE code = $1 AND expire_le > now() FOR UPDATE',
      [code]
    );
    if (!rows[0]) {
      throw new ErreurHttp(400, 'CODE_INVALIDE', 'Code invalide, expiré ou déjà utilisé.');
    }
    const id = rows[0].utilisateur_id;
    await client.query('UPDATE utilisateurs SET mot_de_passe_hash = $1 WHERE id = $2', [hash, id]);
    await client.query('DELETE FROM codes_recuperation WHERE utilisateur_id = $1', [id]);
    await sessions.fermerToutesLesSessions(id, client);
  });
}

module.exports = { creerCode, codePourEmail, reinitialiserMotDePasse };
