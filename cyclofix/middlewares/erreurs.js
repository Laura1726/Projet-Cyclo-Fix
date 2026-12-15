const ErreurHttp = require('../utils/erreur-http');

function routeInconnue(req, res, next) {
  next(new ErreurHttp(404, 'ROUTE_INCONNUE', 'Cette page n\u2019existe pas.'));
}

function gestionnaireErreurs(err, req, res, next) {
  if (res.headersSent) return next(err);

  const connue = err instanceof ErreurHttp;
  const statut = connue ? err.statut : (err.status || err.statusCode || 500);
  const code = connue ? err.code : 'ERREUR_SERVEUR';
  const messageSur = connue || (statut < 500 && err.expose);
  const message = messageSur ? err.message : 'Une erreur est survenue. Réessayez dans un instant.';

  if (statut >= 500) console.error(err);

  if (req.originalUrl.startsWith('/api')) {
    return res.status(statut).json({ erreur: { code, message } });
  }
  res.status(statut).render('erreur', {
    titre: 'Erreur',
    statut,
    message,
    utilisateur: res.locals.utilisateur || null,
  });
}

module.exports = { routeInconnue, gestionnaireErreurs };
