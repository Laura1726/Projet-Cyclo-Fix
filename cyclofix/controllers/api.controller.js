const recuperation = require('../services/recuperation.service');
const ErreurHttp = require('../utils/erreur-http');
const { normaliserEmail } = require('../utils/validation');

async function codePourEmail(req, res) {
  const email = normaliserEmail(req.query.email);
  if (!email) {
    throw new ErreurHttp(400, 'PARAMETRE_INVALIDE', "Le paramètre email est obligatoire.");
  }
  const trouve = await recuperation.codePourEmail(email);
  if (!trouve) {
    throw new ErreurHttp(404, 'CODE_INTROUVABLE', 'Aucun code valable pour cet email.');
  }
  res.json({
    email,
    code: trouve.code,
    expireLe: trouve.expire_le,
    heureDeFin: trouve.expire_le.toLocaleString('fr-FR', {
      timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short',
    }),
  });
}

module.exports = { codePourEmail };
