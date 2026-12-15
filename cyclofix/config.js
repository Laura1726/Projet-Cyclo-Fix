require('dotenv').config({ quiet: true });

const config = {
  PORT: Number(process.env.PORT) || 3000,
  PRODUCTION: process.env.NODE_ENV === 'production',
  SESSION_SECRET: process.env.SESSION_SECRET,
  CLE_COMPTOIR: process.env.CLE_COMPTOIR,

  NOM_COOKIE: 'cyclofix.sid',
  DUREE_SESSION_MS: 2 * 60 * 60 * 1000,
  DUREE_CODE_MINUTES: 15,               
  COUT_BCRYPT: 12,                      
  TELEPHONE: '03 84 00 00 00',         
};

const REGLAGES_BASE = ['PGHOST', 'PGUSER', 'PGPASSWORD', 'PGDATABASE'];

function verifierConfig(requises = [...REGLAGES_BASE, 'SESSION_SECRET', 'CLE_COMPTOIR']) {
  const manquantes = requises.filter((nom) => !process.env[nom]);
  if (manquantes.length > 0) {
    console.error(`Configuration incomplète : il manque ${manquantes.join(', ')} dans .env (voir .env.example).`);
    process.exit(1);
  }
}

module.exports = { ...config, REGLAGES_BASE, verifierConfig };