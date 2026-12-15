const { pool } = require('../db');

async function fermerAutresSessions(utilisateurId, sidAGarder, executeur = pool) {
  await executeur.query(
    'DELETE FROM sessions WHERE utilisateur_id = $1 AND sid <> $2',
    [utilisateurId, sidAGarder]
  );
}

async function fermerToutesLesSessions(utilisateurId, executeur = pool) {
  await executeur.query('DELETE FROM sessions WHERE utilisateur_id = $1', [utilisateurId]);
}

module.exports = { fermerAutresSessions, fermerToutesLesSessions };
