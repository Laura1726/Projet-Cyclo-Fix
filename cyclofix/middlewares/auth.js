const utilisateurs = require('../services/utilisateurs.service');

async function chargerUtilisateur(req, res, next) {
  const id = req.session.utilisateurId;
  req.utilisateur = id ? await utilisateurs.parId(id) : null;
  res.locals.utilisateur = req.utilisateur;
  next();
}

function exigerConnexion(req, res, next) {
  if (req.utilisateur) return next();
  if (req.method === 'GET') req.session.retour = req.originalUrl;
  res.redirect('/connexion');
}

module.exports = { chargerUtilisateur, exigerConnexion };
