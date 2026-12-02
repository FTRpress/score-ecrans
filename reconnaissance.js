'use strict';
/**
 * Reconnaît l'écran affiché grâce au code-barres (GTIN/EAN) que la page déclare.
 * Jamais d'après le titre : mieux vaut « non reconnu » qu'un mauvais écran.
 */

// Exécutée DANS la page ouverte : elle ne doit utiliser aucune variable extérieure.
// Elle renvoie uniquement les codes déclarés pour des produits.
function lireCodesPage() {
  const CHAMPS = ['gtin', 'gtin8', 'gtin12', 'gtin13', 'gtin14'];
  const LIES = ['isRelatedTo', 'isSimilarTo', 'isAccessoryOrSparePartFor']; // autres produits suggérés
  const codes = [];
  const parcourir = (noeud, profondeur) => {
    if (!noeud || typeof noeud !== 'object' || profondeur > 8) return;
    if (Array.isArray(noeud)) { noeud.forEach((n) => parcourir(n, profondeur + 1)); return; }
    const types = [].concat(noeud['@type']);
    if (types.some((t) => /(^|\/)(Product|ProductModel|ProductGroup)$/.test(t))) {
      for (const c of CHAMPS) if (noeud[c]) codes.push(String(noeud[c]));
    }
    for (const [cle, valeur] of Object.entries(noeud)) if (!LIES.includes(cle)) parcourir(valeur, profondeur + 1);
  };

  // 1. Données structurées JSON-LD
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { parcourir(JSON.parse(script.textContent), 0); } catch { /* bloc illisible : ignoré */ }
  }
  // 2. Attributs « itemprop » dans la page
  for (const e of document.querySelectorAll(CHAMPS.map((c) => `[itemprop="${c}"]`).join(','))) {
    codes.push(e.getAttribute('content') || e.textContent);
  }
  return codes.slice(0, 200);
}

// Exécutée DANS la page ouverte, comme lireCodesPage : aucune variable extérieure.
// Renvoie les disponibilités que la page déclare pour son produit (schema.org « availability » des offres),
// par exemple ['https://schema.org/OutOfStock']. Les produits suggérés à côté sont ignorés.
function lireDisponibilitePage() {
  const LIES = ['isRelatedTo', 'isSimilarTo', 'isAccessoryOrSparePartFor'];
  const valeurs = [];
  const parcourir = (noeud, profondeur) => {
    if (!noeud || typeof noeud !== 'object' || profondeur > 8) return;
    if (Array.isArray(noeud)) { noeud.forEach((n) => parcourir(n, profondeur + 1)); return; }
    const types = [].concat(noeud['@type']);
    if (types.some((t) => /(^|\/)(Offer|AggregateOffer)$/.test(t)) && noeud.availability) valeurs.push(String(noeud.availability));
    for (const [cle, valeur] of Object.entries(noeud)) if (!LIES.includes(cle)) parcourir(valeur, profondeur + 1);
  };
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { parcourir(JSON.parse(script.textContent), 0); } catch { /* bloc illisible : ignoré */ }
  }
  for (const e of document.querySelectorAll('[itemprop="availability"]')) {
    valeurs.push(e.getAttribute('href') || e.getAttribute('content') || e.textContent);
  }
  return valeurs.slice(0, 50).map((v) => String(v).slice(0, 100));
}

/**
 * Interprète les disponibilités lues sur la page.
 * @returns {'disponible'|'precommande'|'indisponible'|'inconnu'}
 * Une seule offre en stock suffit pour « disponible » : on n'annonce une rupture que si la page la déclare sans ambiguïté.
 */
function etatDisponibilite(valeurs) {
  const mots = (valeurs || []).map((v) => String(v).trim().split(/[/#:]/).pop().toLowerCase().replace(/[^a-z]/g, ''));
  if (mots.some((m) => ['instock', 'limitedavailability', 'onlineonly'].includes(m))) return 'disponible';
  if (mots.some((m) => ['preorder', 'presale', 'backorder'].includes(m))) return 'precommande';
  if (mots.some((m) => ['outofstock', 'soldout', 'discontinued', 'instoreonly'].includes(m))) return 'indisponible';
  return 'inconnu';
}

// Vérifie la clé de contrôle et complète à 14 chiffres. null si le code est invalide.
function normaliserCode(valeur) {
  const v = String(valeur ?? '').trim();
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(v) || /^0+$/.test(v)) return null;
  const complet = v.padStart(14, '0');
  let total = 0;
  for (let i = 0; i < 13; i++) total += Number(complet[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (total % 10)) % 10 === Number(complet[13]) ? complet : null;
}

/**
 * @returns {{etat: 'sans-code'|'ambigu'|'inconnu'|'trouve', produit?: object}}
 * Plusieurs codes différents (liste, variantes, suggestions) : on ne choisit pas au hasard.
 */
function reconnaitre(codesPage, catalogue) {
  const codes = [...new Set((codesPage || []).map(normaliserCode).filter(Boolean))];
  if (!codes.length) return { etat: 'sans-code' };
  if (codes.length > 1) return { etat: 'ambigu' };
  // `ean` pour les données d'exemple ; l'adaptateur met le code-barres dans `id`.
  const produit = catalogue.find((p) => normaliserCode(p.ean ?? p.id) === codes[0]);
  return produit ? { etat: 'trouve', produit } : { etat: 'inconnu' };
}

if (typeof module !== 'undefined') module.exports = { lireCodesPage, lireDisponibilitePage, etatDisponibilite, normaliserCode, reconnaitre };
