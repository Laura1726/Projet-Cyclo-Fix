const express = require('express');
const c = require('../controllers/api.controller');
const exigerCleComptoir = require('../middlewares/cle-comptoir');

const router = express.Router();

router.get('/codes-recuperation', exigerCleComptoir, c.codePourEmail);    // l'outil de Karim

module.exports = router;
