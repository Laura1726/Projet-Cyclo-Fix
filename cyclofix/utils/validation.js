function texte(valeur) {
  return typeof valeur === 'string' ? valeur : '';
}

function normaliserEmail(valeur) {
  return texte(valeur).trim().toLowerCase();
}

const FORME_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function erreurEmail(email) {
  if (!email) return "L'email est obligatoire.";
  if (!FORME_EMAIL.test(email)) return "L'email n'est pas valide.";
  return null;
}

function erreursMotDePasse(motDePasse, confirmation) {
  if (!motDePasse) return ['Le mot de passe est obligatoire.'];
  const erreurs = [];
  if (motDePasse.length < 10) erreurs.push('Le mot de passe doit contenir au moins 10 caractères.');
  if (!/[0-9]/.test(motDePasse)) erreurs.push('Le mot de passe doit contenir au moins un chiffre.');
  if (motDePasse !== confirmation) erreurs.push('Les deux mots de passe ne sont pas identiques.');
  return erreurs;
}

function erreursInscription(corps) {
  const erreurs = [];
  if (!texte(corps.prenom).trim()) erreurs.push('Le prénom est obligatoire.');
  if (!texte(corps.nom).trim()) erreurs.push('Le nom est obligatoire.');
  const erreur = erreurEmail(normaliserEmail(corps.email));
  if (erreur) erreurs.push(erreur);
  erreurs.push(...erreursMotDePasse(texte(corps.motDePasse), texte(corps.confirmation)));
  return erreurs;
}

module.exports = { texte, normaliserEmail, erreurEmail, erreursMotDePasse, erreursInscription };
