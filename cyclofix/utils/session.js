const config = require('../config');

function ouvrirSession(req, utilisateurId) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.utilisateurId = utilisateurId;
      req.session.save((err2) => (err2 ? reject(err2) : resolve()));
    });
  });
}

function fermerSession(req, res) {
  return new Promise((resolve, reject) => {
    req.session.destroy((err) => {
      if (err) return reject(err);
      res.clearCookie(config.NOM_COOKIE);
      resolve();
    });
  });
}

function retourSur(adresse) {
  if (typeof adresse !== 'string') return null;
  if (!adresse.startsWith('/') || adresse.startsWith('//') || adresse.startsWith('/\\')) return null;
  return adresse;
}

module.exports = { ouvrirSession, fermerSession, retourSur };
