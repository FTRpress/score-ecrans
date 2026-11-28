'use strict';
/**
 * Adaptateur : transforme des flux produits (CSV) au format attendu par moteur-score.js.
 * Aucune dépendance, aucun accès au réseau ni au disque : on lui donne du texte et des objets.
 *
 * Règle principale : ON N'INVENTE RIEN.
 * Une donnée absente, invalide ou sans source reste absente : le moteur affiche alors
 * « non disponible » ou une note partielle. La raison est dans `avertissements`.
 * Une offre douteuse (prix, devise, stock, état, lien ou vendeur) est écartée, dans `rejets`.
 */

// Noms de colonnes de la documentation Awin destinée aux MARCHANDS.
// À comparer avec un vrai fichier téléchargé, et à corriger via `colonnes` dans chaque source.
const COLONNES_PAR_DEFAUT = {
  ean: 'ean',
  prix: 'price',
  devise: 'currency',
  fraisLivraison: 'delivery_cost',
  delai: 'delivery_time',
  stock: 'in_stock',
  etat: 'condition',
  lien: 'deep_link',
  image: 'image_url', // facultative : photo du produit fournie par la boutique (autorisée pour les affiliés)
};

const VALEURS = {
  resolution: ['FHD', 'QHD', '4K'],
  dalle: ['TN', 'VA', 'IPS', 'OLED'],
  materiau: ['metal', 'aluminium', 'plastique'],
  reglage: ['hauteur', 'inclinaison', 'pivot', 'rotation'],
  garantie: [1, 2, 3, 5],
};

const ETATS_NEUFS = ['new', 'neuf'];

// ---------- Lecture du CSV ----------

// Lit un CSV : champs entre guillemets, guillemets doublés, retours à la ligne dans un champ.
function lireCsv(texte, separateur = ',') {
  const lignes = [];
  let ligne = [], champ = '', entreGuillemets = false;
  const t = texte.replace(/^﻿/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (entreGuillemets) {
      if (c !== '"') champ += c;
      else if (t[i + 1] === '"') { champ += '"'; i++; }
      else entreGuillemets = false;
    } else if (c === '"' && champ === '') entreGuillemets = true;
    else if (c === separateur) { ligne.push(champ); champ = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      ligne.push(champ); lignes.push(ligne); ligne = []; champ = '';
    } else champ += c;
  }
  if (entreGuillemets) throw new Error('CSV incomplet : un guillemet n\'est pas refermé.');
  if (champ !== '' || ligne.length) { ligne.push(champ); lignes.push(ligne); }
  return lignes.filter((l) => l.length > 1 || l[0] !== '');
}

// ---------- Lecture des valeurs (null = inconnu ou illisible) ----------

// Code-barres : vérifie la clé de contrôle, puis complète à 14 chiffres pour comparer.
function lireEan(valeur) {
  const v = String(valeur ?? '').trim();
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(v) || /^0+$/.test(v)) return null;
  const complet = v.padStart(14, '0');
  let total = 0;
  for (let i = 0; i < 13; i++) total += Number(complet[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (total % 10)) % 10 === Number(complet[13]) ? complet : null;
}

// Montant en euros. Les formats ambigus (« 1.299,00 », « GBP 10 ») sont refusés.
function lireMontant(valeur) {
  const m = /^(?:EUR\s*)?(\d+(?:[.,]\d{1,2})?)(?:\s*(?:EUR|€))?$/i.exec(String(valeur ?? '').trim());
  return m ? Number(m[1].replace(',', '.')) : null;
}

// « 2 jours », « 2-4 jours ouvrés », « 48h », « 1 semaine » : on garde le délai le plus long.
// Un nombre sans unité est refusé. Les jours ouvrés sont comptés comme des jours.
function lireDelaiJours(valeur) {
  const v = String(valeur ?? '').trim().toLowerCase();
  const m = /^(?:sous\s+)?(?:(\d+)\s*(?:-|à|a)\s*)?(\d+)\s*(h|heures?|j|jours?(?:\s+ouvr[ée]s)?|semaines?)$/.exec(v);
  if (!m) return null;
  const n = Number(m[2]);
  if (m[3].startsWith('h')) return Math.ceil(n / 24);
  return m[3].startsWith('s') ? n * 7 : n;
}

// ---------- Vérification des fiches, avis et revendeurs ----------

const estNombre = (x) => typeof x === 'number' && Number.isFinite(x);
const estEntier = (x) => Number.isInteger(x) && x >= 0;
const estTexte = (x) => typeof x === 'string' && x.trim() !== '';

function problemesFiche(fiche) {
  if (!fiche) return ['fiche technique absente'];
  const p = [];
  const s = fiche.specs || {};
  if (!estTexte(fiche.nom)) p.push('nom absent');
  if (!estNombre(s.taille) || s.taille <= 0) p.push('taille absente ou invalide');
  if (!VALEURS.resolution.includes(s.resolution)) p.push('résolution absente ou non gérée');
  if (!VALEURS.dalle.includes(s.dalle)) p.push('type de dalle absent ou non géré');
  if (!estNombre(s.frequence) || s.frequence <= 0) p.push('fréquence absente ou invalide');
  if (!estNombre(s.tempsReponseMs) || s.tempsReponseMs <= 0) p.push('temps de réponse absent ou invalide');
  if (!VALEURS.garantie.includes(s.garantieAns)) p.push('garantie absente ou non gérée');
  for (const partie of ['chassis', 'pied']) {
    if (!VALEURS.materiau.includes(s.materiaux?.[partie])) p.push(`matériau absent ou non géré : ${partie}`);
  }
  // Une liste vide est acceptée : elle signifie « aucun réglage », vérifié.
  if (!Array.isArray(s.reglages) || new Set(s.reglages).size !== s.reglages.length
      || !s.reglages.every((r) => VALEURS.reglage.includes(r))) p.push('réglages absents ou invalides');
  return p;
}

// Les chiffres (note, nombre, répartition) et les textes sont jugés séparément.
// Sans source indiquée, rien n'est transmis au moteur.
function filtrerAvis(avis) {
  if (!avis) return { avisUtiles: null, problemes: ['avis absents'] };
  if (!estTexte(avis.source)) return { avisUtiles: null, problemes: ['avis : source (origine autorisée) non indiquée'] };
  const problemes = [];
  const avisUtiles = { source: avis.source };
  const parEtoile = [1, 2, 3, 4, 5].map((n) => avis.repartition?.[n]);
  if (estNombre(avis.note) && avis.note >= 1 && avis.note <= 5 && estEntier(avis.nombre) && avis.nombre >= 1
      && parEtoile.every(estEntier) && parEtoile.some((n) => n > 0)) {
    Object.assign(avisUtiles, { note: avis.note, nombre: avis.nombre, repartition: avis.repartition });
  } else problemes.push('avis : note, nombre ou répartition incomplets');
  const textes = Array.isArray(avis.textes) ? avis.textes.filter(estTexte) : [];
  if (textes.length) avisUtiles.textes = textes;
  else problemes.push('avis : aucun texte');
  return { avisUtiles, problemes };
}

function problemesRevendeur(r) {
  if (!r) return ['revendeur non renseigné'];
  const p = [];
  if (!estTexte(r.source)) p.push('revendeur : source de la note non indiquée');
  if (!estNombre(r.note) || r.note < 1 || r.note > 5) p.push('revendeur : note absente ou invalide');
  if (typeof r.vendeurDirect !== 'boolean') p.push('revendeur : vente directe ou marketplace non précisé');
  if (!estEntier(r.retourJours)) p.push('revendeur : délai de retour absent');
  return p;
}

// ---------- Une ligne de flux → une offre ----------

// `source.vendeur` doit dire qui vend :
//   'direct'  : tout le flux est vendu par la boutique (à vérifier avant de l'écrire)
//   { colonne: 'nom_colonne', directs: ['Darty'] } : le flux mélange boutique et marketplace
function lireVendeur(ligne, source) {
  if (source.vendeur === 'direct') return { boutique: source.boutique, direct: true };
  const nom = (ligne[source.vendeur?.colonne] ?? '').trim();
  if (!nom) return null;
  return source.vendeur.directs.includes(nom)
    ? { boutique: source.boutique, direct: true }
    : { boutique: `${source.boutique} (marketplace : ${nom})`, direct: false };
}

function lireOffre(ligne, source, colonnes) {
  const raisons = [];
  const v = (cle) => (ligne[colonnes[cle]] ?? '').trim();

  const prix = lireMontant(v('prix'));
  if (prix === null || prix <= 0) raisons.push('prix absent ou illisible');
  if (v('devise').toUpperCase() !== 'EUR') raisons.push('devise absente ou différente de EUR');
  const fraisLivraison = lireMontant(v('fraisLivraison'));
  const delaiJours = lireDelaiJours(v('delai'));
  const manques = [];
  if (fraisLivraison === null) manques.push('frais de livraison inconnus');
  if (delaiJours === null) manques.push('délai de livraison inconnu ou illisible');
  // D'après la documentation Awin, 1 = en stock ; 0 ou vide = pas en stock.
  if (v('stock') !== '1') raisons.push('pas en stock (ou stock non indiqué)');
  const etat = (v('etat') || source.etatSiVide || '').toLowerCase();
  if (!ETATS_NEUFS.includes(etat)) raisons.push('produit non neuf ou état inconnu');
  if (!/^https:\/\/\S+$/.test(v('lien'))) raisons.push('lien https absent');
  const vendeur = lireVendeur(ligne, source);
  if (!vendeur) raisons.push('vendeur impossible à identifier');

  if (raisons.length) return { raisons };
  return {
    raisons,
    manques,
    direct: vendeur.direct,
    offre: { boutique: vendeur.boutique, prix, livraison: { prix: fraisLivraison, delaiJours }, lien: v('lien'),
      ...(/^https:\/\/[^\s"'<>]+$/.test(v('image')) ? { image: v('image') } : {}) },
  };
}

// ---------- Fonction principale ----------

/**
 * @param {object}   entree
 * @param {object[]} entree.sources     { boutique, csv, collecteLe, vendeur, separateur?, colonnes?, etatSiVide? }
 * @param {object}   entree.fiches      { codeBarres: { nom, categorie?, specs? } } : seuls ces produits sont lus (specs : écrans)
 * @param {object}   entree.avis        { codeBarres: { source, note, nombre, repartition, textes } }
 * @param {object}   entree.revendeurs  { nomBoutique: { source, note, vendeurDirect, retourJours } }
 * @param {Date}     [entree.maintenant]
 * @param {number}   [entree.ageMaxHeures] 24 par défaut : à ajuster selon les règles de chaque programme
 * @returns {{catalogue: object[], revendeurs: object, offres: object, rejets: object[], avertissements: object[]}}
 *   catalogue + revendeurs : à donner à classer()
 *   offres : toutes les offres valides par code-barres
 *   rejets : données écartées ; avertissements : données manquantes pour une note complète
 */
function transformer({ sources, fiches = {}, avis = {}, revendeurs = {}, maintenant = new Date(), ageMaxHeures = 24 }) {
  const rejets = [];
  const avertissements = [];
  const offres = {};

  // Les codes-barres des fiches et des avis sont mis au même format que ceux des flux.
  const indexer = (table, nom) => {
    const index = new Map();
    for (const [code, valeur] of Object.entries(table)) {
      const ean = lireEan(code);
      if (!ean || index.has(ean)) rejets.push({ niveau: nom, ref: code, raisons: [ean ? 'code-barres en double' : 'code-barres invalide'] });
      else index.set(ean, valeur);
    }
    return index;
  };
  const indexFiches = indexer(fiches, 'fiche');
  const indexAvis = indexer(avis, 'avis');

  for (const source of sources) {
    const rejeterSource = (raison) => rejets.push({ niveau: 'source', ref: source.boutique, raisons: [raison] });
    const age = (maintenant - new Date(source.collecteLe)) / 3600000;
    if (!(age >= 0 && age <= ageMaxHeures)) { rejeterSource('date de collecte absente, future ou trop ancienne'); continue; }
    if (source.vendeur !== 'direct' && !(source.vendeur?.colonne && Array.isArray(source.vendeur.directs))) {
      rejeterSource('réglage « vendeur » absent'); continue;
    }

    let lignes;
    try { lignes = lireCsv(source.csv, source.separateur); } catch (e) { rejeterSource(e.message); continue; }
    const entetes = (lignes[0] || []).map((e) => e.trim());
    const colonnes = { ...COLONNES_PAR_DEFAUT, ...source.colonnes };
    const facultatives = ['fraisLivraison', 'delai', 'image', ...(source.etatSiVide ? ['etat'] : [])];
    const requises = Object.keys(colonnes).filter((c) => !facultatives.includes(c)).map((c) => colonnes[c]);
    if (source.vendeur !== 'direct') requises.push(source.vendeur.colonne);
    const manquantes = requises.filter((c) => !entetes.includes(c));
    if (manquantes.length) { rejeterSource(`colonnes absentes du flux : ${manquantes.join(', ')}`); continue; }
    for (const c of ['fraisLivraison', 'delai']) {
      if (!entetes.includes(colonnes[c])) avertissements.push({ niveau: 'source', ref: source.boutique, raisons: [`colonne absente du flux : ${colonnes[c]}`] });
    }

    lignes.slice(1).forEach((champs, i) => {
      const ref = `${source.boutique}, enregistrement ${i + 2}`;
      if (champs.length !== entetes.length) { rejets.push({ niveau: 'offre', ref, raisons: ['nombre de colonnes incorrect'] }); return; }
      const ligne = Object.fromEntries(entetes.map((e, j) => [e, champs[j]]));
      const ean = lireEan(ligne[colonnes.ean]);
      if (!ean) { rejets.push({ niveau: 'offre', ref, raisons: ['code-barres absent ou invalide'] }); return; }
      if (!indexFiches.has(ean)) return; // pas un produit suivi : ignoré sans bruit

      const { offre, direct, raisons, manques } = lireOffre(ligne, source, colonnes);
      if (raisons.length) { rejets.push({ niveau: 'offre', ref, ean, raisons }); return; }
      offre.collecteLe = source.collecteLe;
      const liste = (offres[ean] ??= []);
      // Une seule offre par boutique : d'abord celle aux frais connus, puis la moins chère.
      const inconnu = (o) => (o.livraison.prix === null ? 1 : 0);
      const total = (o) => o.prix + (o.livraison.prix ?? 0);
      const deja = liste.findIndex((x) => x.offre.boutique === offre.boutique);
      const nouvelle = { offre, direct, manques };
      if (deja === -1) liste.push(nouvelle);
      else if ((inconnu(offre) - inconnu(liste[deja].offre) || total(offre) - total(liste[deja].offre)) < 0) liste[deja] = nouvelle;
    });
  }

  const catalogue = [];
  const revendeursUtiles = new Map();
  for (const [ean, fiche] of indexFiches) {
    const liste = offres[ean] || [];
    if (!estTexte(fiche?.nom) || !liste.length) {
      rejets.push({ niveau: 'produit', ref: fiche?.nom || ean, ean, raisons: [liste.length ? 'nom absent' : 'aucune offre exploitable'] });
      continue;
    }
    const avertir = (niveau, ref, raisons) => { if (raisons.length) avertissements.push({ niveau, ref, ean, raisons }); };
    const categorie = typeof fiche.categorie === 'string' && fiche.categorie.trim() ? fiche.categorie.trim() : null;
    // Seuls les écrans ont une fiche technique utilisée par la note ; les autres produits n'ont besoin que d'un nom.
    if (!categorie || categorie === 'ecran') avertir('fiche', fiche.nom, problemesFiche(fiche));

    for (const { offre, direct, manques } of liste) {
      avertir('offre', offre.boutique, manques);
      const r = Object.prototype.hasOwnProperty.call(revendeurs, offre.boutique) ? revendeurs[offre.boutique] : undefined;
      const p = problemesRevendeur(r);
      if (!p.length && r.vendeurDirect !== direct) p.push('revendeur : « vendeurDirect » contredit le flux');
      if (p.length) avertir('revendeur', offre.boutique, p);
      else revendeursUtiles.set(offre.boutique, r);
    }

    const { avisUtiles, problemes } = filtrerAvis(indexAvis.get(ean));
    avertir('avis', fiche.nom, problemes);

    const produit = { id: ean, nom: fiche.nom, specs: fiche.specs || {}, offres: liste.map((x) => x.offre) };
    if (categorie) produit.categorie = categorie;
    const image = liste.find((x) => x.offre.image)?.offre.image;
    if (image) produit.image = image; // photo de la première boutique qui en fournit une
    if (avisUtiles) produit.avis = avisUtiles;
    catalogue.push(produit);
  }

  return {
    catalogue,
    revendeurs: Object.fromEntries(revendeursUtiles),
    offres: Object.fromEntries(Object.entries(offres).map(([ean, l]) => [ean, l.map((x) => x.offre)])),
    rejets,
    avertissements,
  };
}

module.exports = { transformer, lireCsv, lireEan, lireMontant, lireDelaiJours, COLONNES_PAR_DEFAUT };
