'use strict';
// Tests de la note affichée par la bulle des pages produit : node test-noter.js   (données inventées)
const { noterPage } = require('./noter');
const { reconnaitre } = require('./reconnaissance');
const { classer, nomCategorie } = require('./moteur-score');
const exemple = require('./donnees-exemple');

let reussis = 0, rates = 0;
function verifier(nom, obtenu, attendu) {
  if (JSON.stringify(obtenu) === JSON.stringify(attendu)) reussis++;
  else { rates++; console.log(`ÉCHEC : ${nom}\n  obtenu  ${JSON.stringify(obtenu)}\n  attendu ${JSON.stringify(attendu)}`); }
}

const outils = { reconnaitre, classer, nomCategorie };
const donnees = { catalogue: exemple.catalogue, revendeurs: exemple.revendeurs };
const noteDe = (id, usage) => classer(donnees.catalogue, donnees.revendeurs, usage).find((r) => r.id === id);

// Écran reconnu : même note que le classement, pour l'usage demandé
const c = noterPage(['2000000000022'], donnees, 'jeu', outils);
verifier('écran reconnu : nom', c?.nom, exemple.catalogue.find((p) => p.id === 'C').nom);
verifier('écran reconnu : note de l\'usage', c?.note, noteDe('C', 'jeu').noteGlobale);
verifier('écran reconnu : usage', c?.usage, 'jeu');
verifier('écran reconnu : 5 critères', Object.keys(c?.criteres ?? {}), ['prix', 'avis', 'qualite', 'livraison', 'fiabilite']);
const mieux = classer(donnees.catalogue, donnees.revendeurs, 'jeu', 'ecran').filter((r) => r.complete && r.noteGlobale > c.note).length;
verifier('écran reconnu : nombre de mieux notés', c?.mieuxNotes, mieux);

// Pas de prix dans la bulle : seulement la note
verifier('aucun prix transmis à la bulle', Object.keys(c).sort(), ['categorie', 'confiance', 'criteres', 'id', 'mieuxNotes', 'nom', 'nomCategorie', 'note', 'usage']);

// Usage inconnu ou absent : polyvalent
verifier('usage absent → polyvalent', noterPage(['2000000000022'], donnees, undefined, outils)?.usage, 'polyvalent');
verifier('usage inventé → polyvalent', noterPage(['2000000000022'], donnees, '<script>', outils)?.usage, 'polyvalent');

// Pas de bulle quand on ne sait pas
verifier('page sans code', noterPage([], donnees, 'jeu', outils), null);
verifier('plusieurs produits', noterPage(['2000000000022', '2000000000008'], donnees, 'jeu', outils), null);
verifier('code inconnu', noterPage(['3000000000007'], donnees, 'jeu', outils), null);
verifier('code invalide', noterPage(['1234'], donnees, 'jeu', outils), null);

// Écran sans note complète : pas de bulle (on n'invente pas de note)
const incomplet = classer(donnees.catalogue, donnees.revendeurs, 'polyvalent').find((r) => !r.complete);
if (incomplet) {
  const p = donnees.catalogue.find((x) => x.id === incomplet.id);
  verifier('écran sans note complète', noterPage([p.ean], donnees, 'polyvalent', outils), null);
}

// ----- Autres catégories : 4 critères, comparées seulement entre elles -----
const casque = noterPage(['2000000001043'], donnees, 'jeu', outils);
verifier('casque : catégorie', [casque?.categorie, casque?.nomCategorie], ['audio', 'Audio']);
verifier('casque : 4 critères, pas de qualité', Object.keys(casque?.criteres ?? {}), ['prix', 'avis', 'livraison', 'fiabilite']);
verifier('casque : pas d\'usage', casque?.usage, null);
verifier('casque : même note quel que soit l\'usage', noterPage(['2000000001043'], donnees, 'bureautique', outils)?.note, casque?.note);
verifier('casque : mieux notés de sa catégorie seulement', casque?.mieuxNotes, 0);
verifier('casque vendu par une seule boutique : pas de note', noterPage(['2000000001050'], donnees, 'polyvalent', outils), null);
const aspi = noterPage(['2000000001029'], donnees, 'polyvalent', outils);
verifier('aspirateur H : 2 aspirateurs mieux notés (G et L)', aspi?.mieuxNotes, 2);

// Classement par catégorie
const audio = classer(donnees.catalogue, donnees.revendeurs, 'polyvalent', 'audio');
verifier('classement audio : seulement des casques', audio.map((r) => r.id), ['J', 'K']);
verifier('classement audio : K sans note (prix non comparable)', [audio[1].complete, audio[1].criteresManquants], [false, ['prix']]);
const jPrix = classer(donnees.catalogue, donnees.revendeurs, 'polyvalent', 'audio')[0].criteres.prix;
verifier('prix comparé aux autres boutiques, vendeur peu fiable écarté', jPrix.details[0], 'Meilleure offre : 199 € livraison comprise chez Boutique B.');
const jeuVideo = classer(donnees.catalogue, donnees.revendeurs, 'polyvalent', 'jeu-video')[0];
verifier('montant arrondi au centime', jeuVideo.meilleureOffre.prixTotal, 69.98);

console.log(`\n${reussis} test(s) réussi(s), ${rates} échec(s).`);
if (rates) process.exitCode = 1;
