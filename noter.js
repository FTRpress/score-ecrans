'use strict';
/**
 * Ce que la bulle affiche pour une page produit : la note du produit, rien de plus.
 * (Les prix des autres boutiques restent dans la fenêtre de l'extension, ouverte par l'utilisateur.)
 *
 * @param {string[]} codes    codes-barres lus sur la page (lireCodesPage)
 * @param {{catalogue, revendeurs}} donnees
 * @param {string} usage      'polyvalent' | 'jeu' | 'bureautique' (ne compte que pour les écrans)
 * @param {{reconnaitre, classer, nomCategorie}} outils  fonctions de reconnaissance.js et moteur-score.js
 * @returns {null | {nom, note, categorie, nomCategorie, usage, confiance, criteres, mieuxNotes}}
 *   null : produit non reconnu, ou pas assez de données pour le noter (alors pas de bulle).
 */
const USAGES_BULLE = ['polyvalent', 'jeu', 'bureautique'];

function noterPage(codes, donnees, usage, outils) {
  const u = USAGES_BULLE.includes(usage) ? usage : 'polyvalent';
  const page = outils.reconnaitre(codes, donnees.catalogue);
  if (page.etat !== 'trouve') return null;

  // Chaque produit est comparé à sa catégorie
  const resultats = outils.classer(donnees.catalogue, donnees.revendeurs, u);
  const produit = resultats.find((r) => r.id === page.produit.id);
  if (!produit || !produit.complete) return null;
  const memeCategorie = resultats.filter((r) => r.categorie === produit.categorie);

  return {
    id: produit.id,
    nom: produit.nom,
    note: produit.noteGlobale,
    categorie: produit.categorie,
    nomCategorie: outils.nomCategorie(produit.categorie),
    usage: produit.usage, // null hors écrans
    confiance: produit.confiance,
    criteres: Object.fromEntries(Object.entries(produit.criteres).map(([cle, c]) => [cle, c.note])),
    mieuxNotes: memeCategorie.filter((r) => r.complete && r.noteGlobale > produit.noteGlobale).length,
  };
}

if (typeof module !== 'undefined') module.exports = { noterPage };
