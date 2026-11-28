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
 * @param {object}   e.produits, e.avis, e.revendeurs, e.moment   fichiers du dossier donnees/
 * @param {object}   e.exemple        donnees-exemple.js
 * @param {object}   e.adaptateur     adaptateur-flux.js
 */
// Articles du moment (donnees/moment.json) : chaque article a une ou plusieurs versions (une par plateforme ou modèle).
function lireMoment(moment) {
  const articles = Array.isArray(moment?.articles) ? moment.articles : [];
  return articles.filter((a) => a && a.nom).map((a) => ({
    nom: String(a.nom),
    detail: a.detail ? String(a.detail) : null,
    versions: (Array.isArray(a.versions) && a.versions.length ? a.versions : [{ plateforme: null, ean: a.ean ?? null }])
      .map((v) => ({ plateforme: v?.plateforme ? String(v.plateforme) : null, ean: v?.ean ?? null })),
  }));
}

// Sans offres : l'article s'affiche avec « prix bientôt comparés » (jamais de prix inventé pour un vrai produit)
const sansOffres = (articles) => articles.map((a) => ({ nom: a.nom, detail: a.detail,
  versions: a.versions.map((v) => ({ plateforme: v.plateforme, offres: [] })) }));

function preparer({ sources, telechargements, produits, avis, revendeurs, moment, exemple, adaptateur, maintenant = new Date() }) {
  const journal = [];
  const articles = lireMoment(moment);
  const actives = sources.filter((s) => Object.prototype.hasOwnProperty.call(telechargements, s.boutique));

  if (!actives.length) {
    journal.push('Aucun flux configuré (secrets absents) : publication des données de démonstration.');
    return { demo: true, catalogue: exemple.catalogue, revendeurs: exemple.revendeurs, articlesMoment: sansOffres(articles), journal, rejets: [], avertissements: [] };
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

  // Les articles du moment sont lus en même temps que les produits suivis, puis mis à part s'ils n'en font pas partie.
  const fiches = { ...produits };
  const suivis = new Set(Object.keys(produits).map((c) => adaptateur.lireEan(c)).filter(Boolean));
  const aPart = new Set(); // codes-barres des articles du moment hors produits suivis
  for (const a of articles) {
    for (const v of a.versions) {
      v.code = v.ean ? adaptateur.lireEan(String(v.ean)) : null;
      if (v.ean && !v.code) journal.push(`Article du moment « ${a.nom} » : code-barres invalide dans donnees/moment.json.`);
      if (v.code && !suivis.has(v.code)) {
        aPart.add(v.code);
        fiches[v.code] = { nom: v.plateforme ? `${a.nom} — ${v.plateforme}` : a.nom };
      }
    }
  }

  const r = adaptateur.transformer({ sources: pretes, fiches, avis, revendeurs, maintenant });
  const sourcesRejetees = r.rejets.filter((x) => x.niveau === 'source');
  for (const x of sourcesRejetees) journal.push(`${x.ref} : flux écarté (${x.raisons.join(', ')}).`);
  if (sourcesRejetees.length === pretes.length) {
    return { erreur: 'Tous les flux ont été écartés : rien n\'est publié, le site précédent reste en ligne.', journal };
  }

  const articlesMoment = articles.map((a) => {
    const versions = a.versions.map((v) => {
      const offres = v.code ? r.offres[v.code] || [] : [];
      if (v.code && !offres.length) journal.push(`Article du moment « ${a.nom} »${v.plateforme ? ` (${v.plateforme})` : ''} : aucune offre en stock trouvée dans les flux.`);
      return { plateforme: v.plateforme, offres };
    });
    // Photo fournie par une boutique dans son flux, s'il y en a une
    const image = versions.flatMap((v) => v.offres).find((o) => o.image)?.image;
    return { nom: a.nom, detail: a.detail, ...(image ? { image } : {}), versions };
  });
  const catalogue = r.catalogue.filter((p) => !aPart.has(p.id));

  journal.push(`${catalogue.length} produit(s) avec au moins une offre, ${r.rejets.length} donnée(s) écartée(s), ${r.avertissements.length} avertissement(s).`);
  return { demo: false, catalogue, revendeurs: r.revendeurs, articlesMoment, journal, rejets: r.rejets, avertissements: r.avertissements };
}

if (typeof module !== 'undefined' && module.exports) module.exports = { preparer };
