const path = require('node:path');
const express = require('express');
const session = require('express-session');
const PgStore = require('connect-pg-simple')(session);
const methodOverride = require('method-override');
const swaggerUi = require('swagger-ui-express');

const config = require('./config');
const { pool } = require('./db');
const chargerDoc = require('./docs/charger');
const { chargerUtilisateur } = require('./middlewares/auth');
const { routeInconnue, gestionnaireErreurs } = require('./middlewares/erreurs');

const app = express();

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

if (config.PRODUCTION) app.set('trust proxy', 1);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(chargerDoc(), {
  customSiteTitle: 'Cyclo\u2019Fix · API et pages',
  swaggerOptions: { persistAuthorization: true },
}));

app.use(express.urlencoded({ extended: false })); 
app.use(methodOverride('_method'));               

app.use(session({
  name: config.NOM_COOKIE,
  secret: config.SESSION_SECRET,
  store: new PgStore({ pool, tableName: 'sessions' }),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.PRODUCTION,
    maxAge: config.DUREE_SESSION_MS,
  },
}));
app.use(chargerUtilisateur);

app.use('/api', require('./routes/api.routes'));
app.use('/', require('./routes/pages.routes'));

app.use(routeInconnue);
app.use(gestionnaireErreurs);

module.exports = app;
