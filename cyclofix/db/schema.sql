CREATE TABLE IF NOT EXISTS utilisateurs (
  id                INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email             TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  prenom            TEXT NOT NULL,
  nom               TEXT NOT NULL,
  mot_de_passe_hash TEXT NOT NULL,
  cree_le           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  sid            VARCHAR PRIMARY KEY,
  sess           JSON NOT NULL,
  expire         TIMESTAMPTZ NOT NULL,
  utilisateur_id INT GENERATED ALWAYS AS ((sess->>'utilisateurId')::int) STORED
                 REFERENCES utilisateurs (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS sessions_expire_idx ON sessions (expire);
CREATE INDEX IF NOT EXISTS sessions_utilisateur_idx ON sessions (utilisateur_id);

CREATE TABLE IF NOT EXISTS codes_recuperation (
  utilisateur_id INT PRIMARY KEY REFERENCES utilisateurs (id) ON DELETE CASCADE,
  code           CHAR(6) NOT NULL UNIQUE CHECK (code ~ '^[0-9]{6}$'),
  expire_le      TIMESTAMPTZ NOT NULL
);
