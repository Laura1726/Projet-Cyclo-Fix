const crypto = require('node:crypto');
const config = require('../config');
const ErreurHttp = require('../utils/erreur-http');

const empreinte = (valeur) => crypto.createHash('sha256').update(valeur).digest();

function exigerCleComptoir(req, res, next) {
  const fournie = req.get('X-Cle-Comptoir') || '';
  if (!crypto.timingSafeEqual(empreinte(fournie), empreinte(config.CLE_COMPTOIR))) {
    throw new ErreurHttp(401, 'CLE_INVALIDE', 'Clé du comptoir absente ou incorrecte.');
  }
  next();
}

module.exports = exigerCleComptoir;
