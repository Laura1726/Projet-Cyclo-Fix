const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');

const PARTIES = ['pages.yaml', 'api.yaml'];

function lireYaml(fichier) {
  return YAML.parse(fs.readFileSync(path.join(__dirname, fichier), 'utf8'));
}

function chargerDoc() {
  const doc = lireYaml('openapi.yaml');
  doc.paths = {};
  for (const partie of PARTIES) {
    const { paths } = lireYaml(partie);
    for (const [chemin, operations] of Object.entries(paths)) {
      if (doc.paths[chemin]) throw new Error(`${chemin} en double dans la documentation`);
      doc.paths[chemin] = operations;
    }
  }
  return doc;
}

module.exports = chargerDoc;
