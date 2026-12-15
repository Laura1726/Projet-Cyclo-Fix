# Cyclo’Fix · Espace client · étape 1 : les comptes

Application Node.js (Express 5) pour l'atelier de réparation de vélos Cyclo’Fix, à Belfort.
Cette première étape ne fait que les **comptes clients** : créer un compte, se connecter, se déconnecter,
changer son mot de passe, et retrouver l'accès quand on l'a oublié (par un code lu au téléphone).

Les pages sont rendues par le serveur (**EJS**), sans framework côté navigateur. Les comptes et les connexions
en cours sont dans **PostgreSQL**. La documentation Swagger est sur **`/api-docs`**.

## 1. Ce qu'il faut installer

| Outil | Version | Pour |
|---|---|---|
| Node.js | 22 ou plus (24 conseillé : `nvm use`, le fichier `.nvmrc` l'indique) | lancer l'application |
| PostgreSQL | 14 ou plus | la base de données |

## 2. Installer et lancer, pas à pas

Suivez les étapes **dans l'ordre**. L'étape 4 (`npm run db:init`) est indispensable : sans elle, la base est vide
(pas de tables, pas de comptes) et la connexion échoue.

```bash
# 1. Récupérer le projet et ses dépendances
git clone <adresse-du-depot>
cd cyclofix
npm install

# 2. Créer la base PostgreSQL (une fois). Adaptez le nom d'utilisateur et le mot de passe.
psql -U postgres -c "CREATE USER cyclofix WITH PASSWORD 'changez-moi';"
psql -U postgres -c "CREATE DATABASE cyclofix OWNER cyclofix;"

# 3. La configuration : copiez l'exemple, puis ouvrez .env et remplacez les valeurs
cp .env.example .env

# 4. Créer les tables et les comptes d'exemple
npm run db:init

# 5. Lancer
npm run dev
```

Puis ouvrez :

- le site : <http://localhost:3000>
- la documentation : <http://localhost:3000/api-docs>

Pour vous connecter tout de suite, utilisez un des comptes d'exemple ci-dessous.

### La configuration (`.env`)

`.env` n'est jamais envoyé dans Git. `.env.example` en est un exemple sans vrais secrets.
Le serveur **refuse de démarrer** et dit ce qui manque s'il manque une des valeurs obligatoires.

| Variable | Obligatoire | Rôle |
|---|---|---|
| `PGHOST` | oui | machine où tourne PostgreSQL (`localhost` en local) |
| `PGPORT` | non | port de PostgreSQL (5432 par défaut) |
| `PGUSER` | oui | utilisateur PostgreSQL (celui de l'étape 2) |
| `PGPASSWORD` | oui | mot de passe de cet utilisateur |
| `PGDATABASE` | oui | nom de la base (`cyclofix`) |
| `SESSION_SECRET` | oui | secret qui signe le cookie de session : une longue valeur tirée au hasard (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `CLE_COMPTOIR` | oui | la clé de Karim, pour l'outil qui lit les codes de récupération |
| `PORT` | non | port du site (3000 par défaut) |
| `NODE_ENV` | non | à mettre à `production` **seulement en ligne** : le cookie de session n'est alors envoyé qu'en HTTPS. En local (HTTP), ne la définissez pas, sinon la connexion ne tient pas. |

`npm run db:init` crée les trois tables (`db/schema.sql`) et les comptes d'exemple. On peut le relancer sans danger :
rien n'est effacé. Pour repartir de zéro, supprimez la base et recréez-la (étape 2).

### Comptes d'exemple

| Email | Mot de passe |
|---|---|
| `lucas.frichet@exemple.fr` | `lucasAntiblocus` |
| `paul.non@exemple.fr` | `lemotdepasse123` |

Il n'y a pas d'autres données : on part de zéro.

### En cas de problème

| Symptôme | Cause probable |
|---|---|
| Le serveur dit qu'il manque une valeur dans `.env` | `.env` absent ou incomplet : reprenez `.env.example` |
| La page de connexion s'affiche, mais l'envoi du formulaire donne « Une erreur est survenue » | la base est inaccessible (mauvais `PGUSER`, `PGPASSWORD`, `PGDATABASE`…) ou `npm run db:init` n'a pas été lancé ; le détail est affiché dans le terminal où tourne le serveur |
| « Email ou mot de passe incorrect » avec un compte d'exemple | `npm run db:init` n'a pas été lancé, ou le mot de passe a été changé depuis |
| La connexion semble réussir mais on revient sur la page de connexion | `NODE_ENV=production` est défini alors que vous êtes en HTTP local |

## 3. Ce que fait l'application

| Page | Adresse |
|---|---|
| Accueil | `GET /` |
| Inscription | `GET /inscription` → `POST /utilisateurs` |
| Connexion / déconnexion | `GET /connexion` → `POST /session` · `DELETE /session` |
| Mon compte | `GET /compte` (connecté) |
| Changer mon mot de passe | `GET /compte/mot-de-passe` → `PUT /compte/mot-de-passe` (connecté) |
| Mot de passe oublié | `GET /mot-de-passe-oublie` → `POST /codes-recuperation`, puis `GET /reinitialisation` → `POST /reinitialisations` |
| Outil de Karim | `GET /api/codes-recuperation?email=…` (JSON, protégé par la clé du comptoir) |

Le menu en haut montre « Se connecter » et « Créer un compte » quand on n'est pas connecté,
« Mon compte » et « Se déconnecter » quand on l'est. Les formulaires HTML ne savent envoyer que GET et POST :
`DELETE` et `PUT` passent par un POST avec `?_method=DELETE` ou `?_method=PUT` (method-override).

### Le mot de passe oublié, pas à pas (sans email)

1. Le client donne son email sur `/mot-de-passe-oublie`. Le site répond toujours la même chose, que le compte existe ou non.
2. Le client appelle l'atelier. **Karim** ouvre `/api-docs`, clique sur **Authorize**, colle la clé du comptoir
   (`CLE_COMPTOIR`), ouvre `GET /api/codes-recuperation`, **Try it out**, tape l'email : il lit le code et son heure de fin.
3. Le client tape le code et son nouveau mot de passe (deux fois) sur `/reinitialisation`, puis se reconnecte.

Quand les emails seront prêts, il suffira d'envoyer le code par email à la place de l'outil de Karim : la création du code
(`services/recuperation.service.js`, `creerCode`) ne change pas.

## 4. Comment l'application est rangée

Le patron RCSM du cours : **R**outeur, **C**ontrôleur, **S**ervice, **M**iddleware.

```
serveur.js                  démarre l'application (vérifie la configuration)
app.js                      assemble : moteur EJS, Swagger, sessions, routes (l'ordre compte)
config.js                   lit .env ; durées et réglages (session 2 h, code 15 min…)
routes/                     une ligne par route : pages.routes.js (HTML), api.routes.js (JSON)
controllers/                lisent req, vérifient la forme, appellent un service, répondent
services/                   le métier et la base : utilisateurs, recuperation, sessions (jamais de req ni de res)
middlewares/                auth.js (qui est connecté), cle-comptoir.js, erreurs.js
utils/                      validation des formulaires, ouverture/fermeture de session, ErreurHttp
db/                         connexion PostgreSQL et schema.sql
views/                      pages EJS ; views/partials/ : le menu, le pied, la liste d'erreurs
public/                     style.css
docs/                       documentation OpenAPI : openapi.yaml, pages.yaml, api.yaml, charger.js
scripts/                    initialiser-db.js
```

Pour ajouter une route : une ligne dans `routes/`, une fonction dans `controllers/`, le métier dans `services/`,
puis la route dans `docs/*.yaml`.

### La base (3 tables)

- `utilisateurs` : email (unique, en minuscules), prénom, nom, hash du mot de passe, date de création.
- `sessions` : les connexions en cours (table de `connect-pg-simple`). La colonne `utilisateur_id` est recopiée
  par PostgreSQL depuis la session : fermer toutes les connexions d'un compte = un `DELETE`.
- `codes_recuperation` : un seul code par compte, avec son heure de fin.

### Sécurité, en bref

- Mots de passe : **bcrypt, coût 12**. Personne, nous compris, ne peut les lire.
- Connexion : un seul message (« Email ou mot de passe incorrect. ») et la **même durée** de réponse que l'email
  existe ou non (calcul sur un faux hash quand l'email est inconnu).
- Seule l'inscription dit qu'un email est déjà client. Partout ailleurs, le site reste discret.
- Session : cookie `cyclofix.sid`, `HttpOnly`, `SameSite=Lax`, **2 heures**, `Secure` en production. Le cookie ne contient
  qu'un identifiant signé ; la session ne garde que l'identifiant du compte, relu dans la table à chaque requête.
  Une session neuve est créée à chaque connexion (contre la fixation de session).
- Déconnexion : la session est **supprimée de la base** (effacer le cookie ne suffirait pas).
- Les sessions sont dans PostgreSQL : un redémarrage du serveur ne déconnecte personne.

## 5. Nos choix, là où les documents ne disent rien

- **Code de récupération.** Il est gardé **en clair** dans la base (Karim doit pouvoir le lire), valable 15 minutes, utilisable
  une fois ; en demander un nouveau remplace l'ancien. Un code faux, expiré ou déjà utilisé donne le même refus.
  Comme le client ne tape pas son email avec le code (Q15), deux codes valables en même temps ne sont jamais identiques.
  Aucune limite d'essais n'est prévue : voir « Limites connues ».
- **Outil de Karim.** `GET /api/codes-recuperation?email=…`, clé dans l'en-tête `X-Cle-Comptoir`, comparée en temps constant.
  Il ne renvoie que des codes encore valables ; sinon 404. Il rend le code, l'heure de fin (`expireLe`) et la même heure à l'heure
  de Belfort (`heureDeFin`).
- **Changement de mot de passe (connecté).** Si le mot de passe actuel est faux : refus (400) avec un message clair.
  L'appareil qui change son mot de passe reçoit un nouvel identifiant de session.
- **Demande de code.** Un email vide ou mal formé est refusé (400) : cela ne révèle rien sur les comptes.
- **Email.** Espaces autour retirés, passé en minuscules à l'inscription, à la connexion et partout ailleurs ; la base refuse
  un email qui ne serait pas en minuscules. Contrôle de forme simple (`quelquechose@domaine.extension`).
- **Retour après connexion.** On revient sur la page demandée, seulement si c'est une adresse de ce site.
- **Messages d'information.** Après une déconnexion ou un changement de mot de passe par code, la page de connexion affiche
  le message prévu grâce à un paramètre d'adresse (`?deconnecte=1`, `?mdp-change=1`), sans session.
- **Documentation.** Swagger décrit **toutes** les adresses qui reçoivent ou renvoient des données : les pages HTML, les
  formulaires et l'outil de Karim. Elle est écrite dans `docs/*.yaml`, hors du code.
- **Dates.** Affichées à l'heure de Belfort (Europe/Paris).

## 6. Limites connues (volontairement pas traitées : hors du cahier des charges)

- **Essais de codes.** Un code a 6 chiffres et dure 15 minutes ; rien ne limite le nombre d'essais. Une prochaine étape
  pourrait ajouter une limite (par adresse IP, ou un nombre d'essais maximum).
- Pas de limite d'essais non plus sur la connexion.
- Pas de protection CSRF dédiée : le cookie est `SameSite=Lax`, ce qui bloque les formulaires postés depuis un autre site.
- Pas d'email, pas de connexion Google ou Facebook, pas de comptes pour l'équipe, ni paiement, suivi des réparations ou
  rendez-vous : ce sera la suite.