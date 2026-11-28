'use strict';
/**
 * Cœur du bot : décide quelles données publier. Aucun accès au réseau ni au disque (testable).
 *
 * Règles :
 *  - aucun flux configuré      → données de démonstration, clairement signalées (demo: true) ;
 *  - flux configurés mais tous inutilisables → erreur : on ne publie rien, l'ancien site reste en ligne ;
 *  - sinon                      → uniquement les vraies données, même si elles sont encore incomplètes.
 */

/**
 * @param {object}   e
 * @param {object[]} e.sources        donnees/sources.json : { boutique, secret, vendeur, separateur?, colonnes?, etatSiVide? }
 * @param {object}   e.telechargements { [boutique]: { csv, collecteLe } | { erreur } } pour les flux dont le secret existe
 * @param {object}   e.produits, e.avis, e.revendeurs, e.semaine   fichiers du dossier donnees/
 * @param {object}   e.exemple        donnees-exemple.js
 * @param {object}   e.adaptateur     adaptateur-flux.js
 */
function preparer({ sources, telechargements, produits, avis, revendeurs, semaine, exemple, adaptateur, maintenant = new Date() }) {
  const journal = [];
  const actives = sources.filter((s) => Object.prototype.hasOwnProperty.call(telechargements, s.boutique));

  if (!actives.length) {
    journal.push('Aucun flux configuré (secrets absents) : publication des données de démonstration.');
    return { demo: true, catalogue: exemple.catalogue, revendeurs: exemple.revendeurs, produitSemaine: exemple.produitSemaine, journal, rejets: [], avertissements: [] };
  }

  const pretes = [];
  for (const s of actives) {
    const t = telechargements[s.boutique];
    if (t.erreur) { journal.push(`${s.boutique} : téléchargement impossible (${t.erreur}).`); continue; }
    if (s.vendeur === null || s.vendeur === undefined) {
      journal.push(`${s.boutique} : réglage « vendeur » à vérifier dans donnees/sources.json avant d'utiliser ce flux.`);
      continue;
    }
    pretes.push({ boutique: s.boutique, csv: t.csv, collecteLe: t.collecteLe, vendeur: s.vendeur,
      separateur: s.separateur, colonnes: s.colonnes, etatSiVide: s.etatSiVide });
  }
  if (!pretes.length) {
    return { erreur: 'Aucun flux utilisable : rien n\'est publié, le site précédent reste en ligne.', journal };
  }

  // Le produit de la semaine est lu en même temps que les produits suivis, puis mis à part s'il n'en fait pas partie.
  const eanSemaine = semaine?.ean ? adaptateur.lireEan(String(semaine.ean)) : null;
  if (semaine?.ean && !eanSemaine) journal.push('Produit de la semaine : code-barres invalide dans donnees/semaine.json.');
  const fiches = { ...produits };
  const semaineEstSuivi = Boolean(eanSemaine) && Object.keys(produits).some((c) => adaptateur.lireEan(c) === eanSemaine);
  if (eanSemaine && !semaineEstSuivi) fiches[eanSemaine] = { nom: semaine.nom || 'Produit de la semaine' };

  const r = adaptateur.transformer({ sources: pretes, fiches, avis, revendeurs, maintenant });
  const sourcesRejetees = r.rejets.filter((x) => x.niveau === 'source');
  for (const x of sourcesRejetees) journal.push(`${x.ref} : flux écarté (${x.raisons.join(', ')}).`);
  if (sourcesRejetees.length === pretes.length) {
    return { erreur: 'Tous les flux ont été écartés : rien n\'est publié, le site précédent reste en ligne.', journal };
  }

  let produitSemaine = null;
  if (eanSemaine) {
    const offres = r.offres[eanSemaine] || [];
    if (offres.length) produitSemaine = { nom: semaine.nom || fiches[eanSemaine]?.nom, offres };
    else journal.push('Produit de la semaine : aucune offre en stock trouvée dans les flux.');
  }
  const catalogue = semaineEstSuivi || !eanSemaine ? r.catalogue : r.catalogue.filter((p) => p.id !== eanSemaine);

  journal.push(`${catalogue.length} produit(s) avec au moins une offre, ${r.rejets.length} donnée(s) écartée(s), ${r.avertissements.length} avertissement(s).`);
  return { demo: false, catalogue, revendeurs: r.revendeurs, produitSemaine, journal, rejets: r.rejets, avertissements: r.avertissements };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { preparer };
