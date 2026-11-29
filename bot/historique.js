'use strict';
/**
 * Historique des prix : chaque jour, le bot ajoute le prix de la meilleure offre (livraison comprise)
 * de chaque produit. L'historique de la veille est relu sur le site déjà publié (historique.json),
 * puis republié avec le point du jour. Aucune donnée inventée : en démonstration, rien n'est enregistré.
 *
 * mettreAJourHistorique(ancien, catalogue, revendeurs, moteur, date) → { version, majLe, produits: { cle: [{ date, prix }] } }
 */

const JOURS_GARDES = 180;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;

// Clé d'un produit : son code-barres (stable d'un jour à l'autre), sinon son identifiant
const cleHistorique = (produit) => String(produit.ean || produit.id);

function pointsValides(liste) {
  return Array.isArray(liste)
    ? liste.filter((p) => p && JOUR.test(p.date) && typeof p.prix === 'number' && Number.isFinite(p.prix) && p.prix > 0)
      .map((p) => ({ date: p.date, prix: p.prix }))
    : [];
}

function mettreAJourHistorique(ancien, catalogue, revendeurs, moteur, date) {
  const jour = date.toISOString().slice(0, 10);
  const limite = new Date(date.getTime() - JOURS_GARDES * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const produits = {};
  const precedents = ancien && typeof ancien.produits === 'object' && ancien.produits ? ancien.produits : {};
  for (const [cle, liste] of Object.entries(precedents)) {
    const points = pointsValides(liste).filter((p) => p.date >= limite && p.date !== jour);
    if (points.length) produits[cle] = points;
  }
  for (const p of catalogue) {
    const offre = moteur.meilleureOffre(p, revendeurs);
    if (!offre) continue;
    const cle = cleHistorique(p);
    produits[cle] = [...(produits[cle] || []), { date: jour, prix: offre.prixTotal }]
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  return { version: 1, majLe: date.toISOString(), produits };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { mettreAJourHistorique, cleHistorique, JOURS_GARDES };
else globalThis.Historique = { mettreAJourHistorique, cleHistorique, JOURS_GARDES };
