'use strict';
// Tests du cœur du bot (sans réseau) : node bot/test-bot.js   (données inventées)
const adaptateur = require('../adaptateur-flux');
const exemple = require('../donnees-exemple');
const { preparer } = require('./preparer');
const { construireSite } = require('../site/construire-site');
const moteur = require('../moteur-score');

let reussis = 0, rates = 0;
function verifier(nom, obtenu, attendu) {
  if (JSON.stringify(obtenu) === JSON.stringify(attendu)) reussis++;
  else { rates++; console.log(`ÉCHEC : ${nom}\n  obtenu  ${JSON.stringify(obtenu)}\n  attendu ${JSON.stringify(attendu)}`); }
}

const maintenant = new Date('2026-11-27T06:00:00Z');
const collecteLe = '2026-11-27T05:00:00Z';
const ECRAN = '2000000000008';   // code fictif valide
const JEU = '2000000000015';     // code fictif valide
const ENTETE = 'ean,price,currency,delivery_cost,delivery_time,in_stock,condition,deep_link';
const csv = [ENTETE,
  `${ECRAN},129.00,EUR,0,2,1,new,https://exemple.test/ecran`,
  `${JEU},64.99,EUR,4.99,3,1,new,https://exemple.test/jeu`,
  `${JEU},59.99,EUR,0,3,0,new,https://exemple.test/jeu-epuise`].join('\n');

const base = {
  sources: [{ boutique: 'Boutique A', secret: 'FLUX_A', vendeur: 'direct' }, { boutique: 'Boutique B', secret: 'FLUX_B', vendeur: null }],
  produits: { [ECRAN]: { nom: 'Écran test', specs: exemple.catalogue[0].specs } },
  avis: {}, revendeurs: {}, moment: { articles: [{ nom: 'Jeu test', detail: 'Sorti hier', versions: [{ plateforme: 'PS5', ean: JEU }, { plateforme: 'Xbox', ean: null }] }] },
  exemple, adaptateur, maintenant,
};

// 1. Aucun secret : démonstration signalée
let r = preparer({ ...base, telechargements: {} });
verifier('sans flux : démonstration', [r.demo, r.catalogue.length], [true, exemple.catalogue.length]);
verifier('sans flux : article du moment sans prix inventé', r.articlesMoment.map((a) => [a.nom, a.versions.map((v) => v.offres.length)]), [['Jeu test', [0, 0]]]);

// 2. Flux valide : vraies données seulement
r = preparer({ ...base, telechargements: { 'Boutique A': { csv, collecteLe } } });
verifier('flux réel : pas de démo', r.demo, false);
verifier('flux réel : seul l\'écran suivi est au catalogue', r.catalogue.map((p) => p.nom), ['Écran test']);
verifier('flux réel : lien de l\'offre gardé', r.catalogue[0].offres[0].lien, 'https://exemple.test/ecran');
verifier('article du moment : offre en stock seulement', r.articlesMoment[0].versions[0].offres.map((o) => o.prix), [64.99]);
verifier('article du moment : version sans code-barres sans prix', r.articlesMoment[0].versions[1].offres, []);
verifier('article du moment : pas mélangé au catalogue', r.catalogue.some((p) => p.nom.startsWith('Jeu test')), false);

// 3. Réglage vendeur non vérifié : flux ignoré, et erreur s'il n'y a que lui
r = preparer({ ...base, telechargements: { 'Boutique B': { csv, collecteLe } } });
verifier('vendeur à vérifier : rien publié', Boolean(r.erreur), true);
verifier('vendeur à vérifier : expliqué', r.journal.some((l) => l.includes('vendeur')), true);

// 4. Téléchargement raté ou flux trop ancien : l'ancien site reste en ligne
r = preparer({ ...base, telechargements: { 'Boutique A': { erreur: 'réponse 403' } } });
verifier('téléchargement raté : erreur', Boolean(r.erreur), true);
r = preparer({ ...base, telechargements: { 'Boutique A': { csv, collecteLe: '2026-11-20T05:00:00Z' } } });
verifier('flux trop ancien : erreur', Boolean(r.erreur), true);

// 5. Un flux bon, un flux raté : on publie le bon
r = preparer({ ...base, sources: [base.sources[0], { boutique: 'Boutique C', secret: 'FLUX_C', vendeur: 'direct' }],
  telechargements: { 'Boutique A': { csv, collecteLe }, 'Boutique C': { erreur: 'délai dépassé' } } });
verifier('un flux sur deux : publié', [Boolean(r.erreur), r.catalogue.length], [false, 1]);

// 6. Code-barres d'un article du moment invalide : signalé, article sans prix
r = preparer({ ...base, moment: { articles: [{ nom: 'x', versions: [{ ean: '123' }] }] }, telechargements: { 'Boutique A': { csv, collecteLe } } });
verifier('article du moment invalide : signalé, sans prix', [r.journal.some((l) => l.includes('invalide')), r.articlesMoment[0].versions[0].offres], [true, []]);

// 7. Le site se construit avec de vraies données, sans « noindex », avec le lien affilié signalé
r = preparer({ ...base, telechargements: { 'Boutique A': { csv, collecteLe } } });
const site = construireSite({ catalogue: r.catalogue, revendeurs: r.revendeurs, moteur, articlesMoment: r.articlesMoment, maintenant, demo: r.demo });
verifier('site réel : indexable', site['index.html'].includes('noindex'), false);
verifier('site réel : article du moment affiché', site['index.html'].includes('Les articles du moment') && site['index.html'].includes('Jeu test'), true);
verifier('site réel : version sans prix annoncée', site['index.html'].includes('Xbox : Prix bientôt comparés'), true);
verifier('site réel : lien affilié signalé', site['index.html'].includes('rel="sponsored noopener"') && site['index.html'].includes('Lien affilié'), true);
verifier('site réel : écran incomplet non classé', site['meilleurs-ecrans.html'].includes('Non classés'), true);
verifier('site réel : accueil par catégorie', site['index.html'].includes('Tout le classement Écrans PC'), true);

// 8. Un nom de produit malveillant est neutralisé
const piege = [{ ...exemple.catalogue[0], nom: '<script>alert(1)</script>' }];
const sitePiege = construireSite({ catalogue: piege, revendeurs: exemple.revendeurs, moteur, maintenant });
verifier('nom échappé', Object.values(sitePiege).some((h) => h.includes('<script>alert')), false);

// 9. Photos du flux : gardées si https, ignorées sinon, et affichées sur le site
const csvPhotos = [`${ENTETE},image_url`,
  `${ECRAN},129.00,EUR,0,2,1,new,https://exemple.test/ecran,http://exemple.test/non-securise.jpg`,
  `${JEU},64.99,EUR,4.99,3,1,new,https://exemple.test/jeu,https://exemple.test/jeu.jpg`].join('\n');
r = preparer({ ...base, telechargements: { 'Boutique A': { csv: csvPhotos, collecteLe } } });
verifier('photo : article du moment', r.articlesMoment[0].image, 'https://exemple.test/jeu.jpg');
verifier('photo : lien non sécurisé ignoré', r.catalogue[0].image, undefined);
const sitePhotos = construireSite({ catalogue: r.catalogue, revendeurs: r.revendeurs, moteur, articlesMoment: r.articlesMoment, maintenant, demo: r.demo });
verifier('photo : affichée sur l\'accueil', sitePhotos['index.html'].includes('<img class="photo grande" src="https://exemple.test/jeu.jpg"'), true);
verifier('photo : cadre vide sur la fiche sans photo', Object.entries(sitePhotos).some(([f, h]) => f.startsWith('ecran-') && h.includes('sans-photo')), true);

// 10. Historique des prix : un point par jour, le même jour remplacé, les données abîmées ignorées
const { mettreAJourHistorique } = require('./historique');
const unProduit = [exemple.catalogue[1]]; // Modèle B, meilleure offre 239 €
let h = mettreAJourHistorique(null, unProduit, exemple.revendeurs, moteur, new Date('2026-11-27T06:00:00Z'));
verifier('historique : premier point', h.produits[unProduit[0].ean], [{ date: '2026-11-27', prix: 239 }]);
h = mettreAJourHistorique(h, unProduit, exemple.revendeurs, moteur, new Date('2026-11-28T06:00:00Z'));
h = mettreAJourHistorique(h, unProduit, exemple.revendeurs, moteur, new Date('2026-11-28T18:00:00Z'));
verifier('historique : un point par jour', h.produits[unProduit[0].ean].map((p) => p.date), ['2026-11-27', '2026-11-28']);
const abime = { produits: { x: [{ date: 'hier', prix: 10 }, { date: '2026-11-20', prix: -3 }], y: 'rien' } };
verifier('historique : données abîmées ignorées', Object.keys(mettreAJourHistorique(abime, [], {}, moteur, new Date('2026-11-28T06:00:00Z')).produits), []);
const vieux = { produits: { z: [{ date: '2025-01-01', prix: 99 }] } };
verifier('historique : vieux points oubliés', mettreAJourHistorique(vieux, [], {}, moteur, new Date('2026-11-28T06:00:00Z')).produits.z, undefined);
// Rupture : le produit suivi n'a plus d'offre en stock → jour marqué indisponible, sans prix inventé
const rupture = mettreAJourHistorique(h, [], exemple.revendeurs, moteur, new Date('2026-11-29T06:00:00Z'));
verifier('historique : rupture notée', rupture.produits[unProduit[0].ean].slice(-1), [{ date: '2026-11-29', indispo: true }]);
verifier('historique : rupture relue le lendemain', mettreAJourHistorique(rupture, unProduit, exemple.revendeurs, moteur, new Date('2026-11-30T06:00:00Z')).produits[unProduit[0].ean].map((p) => p.prix ?? 'rupture'), [239, 239, 'rupture', 239]);
verifier('historique : que des ruptures → oublié', mettreAJourHistorique({ produits: { r: [{ date: '2026-11-28', indispo: true }] } }, [], {}, moteur, new Date('2026-11-29T06:00:00Z')).produits.r, undefined);

// Lecture de la courbe : prix habituel, plus bas, pic suspect, ruptures
const { analyserHistorique } = require('../site/construire-site');
const jours40 = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 9, 1) + i * 864e5).toISOString().slice(0, 10));
const hist = jours40.map((date, i) => (i >= 10 && i < 15 ? { date, prix: 140 } : i === 20 ? { date, prix: 80 } : i >= 25 && i < 28 ? { date, indispo: true } : { date, prix: 100 }));
const lu = analyserHistorique(hist);
verifier('courbe : prix habituel = médiane', lu.habituel, 100);
verifier('courbe : plus bas', [lu.plusBas.prix, lu.plusBas.date], [80, jours40[20]]);
verifier('courbe : pic suspect de 5 jours', [lu.pic?.prix, lu.pic?.jours], [140, 5]);
verifier('courbe : une rupture de 3 jours', lu.indispos.map((s) => s.fin - s.debut + 1), [3]);
verifier('courbe : écart du jour au prix habituel', lu.ecart, 0);
verifier('courbe : prix stable → pas de pic', analyserHistorique(jours40.map((date) => ({ date, prix: 50 }))).pic, null);
verifier('courbe : un seul jour → rien', analyserHistorique([{ date: '2026-11-01', prix: 10 }]), null);

// 11. Fiche complète : avantages et inconvénients, comparaison, alternatives, historique
const resEcrans = moteur.classer(exemple.catalogue, exemple.revendeurs, 'polyvalent', 'ecran');
const proches = moteur.similaires('B', resEcrans, exemple.catalogue, 3);
verifier('similaires : 3 écrans, sans le produit lui-même', proches.length === 3 && !proches.some((r) => r.id === 'B'), true);
verifier('similaires : du mieux au moins bien noté', proches.every((r, i) => !i || proches[i - 1].noteGlobale >= r.noteGlobale), true);
const avecHistorique = construireSite({ catalogue: exemple.catalogue, revendeurs: exemple.revendeurs, moteur, maintenant, demo: false,
  historique: { produits: { [exemple.catalogue[1].ean]: [{ date: '2026-11-26', prix: 249 }, { date: '2026-11-27', prix: 239 }] } } });
const ficheB = avecHistorique['ecran-modele-b-27-pouces-qhd-ips-165-hz.html'];
verifier('fiche : avantages et inconvénients', ficheB.includes('Points forts') && ficheB.includes('Points faibles'), true);
verifier('fiche : comparaison et alternatives', ficheB.includes('class="comparaison"') && ficheB.includes('class="alternatives"'), true);
verifier('fiche : graphique de l\'historique', ficheB.includes('class="historique"') && ficheB.includes('Prix le plus bas') && ficheB.includes('Prix habituel'), true);
verifier('fiche : vrai historique non marqué « exemple »', ficheB.includes('historique exemple'), false);
const ficheSansHistorique = construireSite({ catalogue: exemple.catalogue, revendeurs: exemple.revendeurs, moteur, maintenant, demo: false })['ecran-modele-b-27-pouces-qhd-ips-165-hz.html'];
verifier('fiche : pas d\'historique inventé avec de vraies données', ficheSansHistorique.includes('class="historique'), false);
const ficheDemo = construireSite({ catalogue: exemple.catalogue, revendeurs: exemple.revendeurs, moteur, maintenant })['ecran-modele-b-27-pouces-qhd-ips-165-hz.html'];
verifier('fiche démo : courbe d\'exemple signalée', ficheDemo.includes('class="historique exemple"') && ficheDemo.includes('cette courbe est inventée'), true);

// 12. Caractéristiques comparées dans les autres catégories
const siteDemo = construireSite({ catalogue: exemple.catalogue, revendeurs: exemple.revendeurs, moteur, maintenant });
const matelas = siteDemo['produit-matelas-m-140-190-mousse-a-memoire-de-forme.html'];
verifier('matelas : caractéristiques comparées', ['Fermeté', 'Épaisseur', '24 cm', '140 × 190 cm', '10 ans'].every((t) => matelas.includes(t)), true);
const ordinateur = siteDemo['produit-ordinateur-portable-s-15-6-pouces-16-go-512-go.html'];
verifier('ordinateur : mémoire et stockage', ['Mémoire vive', '16 Go', '512 Go', '15,6 pouces'].every((t) => ordinateur.includes(t)), true);
verifier('perceuse : liste des accessoires', siteDemo['produit-perceuse-visseuse-o-18-v-2-batteries.html'].includes('2 batteries, chargeur, coffret'), true);
// Même catégorie, autre type : passe après les produits du même type
const typesMelanges = [...exemple.catalogue.filter((p) => p.categorie === 'mobilier'),
  { ...exemple.catalogue.find((p) => p.id === 'N'), id: 'X', ean: '2000000001159', nom: 'Chaise X', specs: { type: 'Chaise' } }];
const resMobilier = moteur.classer(typesMelanges, exemple.revendeurs, 'polyvalent', 'mobilier');
verifier('similaires : le même type d\'abord', moteur.similaires('M', resMobilier, typesMelanges, 1).map((r) => r.id), ['N']);

console.log(`\n${reussis} test(s) réussi(s), ${rates} échec(s).`);
if (rates) throw new Error('Des tests ont échoué.');
