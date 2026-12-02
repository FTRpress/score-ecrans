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

// Un point : { date, prix } (meilleur prix du jour) ou { date, indispo: true } (aucune boutique suivie ne l'avait en stock)
function pointsValides(liste) {
  if (!Array.isArray(liste)) return [];
  return liste.filter((p) => p && JOUR.test(p.date) && (p.indispo === true || (typeof p.prix === 'number' && Number.isFinite(p.prix) && p.prix > 0)))
    .map((p) => (p.indispo === true ? { date: p.date, indispo: true } : { date: p.date, prix: p.prix }));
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
  const vusAujourdhui = new Set();
  for (const p of catalogue) {
    const offre = moteur.meilleureOffre(p, revendeurs);
    if (!offre) continue;
    const cle = cleHistorique(p);
    vusAujourdhui.add(cle);
    produits[cle] = [...(produits[cle] || []), { date: jour, prix: offre.prixTotal }]
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  // Produit déjà suivi mais plus aucune offre en stock aujourd'hui : on note la rupture (affichée sur la courbe)
  for (const [cle, points] of Object.entries(produits)) {
    if (vusAujourdhui.has(cle)) continue;
    if (!points.some((pt) => !pt.indispo)) { delete produits[cle]; continue; } // que des ruptures : rien à montrer
    produits[cle] = [...points, { date: jour, indispo: true }];
  }
  return { version: 1, majLe: date.toISOString(), produits };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { mettreAJourHistorique, cleHistorique, JOURS_GARDES };
else globalThis.Historique = { mettreAJourHistorique, cleHistorique, JOURS_GARDES };
