'use strict';
// Démo : node demo.js [polyvalent|jeu|bureautique]
const fs = require('fs');
const path = require('path');
const { classer } = require('./moteur-score');
const { catalogue, revendeurs } = require('./donnees-exemple');

const usage = process.argv[2] || 'polyvalent';
const resultats = classer(catalogue, revendeurs, usage);
const NOMS = { prix: 'Prix', avis: 'Avis', qualite: 'Qualité', livraison: 'Livraison', fiabilite: 'Fiabilité' };
const texteNote = (c) => (c.note === null ? 'non disponible' : `${c.note}${c.partiel ? ' (partielle)' : ''}`);
const resume = (r) => Object.entries(r.criteres).map(([k, c]) => `${NOMS[k]} ${texteNote(c)}`).join(' | ');

const classes = resultats.filter((r) => r.complete);
const incomplets = resultats.filter((r) => !r.complete);

console.log(`\nClassement — usage : ${usage}\n`);
classes.forEach((r, i) => {
  console.log(`${i + 1}. ${r.nom}  →  ${r.noteGlobale}/10  (confiance ${r.confiance})`);
  console.log(`   ${resume(r)}`);
});

if (incomplets.length) {
  console.log('\nNon classés (données incomplètes)\n');
  incomplets.forEach((r) => {
    const partielle = r.notePartielle === null
      ? 'pas de note'
      : `note partielle ${r.notePartielle}/10, critères disponibles = ${r.couverture} % du poids`;
    console.log(`- ${r.nom}  →  ${partielle}`);
    console.log(`  ${resume(r)}`);
  });
}

const premier = classes[0];
if (premier) {
  console.log(`\nDétail du n°1 : ${premier.nom}`);
  for (const [k, c] of Object.entries(premier.criteres)) {
    console.log(`\n  ${NOMS[k]} : ${c.note}/10 (confiance ${c.confiance})`);
    c.details.forEach((d) => console.log(`    - ${d}`));
  }
}

const sortie = path.join(__dirname, `resultats-${usage}.json`);
fs.writeFileSync(sortie, JSON.stringify(resultats, null, 2));
console.log(`\nRésultats complets enregistrés dans ${path.basename(sortie)}\n`);
