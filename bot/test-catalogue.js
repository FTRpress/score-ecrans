'use strict';
// Tests du catalogue Awin (sans réseau) : node bot/test-catalogue.js   (données inventées)
const { creerLecteurCsv, creerSelection, rubriqueDe } = require('./catalogue-awin');
const adaptateur = require('../adaptateur-flux');

let reussis = 0, rates = 0;
function verifier(nom, obtenu, attendu) {
  if (JSON.stringify(obtenu) === JSON.stringify(attendu)) reussis++;
  else { rates++; console.log(`ÉCHEC : ${nom}\n  obtenu  ${JSON.stringify(obtenu)}\n  attendu ${JSON.stringify(attendu)}`); }
}

// ---------- Lecture morceau par morceau : même résultat que lireCsv, quel que soit le découpage ----------
const texte = '﻿a,b,c\r\n1,"deux, avec ""guillemets""",3\n"multi\nligne",,x\r\n\n4,5,6';
const attendu = adaptateur.lireCsv(texte);
for (const taille of [1, 2, 3, 5, 7, 1000]) {
  const lignes = [];
  const l = creerLecteurCsv((x) => lignes.push(x));
  for (let i = 0; i < texte.length; i += taille) l.ecrire(texte.slice(i, i + taille));
  l.finir();
  verifier(`lecture en morceaux de ${taille}`, lignes, attendu);
}
let erreur = null;
try { const l = creerLecteurCsv(() => {}); l.ecrire('a,"b'); l.finir(); } catch (e) { erreur = e.message; }
verifier('guillemet non refermé', !!erreur, true);

// ---------- Rubriques ----------
verifier('chaussures de running', rubriqueDe('Running > Chaussures de running homme'), 'chaussures');
verifier('vêtements de sport', rubriqueDe('Vêtements de sport > T-shirts'), 'mode');
verifier('montre GPS', rubriqueDe('Montres GPS'), 'sport');
verifier('montre classique', rubriqueDe('Montres homme'), 'bijoux');
verifier('accessoire de course', rubriqueDe('Running > Nutrition sportive'), 'sport');
verifier('pneus', rubriqueDe('Pneus été'), 'auto');
verifier('cardio n\'est pas car', rubriqueDe('Cardio training'), 'sport');
verifier('tva n\'est pas tv', rubriqueDe('Prix TVA incluse'), null);
verifier('bébé avant vêtements', rubriqueDe('Vêtements bébé'), 'puericulture');
verifier('écran PC', rubriqueDe('Informatique > Écrans PC'), 'ecran');
verifier('coque de téléphone', rubriqueDe('Coques iPhone 17'), 'telephonie');
verifier('parfum', rubriqueDe('Eau de parfum femme'), 'beaute');
verifier('chaise de bureau', rubriqueDe('Chaise de bureau ergonomique'), 'mobilier');
verifier('tissus', rubriqueDe('Tissus au mètre'), 'loisirs-creatifs');
verifier('catégorie vide puis suivante', rubriqueDe('', 'Jardin > Gabions'), 'bricolage');
verifier('rien de connu', rubriqueDe('Divers', '', 'Autres'), null);

// ---------- Sélection ----------
const E = ['2000000000008', '2000000000015', '2000000000022', '2000000000039', '2000000000046', '2000000000053'];
const ENTETE = 'aw_deep_link,product_name,merchant_name,merchant_category,search_price,currency,delivery_cost,delivery_time,'
  + 'in_stock,condition,ean,brand_name,merchant_image_url,aw_image_url,category_name';
const L = (lien, nom, boutique, cat, prix, ean, { stock = '1', etat = '', image = 'https://img.test/a.jpg', devise = 'EUR' } = {}) =>
  [lien, nom, boutique, cat, prix, devise, '0', '3 jours', stock, etat, ean, 'Marque X', image, '', ''].map((v) => (/[,"]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(',');
const flux = [ENTETE,
  L('https://awin.test/1', 'Basket Alpha', 'Boutique A', 'Chaussures', '89.90', E[0]),
  L('https://awin.test/2', 'Basket Alpha', 'Boutique B', 'Chaussures running', '84.00', E[0]),      // même code-barres, 2 boutiques
  L('https://awin.test/3', 'Basket Alpha', 'Boutique A', 'Chaussures', '89.90', E[1]),              // autre taille, même nom : ignorée
  L('https://awin.test/4', 'Basket Beta', 'Boutique A', 'Chaussures', '59.90', E[2], { stock: '0' }), // hors stock
  L('https://awin.test/5', 'Short, "Gamma"', 'Boutique C', 'Vêtements', '19.90', E[3]),
  L('https://awin.test/6', 'Basket Delta reconditionnée', 'Boutique A', 'Chaussures', '39.90', E[4]), // pas neuf
  L('https://awin.test/7', 'Objet sans rubrique', 'Boutique A', 'Divers', '9.90', E[5]),
  L('https://awin.test/8', 'Sans code-barres', 'Boutique A', 'Chaussures', '9.90', '123'),
  L('http://awin.test/9', 'Lien non sûr', 'Boutique C', 'Vêtements', '9.90', E[5]),
].join('\n');

const sel = creerSelection({ maxParRubrique: 10 });
const lecteur = creerLecteurCsv(sel.ligne);
lecteur.ecrire(flux); lecteur.finir();
const r = sel.resultat();
verifier('comptes', r.compte, { lignes: 9, gardees: 3, sansEan: 1, horsStock: 1, sansRubrique: 1, autres: 2 });
verifier('rubriques', r.resume, { chaussures: 1, mode: 1 });
verifier('fiches', Object.keys(r.fiches).sort(), [E[0], E[3]].map((e) => adaptateur.lireEan(e)).sort());
verifier('fiche', r.fiches[adaptateur.lireEan(E[0])], { nom: 'Basket Alpha', categorie: 'chaussures', specs: { marque: 'Marque X' } });
verifier('boutiques', r.boutiques.map((b) => b.boutique).sort(), ['Boutique A', 'Boutique B', 'Boutique C']);

// Le résultat passe dans l'adaptateur comme un flux ordinaire
const t = adaptateur.transformer({
  sources: r.boutiques.map((b) => ({ boutique: b.boutique, csv: b.csv, collecteLe: '2026-12-03T05:00:00Z', vendeur: 'direct' })),
  fiches: r.fiches, maintenant: new Date('2026-12-03T06:00:00Z'),
});
const alpha = t.catalogue.find((p) => p.nom === 'Basket Alpha');
verifier('produit comparé entre deux boutiques', alpha.offres.map((o) => [o.boutique, o.prix]).sort(), [['Boutique A', 89.9], ['Boutique B', 84]]);
verifier('catégorie transmise', alpha.categorie, 'chaussures');
verifier('photo transmise', alpha.image, 'https://img.test/a.jpg');
verifier('nom avec guillemets', t.catalogue.find((p) => p.categorie === 'mode').nom, 'Short, "Gamma"');
verifier('aucune offre rejetée', t.rejets.filter((x) => x.niveau !== 'produit'), []);

// Limite par rubrique et tour de rôle entre boutiques
const beaucoup = [ENTETE];
for (let i = 0; i < 30; i++) {
  const ean = String(3000000000000 + i * 10);
  const code = ean.slice(0, 12) + ((10 - ([...ean.slice(0, 12)].reduce((s, c, j) => s + Number(c) * (j % 2 ? 3 : 1), 0) % 10)) % 10);
  beaucoup.push(L(`https://awin.test/m${i}`, `Robe ${i}`, i < 25 ? 'Grande boutique' : 'Petite boutique', 'Robes', '30', code));
}
const sel2 = creerSelection({ maxParRubrique: 8 });
const l2 = creerLecteurCsv(sel2.ligne); l2.ecrire(beaucoup.join('\n')); l2.finir();
const r2 = sel2.resultat();
verifier('limite par rubrique', r2.resume, { mode: 8 });
verifier('la petite boutique a sa place', r2.boutiques.find((b) => b.boutique === 'Petite boutique').csv.split('\n').length - 1, 4);

let manque = null;
try { const s = creerSelection(); s.ligne(['product_name', 'ean']); } catch (e) { manque = e.message; }
verifier('colonnes manquantes signalées', /aw_deep_link/.test(manque || ''), true);

console.log(`${reussis} réussi(s), ${rates} raté(s)`);
if (rates) process.exitCode = 1;
