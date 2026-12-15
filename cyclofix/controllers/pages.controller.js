const config = require('../config');
const utilisateurs = require('../services/utilisateurs.service');
const recuperation = require('../services/recuperation.service');
const { ouvrirSession, fermerSession, retourSur } = require('../utils/session');
const {texte, normaliserEmail, erreurEmail, erreursMotDePasse, erreursInscription,} = require('../utils/validation');

const MESSAGE_CONNEXION = 'Email ou mot de passe incorrect.';
const MESSAGE_CODE_DEMANDE =`Si un compte existe avec cet email, un code a été créé. Appelez-nous au ${config.TELEPHONE}.`;

// ---------- Accueil ----------
function accueil(req, res) {
  res.render('accueil', { titre: 'Accueil' });
}

// ---------- Inscription ----------
function formInscription(req, res) {
  res.render('inscription', { titre: 'Créer un compte', saisie: {}, erreurs: [] });
}

async function inscrire(req, res) {
  const corps = req.body || {};

  const saisie = {
    prenom: texte(corps.prenom).trim(),
    nom: texte(corps.nom).trim(),
    email: texte(corps.email).trim(),
  };
  const vue = (statut, erreurs) =>
    res.status(statut).render('inscription', { titre: 'Créer un compte', saisie, erreurs });

  const erreurs = erreursInscription(corps);
  if (erreurs.length > 0) return vue(400, erreurs);

  try {
    const compte = await utilisateurs.creer({
      email: normaliserEmail(corps.email),
      prenom: saisie.prenom,
      nom: saisie.nom,
      motDePasse: texte(corps.motDePasse),
    });
    await ouvrirSession(req, compte.id);
    res.redirect('/compte');
  } catch (err) {
    if (err.code === 'EMAIL_DEJA_UTILISE') return vue(409, [err.message]);
    throw err;
  }
}

// ---------- Connexion, déconnexion ----------
function formConnexion(req, res) {
  let message = null;
  if (req.query.deconnecte) message = 'Vous êtes déconnecté.';             
  if (req.query['mdp-change']) message = 'Mot de passe changé, connectez-vous.';
  res.render('connexion', { titre: 'Se connecter', email: '', message, erreur: null });
}

async function connecter(req, res) {
  const corps = req.body || {};
  const compte = await utilisateurs.verifierIdentifiants(
    normaliserEmail(corps.email),
    texte(corps.motDePasse)
  );
  if (!compte) {
    return res.status(401).render('connexion', {
      titre: 'Se connecter',
      email: texte(corps.email).trim(),
      message: null,
      erreur: MESSAGE_CONNEXION,
    });
  }
  const retour = retourSur(req.session.retour) || '/compte';
  await ouvrirSession(req, compte.id);
  res.redirect(retour);
}

async function deconnecter(req, res) {
  await fermerSession(req, res);
  res.redirect('/connexion?deconnecte=1');
}

// ---------- Mon compte ----------
function compte(req, res) {
  res.render('compte', {
    titre: 'Mon compte',
    creeLe: req.utilisateur.cree_le.toLocaleDateString('fr-FR', {
      timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric',
    }),
  });
}

// ---------- Changer son mot de passe ----------
function formMotDePasse(req, res) {
  res.render('mot-de-passe', { titre: 'Changer mon mot de passe', erreurs: [] });
}

async function changerMotDePasse(req, res) {
  const corps = req.body || {};
  const ancien = texte(corps.ancien);
  const nouveau = texte(corps.nouveau);
  const vue = (erreurs) =>
    res.status(400).render('mot-de-passe', { titre: 'Changer mon mot de passe', erreurs });

  const erreurs = erreursMotDePasse(nouveau, texte(corps.confirmation));
  if (!ancien) erreurs.unshift('Le mot de passe actuel est obligatoire.');
  if (erreurs.length > 0) return vue(erreurs);

  try {
    await utilisateurs.changerMotDePasse(req.utilisateur.id, ancien, nouveau, req.sessionID);
  } catch (err) {
    if (err.code === 'MOT_DE_PASSE_ACTUEL_INCORRECT') return vue([err.message]);
    throw err;
  }
  await ouvrirSession(req, req.utilisateur.id); 
  res.redirect('/compte');
}

// ---------- Mot de passe oublié ----------
function formOubli(req, res) {
  res.render('mot-de-passe-oublie', { titre: 'Mot de passe oublié', email: '', erreurs: [] });
}

async function demanderCode(req, res) {
  const corps = req.body || {};
  const email = normaliserEmail(corps.email);
  const erreur = erreurEmail(email);
  if (erreur) {
    return res.status(400).render('mot-de-passe-oublie', {
      titre: 'Mot de passe oublié', email: texte(corps.email).trim(), erreurs: [erreur],
    });
  }
  await recuperation.creerCode(email);
  res.redirect('/reinitialisation?demande=1');
}

function formReinitialisation(req, res) {
  res.render('reinitialisation', {
    titre: 'Nouveau mot de passe',
    message: req.query.demande ? MESSAGE_CODE_DEMANDE : null,
    code: '',
    erreurs: [],
  });
}

async function reinitialiser(req, res) {
  const corps = req.body || {};
  const code = texte(corps.code).trim();
  const vue = (erreurs) => res.status(400).render('reinitialisation', {
    titre: 'Nouveau mot de passe', message: null, code, erreurs,
  });

  const erreurs = erreursMotDePasse(texte(corps.nouveau), texte(corps.confirmation));
  if (erreurs.length > 0) return vue(erreurs);

  try {
    await recuperation.reinitialiserMotDePasse(code, texte(corps.nouveau));
  } catch (err) {
    if (err.code === 'CODE_INVALIDE') return vue([err.message]);
    throw err;
  }
  res.redirect('/connexion?mdp-change=1');
}

module.exports = {
  accueil,
  formInscription, inscrire,
  formConnexion, connecter, deconnecter,
  compte,
  formMotDePasse, changerMotDePasse,
  formOubli, demanderCode, formReinitialisation, reinitialiser,
};