const express = require('express');
const c = require('../controllers/pages.controller');
const { exigerConnexion } = require('../middlewares/auth');

const router = express.Router();

router.get('/', c.accueil);

router.get('/inscription', c.formInscription);
router.post('/utilisateurs', c.inscrire);                                

router.get('/connexion', c.formConnexion);
router.post('/session', c.connecter);                                    
router.delete('/session', c.deconnecter);                                 

router.get('/compte', exigerConnexion, c.compte);
router.get('/compte/mot-de-passe', exigerConnexion, c.formMotDePasse);
router.put('/compte/mot-de-passe', exigerConnexion, c.changerMotDePasse);

router.get('/mot-de-passe-oublie', c.formOubli);
router.post('/codes-recuperation', c.demanderCode);                      
router.get('/reinitialisation', c.formReinitialisation);
router.post('/reinitialisations', c.reinitialiser);                       
module.exports = router;
