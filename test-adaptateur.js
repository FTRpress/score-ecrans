'use strict';
// Tests de l'adaptateur et des données manquantes : node test-adaptateur.js   (données inventées)
const { transformer, lireCsv, lireEan, lireMontant, lireDelaiJours } = require('./adaptateur-flux');
const { classer } = require('./moteur-score');
const exemple = require('./donnees-exemple');

let reussis = 0, rates = 0;
function verifier(nom, obtenu, attendu) {
  if (JSON.stringify(obtenu) === JSON.stringify(attendu)) reussis++;
  else { rates++; console.log(`ÉCHEC : ${nom}\n  obtenu  ${JSON.stringify(obtenu)}\n  attendu ${JSON.stringify(attendu)}`); }
}

const copie = (x) => JSON.parse(JSON.stringify(x));
const maintenant = new Date('2026-11-26T12:00:00Z');
const collecteLe = '2026-11-26T06:00:00Z';
const ENTETE = 'ean,price,currency,delivery_cost,delivery_time,in_stock,condition,deep_link';

// Fabrique un code-barres fictif avec une clé de contrôle correcte.
function eanFictif(n) {
  const base = `2000000000${String(n).padStart(2, '0')}`;
  let total = 0;
  for (let i = 0; i < 12; i++) total += Number(base[i]) * (i % 2 ? 3 : 1);
  return base + ((10 - (total % 10)) % 10);
}

// ----- 1. Aller-retour : données d'exemple → CSV → adaptateur → mêmes notes -----
const fiches = {}, avis = {}, revendeurs = {}, csvParBoutique = {};
exemple.catalogue.forEach((p, i) => {
  const ean = eanFictif(i);
  fiches[ean] = { nom: p.nom, specs: p.specs, ...(p.categorie ? { categorie: p.categorie } : {}) };
  avis[ean] = { source: 'fictif', ...p.avis };
  for (const o of p.offres) {
    (csvParBoutique[o.boutique] ??= [ENTETE]).push(
      `${ean},${o.prix},EUR,${o.livraison.prix},${o.livraison.delaiJours} jours,1,new,https://exemple.test/${p.id}`);
  }
});
for (const [nom, r] of Object.entries(exemple.revendeurs)) revendeurs[nom] = { source: 'fictif', ...r };
const sources = Object.entries(csvParBoutique).map(([boutique, l]) => ({
  boutique, csv: l.join('\r\n'), collecteLe,
  vendeur: exemple.revendeurs[boutique].vendeurDirect ? 'direct' : { colonne: 'vendeur', directs: [] },
}));
// La boutique marketplace garde son nom d'origine : on teste son flux comme une vente tierce.
for (const s of sources.filter((x) => x.vendeur !== 'direct')) {
  const tiers = `${s.boutique} (marketplace : Tiers)`;
  revendeurs[tiers] = revendeurs[s.boutique];
  s.csv = s.csv.split('\r\n').map((l, i) => l + (i ? ',Tiers' : ',vendeur')).join('\r\n');
}

const entree = { sources, fiches, avis, revendeurs, maintenant };
const sortie = transformer(entree);
const notes = (res) => res.map((r) => [r.nom, r.noteGlobale, Object.values(r.criteres).map((c) => c.note)]);
for (const usage of ['polyvalent', 'jeu', 'bureautique']) {
  verifier(`mêmes notes (${usage})`,
    notes(classer(sortie.catalogue, sortie.revendeurs, usage)),
    notes(classer(exemple.catalogue, exemple.revendeurs, usage)));
}
verifier('aucun rejet sur des données complètes', sortie.rejets, []);

// ----- 2. Lecture des valeurs -----
verifier('CSV avec guillemets et retour à la ligne', lireCsv('﻿a;b\n"x;""y""";"l1\nl2"\n', ';'), [['a', 'b'], ['x;"y"', 'l1\nl2']]);
verifier('montants', ['129,99', 'EUR 5', '0.00', '', '1.299,00', 'GBP 10', '-3'].map(lireMontant), [129.99, 5, 0, null, null, null, null]);
verifier('délais', ['2 jours', '2-4 jours ouvrés', '48h', '1 semaine', '3', 'bientôt', ''].map(lireDelaiJours), [2, 4, 2, 7, null, null, null]);
verifier('code-barres', ['4006381333931', '4006381333932', '0000000000000', 'abc'].map(lireEan), ['04006381333931', null, null, null]);

// ----- 3. Ce qui doit être écarté -----
const ean = eanFictif(0);
const bonne = { ean, price: '129', currency: 'EUR', delivery_cost: '0', delivery_time: '2 jours', in_stock: '1', condition: 'new', deep_link: 'https://exemple.test/a' };
function essai(modifs = {}, extra = {}) {
  const ligne = { ...bonne, ...modifs };
  return transformer({
    sources: [{ boutique: 'Boutique A', vendeur: 'direct', collecteLe, csv: `${ENTETE}\n${ENTETE.split(',').map((c) => ligne[c]).join(',')}`, ...extra.source }],
    fiches: { [ean]: copie(fiches[ean]) },
    avis: extra.avis ?? { [ean]: avis[ean] },
    revendeurs: extra.revendeurs ?? { 'Boutique A': revendeurs['Boutique A'] },
    maintenant,
  });
}
verifier('cas de base accepté', essai().catalogue.length, 1);
for (const [nom, modifs] of Object.entries({
  'stock vide': { in_stock: '' },
  'rupture': { in_stock: '0' },
  'devise étrangère': { currency: 'GBP' },
  'reconditionné': { condition: 'refurbished' },
  'état inconnu': { condition: '' },
  'prix nul': { price: '0' },
  'lien non https': { deep_link: 'javascript:alert(1)' },
  'code-barres faux': { ean: '123' },
})) verifier(nom, essai(modifs).catalogue.length, 0);

verifier('état vide accepté si la source le déclare', essai({ condition: '' }, { source: { etatSiVide: 'neuf' } }).catalogue.length, 1);
verifier('prix trop ancien', essai({}, { source: { collecteLe: '2026-11-24T06:00:00Z' } }).catalogue.length, 0);
verifier('vendeur non déclaré', essai({}, { source: { vendeur: undefined } }).catalogue.length, 0);
verifier('colonne obligatoire absente', essai({}, { source: { csv: 'ean,price\n1,2' } }).rejets[0].niveau, 'source');

const fraisInconnus = essai({ delivery_cost: '' });
verifier('frais inconnus : jamais « gratuit »', fraisInconnus.catalogue[0].offres[0].livraison.prix, null);
verifier('frais inconnus : signalé', fraisInconnus.avertissements.some((a) => a.raisons.includes('frais de livraison inconnus')), true);
verifier('revendeur sans note : non transmis', essai({}, { revendeurs: {} }).revendeurs, {});
verifier('avis sans source : non transmis', essai({}, { avis: { [ean]: { ...avis[ean], source: '' } } }).catalogue[0].avis, undefined);

// ----- 4. Moteur : données manquantes -----
// Évalue le « Modèle C » après lui avoir retiré une donnée.
function sans(modifier, rev = exemple.revendeurs) {
  const c = copie(exemple.catalogue);
  modifier(c[2]);
  return classer(c, rev).find((r) => r.id === 'C');
}
const etat = (r) => [r.complete, r.noteGlobale, r.criteresManquants, r.criteresPartiels];

verifier('sans textes d\'avis', etat(sans((p) => { p.avis.textes = []; })), [false, null, ['fiabilite'], ['qualite', 'livraison']]);
const sansRien = sans((p) => { delete p.avis; });
verifier('sans avis', etat(sansRien), [false, null, ['avis', 'fiabilite'], ['qualite', 'livraison']]);
verifier('sans avis : note partielle signalée', [typeof sansRien.notePartielle, sansRien.couverture, sansRien.confiance], ['number', 55, 'faible']);
const sansFrais = sans((p) => p.offres.forEach((o) => { o.livraison.prix = null; }));
verifier('frais inconnus', [sansFrais.meilleureOffre, sansFrais.criteresManquants, sansFrais.criteresPartiels], [null, ['prix', 'livraison', 'fiabilite'], ['qualite']]);
verifier('délai inconnu', etat(sans((p) => p.offres.forEach((o) => { delete o.livraison.delaiJours; }))), [false, null, ['livraison'], []]);
verifier('sans matériaux', etat(sans((p) => { delete p.specs.materiaux; })), [false, null, ['qualite'], []]);
verifier('garantie inconnue : pas de valeur par défaut', sans((p) => { delete p.specs.garantieAns; }).criteres.qualite.note, null);
verifier('revendeur inconnu', etat(sans(() => {}, {})), [false, null, ['fiabilite'], []]);
const vide = sans((p) => { delete p.avis; delete p.specs; delete p.offres; });
verifier('rien du tout : aucune note, pas de plantage', [vide.noteGlobale, vide.notePartielle, vide.couverture], [null, null, 0]);
const seul = classer([copie(exemple.catalogue[2])], exemple.revendeurs)[0];
verifier('un seul écran : pas de comparaison de prix', [seul.criteres.prix.note, seul.criteres.qualite.partiel], [null, true]);

const melange = copie(exemple.catalogue).filter((p) => !p.categorie); // les écrans seulement
delete melange[1].avis; // le mieux noté perd ses avis
const ordre = classer(melange, exemple.revendeurs);
verifier('un écran incomplet passe après les notes complètes', [ordre[5].id, ordre.slice(0, 5).every((r) => r.complete)], ['B', true]);

const sortiePartielle = essai({}, { avis: {}, revendeurs: {} });
verifier('flux seul : jamais de note globale', classer(sortiePartielle.catalogue, sortiePartielle.revendeurs)[0].noteGlobale, null);

// ----- 5. Reconnaissance de l'écran -----
const { reconnaitre } = require('./reconnaissance');
const [codeA, codeC] = [exemple.catalogue[0].ean, exemple.catalogue[2].ean];
const lu = (codes, cat = exemple.catalogue) => { const r = reconnaitre(codes, cat); return [r.etat, r.produit?.nom ?? null]; };
verifier('écran reconnu', lu([codeC]), ['trouve', exemple.catalogue[2].nom]);
verifier('même code répété, écrit sur 14 chiffres', lu([codeC, `0${codeC}`])[0], 'trouve');
verifier('aucun code', lu([])[0], 'sans-code');
verifier('code à clé fausse', lu(['4006381333932'])[0], 'sans-code');
verifier('deux produits : on ne devine pas', lu([codeA, codeC])[0], 'ambigu');
verifier('article hors catalogue', lu(['4006381333931'])[0], 'inconnu');
verifier('catalogue issu de l\'adaptateur (code dans id)', lu([codeA], sortie.catalogue)[0], 'trouve');

console.log(`\n${reussis} test(s) réussi(s), ${rates} échec(s).`);
if (rates) throw new Error('Des tests ont échoué.');
