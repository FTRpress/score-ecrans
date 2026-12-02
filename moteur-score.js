'use strict';
/**
 * Moteur de score produit — tous les produits, avec une note plus détaillée pour les écrans PC
 *
 * Critères notés sur 10, puis une note globale :
 *   - prix       : écrans → prix comparé aux écrans aux caractéristiques proches ;
 *                  autres produits → meilleur prix comparé aux autres boutiques qui vendent le même produit
 *   - avis       : note moyenne corrigée selon le nombre d'avis + part d'avis 1 étoile
 *   - qualite    : écrans seulement : matériaux, dalle, réglages, garantie, performances, ressenti
 *                  des acheteurs, puis comparaison avec la qualité attendue à ce prix
 *   - livraison  : frais de livraison, délai, avis qui parlent de la livraison
 *   - fiabilite  : pannes signalées dans les avis (expérience des anciens acheteurs)
 *                  + fiabilité du site revendeur
 *
 * Chaque produit a une catégorie (`categorie`, « ecran » par défaut). Les autres catégories
 * sont notées sur 4 critères : la qualité technique demande une fiche propre à chaque catégorie.
 *
 * Données manquantes : le critère vaut null (« non disponible ») ou est marqué
 * `partiel`. La note globale n'est donnée que si tous les critères de la catégorie sont complets.
 *
 * Aucune dépendance : fonctionne dans Node.js et dans une extension Chrome.
 * L'analyse des textes d'avis se fait ici par mots-clés ; elle pourra être
 * remplacée plus tard par une IA, sans changer le reste du moteur.
 */

// ---------- Réglages ----------

const POIDS_PAR_USAGE = {
  polyvalent:  { prix: 0.25, avis: 0.25, qualite: 0.20, livraison: 0.10, fiabilite: 0.20 },
  jeu:         { prix: 0.20, avis: 0.20, qualite: 0.35, livraison: 0.05, fiabilite: 0.20 },
  bureautique: { prix: 0.30, avis: 0.20, qualite: 0.15, livraison: 0.15, fiabilite: 0.20 },
};

// Tous les produits autres que les écrans : pas d'usage, pas de critère qualité
const POIDS_GENERIQUE = { prix: 0.30, avis: 0.35, livraison: 0.15, fiabilite: 0.20 };

// Catégories connues (nom affiché). Une catégorie absente de cette liste reste acceptée, affichée telle quelle.
const CATEGORIES = {
  ecran: 'Écrans PC',
  tv: 'Télévisions',
  informatique: 'Informatique',
  telephonie: 'Téléphonie',
  audio: 'Audio',
  'jeu-video': 'Jeux vidéo',
  console: 'Consoles',
  electromenager: 'Électroménager',
  mobilier: 'Mobilier et literie',
  bricolage: 'Bricolage et jardin',
  sport: 'Équipement sportif',
  maison: 'Maison',
  photo: 'Photo et vidéo',
  musique: 'Instruments de musique',
  outdoor: 'Camping et randonnée',
  mode: 'Mode et vêtements',
  chaussures: 'Chaussures et maroquinerie',
  beaute: 'Beauté et parfums',
  bijoux: 'Bijoux et montres',
  alimentation: 'Alimentation et épicerie',
  sante: 'Santé et bien-être',
  puericulture: 'Puériculture',
  jouets: 'Jouets et jeux',
  'loisirs-creatifs': 'Loisirs créatifs et collection',
  livres: 'Livres et papeterie',
  animalerie: 'Animalerie',
  auto: 'Auto et moto',
};

// Familles de catégories, pour la page « Toutes les catégories » (ordre d'affichage)
const FAMILLES = [
  ['High-tech', ['ecran', 'tv', 'informatique', 'telephonie', 'audio', 'photo']],
  ['Jeux et loisirs', ['jeu-video', 'console', 'jouets', 'loisirs-creatifs', 'musique', 'livres']],
  ['Maison', ['electromenager', 'mobilier', 'maison', 'bricolage']],
  ['Mode et beauté', ['mode', 'chaussures', 'beaute', 'bijoux']],
  ['Sport et plein air', ['sport', 'outdoor']],
  ['Famille, santé et animaux', ['puericulture', 'sante', 'animalerie', 'alimentation']],
  ['Auto et moto', ['auto']],
];

// Caractéristiques comparées sur le site, par catégorie : [clé dans `specs`, nom affiché, unité].
// Elles ne changent pas la note (sauf pour les écrans) : elles servent à comparer des produits proches.
// Les écrans ont leur propre liste (taille, dalle…), utilisée aussi pour la note qualité.
const CARACTERISTIQUES = {
  electromenager: [['marque', 'Marque'], ['type', 'Type'], ['puissanceW', 'Puissance', 'W'], ['capaciteL', 'Capacité', 'L'],
    ['autonomieMin', 'Autonomie', 'min'], ['classeEnergie', 'Classe énergétique'], ['bruitDb', 'Niveau sonore', 'dB'],
    ['dimensionsCm', 'Dimensions', 'cm'], ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  mobilier: [['marque', 'Marque'], ['type', 'Type'], ['matiere', 'Matière'], ['dimensionsCm', 'Dimensions', 'cm'],
    ['fermete', 'Fermeté'], ['epaisseurCm', 'Épaisseur', 'cm'], ['couleur', 'Couleur'], ['poidsKg', 'Poids', 'kg'],
    ['montage', 'Montage à faire'], ['garantieAns', 'Garantie', 'an']],
  bricolage: [['marque', 'Marque'], ['type', 'Type'], ['alimentation', 'Alimentation'], ['tensionV', 'Tension', 'V'],
    ['puissanceW', 'Puissance', 'W'], ['batterieAh', 'Batterie', 'Ah'], ['autonomieMin', 'Autonomie', 'min'],
    ['accessoires', 'Fourni avec'], ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  sport: [['marque', 'Marque'], ['type', 'Type'], ['niveau', 'Niveau'], ['resistance', 'Résistance'], ['programmes', 'Programmes'],
    ['poidsMaxKg', 'Poids maximal de l\'utilisateur', 'kg'], ['dimensionsCm', 'Dimensions', 'cm'], ['poidsKg', 'Poids', 'kg'],
    ['garantieAns', 'Garantie', 'an']],
  informatique: [['marque', 'Marque'], ['type', 'Type'], ['processeur', 'Processeur'], ['memoireGo', 'Mémoire vive', 'Go'],
    ['stockageGo', 'Stockage', 'Go'], ['ecranPouces', 'Écran', 'pouces'], ['autonomieH', 'Autonomie', 'h'], ['systeme', 'Système'],
    ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  photo: [['marque', 'Marque'], ['type', 'Type'], ['capteurMpx', 'Capteur', 'Mpx'], ['video', 'Vidéo'], ['zoom', 'Zoom'],
    ['stabilisation', 'Stabilisation'], ['autonomieVues', 'Autonomie', 'photos'], ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  musique: [['marque', 'Marque'], ['type', 'Type'], ['niveau', 'Niveau'], ['matiere', 'Matière'], ['touchesOuCordes', 'Touches ou cordes'],
    ['accessoires', 'Fourni avec'], ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  outdoor: [['marque', 'Marque'], ['type', 'Type'], ['places', 'Places'], ['saison', 'Saison'], ['impermeabiliteMm', 'Imperméabilité', 'mm'],
    ['temperatureConfortC', 'Température de confort', '°C'], ['dimensionsCm', 'Dimensions', 'cm'], ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  mode: [['marque', 'Marque'], ['type', 'Type'], ['matiere', 'Matière'], ['coupe', 'Coupe'], ['tailles', 'Tailles'], ['couleur', 'Couleur'],
    ['entretien', 'Entretien'], ['origine', 'Fabrication']],
  chaussures: [['marque', 'Marque'], ['type', 'Type'], ['matiere', 'Matière'], ['semelle', 'Semelle'], ['pointures', 'Pointures'],
    ['couleur', 'Couleur'], ['impermeable', 'Imperméable'], ['origine', 'Fabrication']],
  beaute: [['marque', 'Marque'], ['type', 'Type'], ['contenanceMl', 'Contenance', 'ml'], ['typePeau', 'Pour'], ['composition', 'Composition'],
    ['parfum', 'Parfum'], ['origine', 'Fabrication']],
  bijoux: [['marque', 'Marque'], ['type', 'Type'], ['matiere', 'Matière'], ['pierre', 'Pierre'], ['mouvement', 'Mouvement'],
    ['etancheiteM', 'Étanchéité', 'm'], ['dimensionsCm', 'Dimensions', 'cm'], ['garantieAns', 'Garantie', 'an']],
  alimentation: [['marque', 'Marque'], ['type', 'Type'], ['poidsNetG', 'Poids net', 'g'], ['label', 'Label'], ['origine', 'Origine'],
    ['conservation', 'Conservation'], ['nutriscore', 'Nutri-Score']],
  sante: [['marque', 'Marque'], ['type', 'Type'], ['usage', 'Usage'], ['certification', 'Certification'], ['alimentation', 'Alimentation'],
    ['contenance', 'Contenance'], ['garantieAns', 'Garantie', 'an']],
  puericulture: [['marque', 'Marque'], ['type', 'Type'], ['ageMois', 'Âge', 'mois'], ['poidsMaxKg', 'Poids maximal de l\'enfant', 'kg'],
    ['norme', 'Norme'], ['pliage', 'Pliage'], ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']],
  jouets: [['marque', 'Marque'], ['type', 'Type'], ['ageMin', 'Âge minimum', 'ans'], ['joueurs', 'Joueurs'], ['pieces', 'Pièces'],
    ['piles', 'Piles'], ['dimensionsCm', 'Dimensions', 'cm'], ['garantieAns', 'Garantie', 'an']],
  'loisirs-creatifs': [['marque', 'Marque'], ['type', 'Type'], ['contenu', 'Contenu'], ['ageMin', 'Âge minimum', 'ans'], ['niveau', 'Niveau'],
    ['dimensionsCm', 'Dimensions', 'cm']],
  livres: [['marque', 'Éditeur'], ['type', 'Type'], ['auteur', 'Auteur'], ['pages', 'Pages'], ['format', 'Format'], ['langue', 'Langue'],
    ['parution', 'Parution']],
  animalerie: [['marque', 'Marque'], ['type', 'Type'], ['animal', 'Pour'], ['age', 'Âge'], ['poidsNetKg', 'Poids net', 'kg'],
    ['composition', 'Composition'], ['origine', 'Fabrication']],
  auto: [['marque', 'Marque'], ['type', 'Type'], ['compatibilite', 'Compatibilité'], ['dimensions', 'Dimensions'], ['norme', 'Norme'],
    ['saison', 'Saison'], ['garantieAns', 'Garantie', 'an']],
};
// Toutes les autres catégories (audio, jeux vidéo…)
const CARACTERISTIQUES_COMMUNES = [['marque', 'Marque'], ['type', 'Type'], ['couleur', 'Couleur'], ['dimensionsCm', 'Dimensions', 'cm'],
  ['poidsKg', 'Poids', 'kg'], ['garantieAns', 'Garantie', 'an']];
const caracteristiquesDe = (categorie) => CARACTERISTIQUES[categorie] ?? CARACTERISTIQUES_COMMUNES;
const CATEGORIE_DEFAUT = 'ecran'; // les premières fiches (écrans) n'indiquaient pas de catégorie
const categorieDe = (produit) => (typeof produit?.categorie === 'string' && produit.categorie.trim()) || CATEGORIE_DEFAUT;
const nomCategorie = (id) => CATEGORIES[id] ?? id;
const avecQualite = (categorie) => categorie === 'ecran';

// Poids des éléments de la note qualité selon l'usage
const POIDS_QUALITE = {
  polyvalent:  { materiaux: 0.25, dalle: 0.20, ergonomie: 0.15, garantie: 0.10, performances: 0.15, ressenti: 0.15 },
  jeu:         { materiaux: 0.15, dalle: 0.20, ergonomie: 0.10, garantie: 0.10, performances: 0.35, ressenti: 0.10 },
  bureautique: { materiaux: 0.25, dalle: 0.25, ergonomie: 0.25, garantie: 0.15, performances: 0.00, ressenti: 0.10 },
};

// Mots-clés (sans accents : les textes sont normalisés avant analyse)
const LEXIQUE = {
  livraison: ['livraison', 'livre', 'livree', 'colis', 'carton', 'emballage', 'emballe', 'transporteur', 'recu', 'delai'],
  livraisonPositif: ['rapide', 'rapidement', 'en avance', 'bien emballe', 'soigne', 'soignee', 'dans les temps', 'rien a dire', 'intact'],
  livraisonNegatif: ['retard', 'abime', 'casse', 'endommage', 'perdu', 'jamais recu', 'mal emballe', 'lente', 'injoignable'],
  panne: ['panne', 'pixel mort', 'pixels morts', "ne s'allume plus", 'ecran noir', 'clignote', 'scintille', 'defectueux', 'hs', 'grille', "plus d'image", 'renvoye',
    'ne fonctionne plus', 'ne marche plus', 'tombe en panne', 'casse au bout', 'rendu l\'ame', 'batterie morte'],
  longTermePositif: ['toujours parfait', 'toujours parfaitement', 'aucun souci', 'aucun probleme', 'fonctionne toujours'],
  qualitePositif: ['solide', 'robuste', 'stable', 'finition', 'haut de gamme', 'qualite est la'],
  qualiteNegatif: ['bancal', 'fragile', 'cheap', 'bouge', 'bas de gamme', 'ternes'],
};

const NOTE_MATERIAU = { metal: 10, aluminium: 9, plastique: 5 };
const NOTE_DALLE = { OLED: 10, IPS: 8, VA: 6.5, TN: 4 };
const NOTE_GARANTIE = { 1: 4, 2: 6, 3: 9, 5: 10 };
const FACTEUR_RESOLUTION = { FHD: 1, QHD: 1.5, '4K': 2.2 };
const FACTEUR_DALLE = { TN: 0.9, VA: 1.0, IPS: 1.1, OLED: 2.0 };

// Les trois niveaux de notation, affichés partout avec la même couleur (vert, orange, rouge).
// bulle.js reprend les mêmes seuils (elle ne charge pas ce fichier).
const NIVEAUX = [
  { id: 'bon', min: 8, titre: 'Excellent produit', phrase: 'Très bon choix face aux alternatives.' },
  { id: 'moyen', min: 6, titre: 'Bon produit', phrase: 'Intéressant, mais il existe mieux.' },
  { id: 'faible', min: 0, titre: 'Pas le meilleur choix', phrase: 'Des alternatives plus intéressantes existent.' },
];
const niveauNote = (note) => NIVEAUX.find((n) => note >= n.min) ?? NIVEAUX[NIVEAUX.length - 1];

const NOTE_MIN_REVENDEUR = 3.5; // en dessous, l'offre n'est retenue que s'il n'y en a pas d'autre

// ---------- Outils ----------

const borner = (x, min = 0, max = 10) => Math.min(max, Math.max(min, x));
const arrondir = (x) => Math.round(x * 10) / 10;
const somme = (t) => t.reduce((a, b) => a + b, 0);
const centimes = (x) => Math.round(x * 100) / 100; // 64,99 + 4,99 = 69,98 et non 69,97999…
// Montant à la française pour les explications : 69,98 et 249
const montant = (x) => centimes(x).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(centimes(x)) ? 0 : 2, maximumFractionDigits: 2 });

function mediane(valeurs) {
  const t = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
}

// Régression linéaire simple : y = a + b·x
function regression(xs, ys) {
  const mx = somme(xs) / xs.length;
  const my = somme(ys) / ys.length;
  let num = 0, den = 0;
  xs.forEach((x, i) => { num += (x - mx) * (ys[i] - my); den += (x - mx) ** 2; });
  const b = den === 0 ? 0 : num / den;
  return { a: my - b * mx, b };
}

function normaliser(texte) {
  return texte.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/’/g, "'");
}

const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NEGATION = /(aucun|aucune|pas de|pas d'|sans|zero|jamais de)\s*$/;

// Compte les mots-clés trouvés dans un texte, en ignorant les formes niées
// (« aucun pixel mort », « pas de retard »).
function compter(texte, mots) {
  let n = 0;
  for (const mot of mots) {
    const re = new RegExp(`(^|[^a-z])${echapper(mot)}(?=$|[^a-z])`, 'g');
    let m;
    while ((m = re.exec(texte)) !== null) {
      const debut = m.index + m[1].length;
      const avant = texte.slice(Math.max(0, debut - 15), debut);
      if (!NEGATION.test(avant)) n++;
    }
  }
  return n;
}

const morceaux = (texte) => normaliser(texte).split(/[.!?;]+/).map((s) => s.trim()).filter(Boolean);

function niveauConfiance(n, seuils) {
  if (n >= seuils[1]) return 'élevée';
  if (n >= seuils[0]) return 'moyenne';
  return 'faible';
}

// ---------- Données disponibles ? ----------
// Règle : une donnée absente ou invalide n'est jamais remplacée par une valeur supposée.

const estNombre = (x) => typeof x === 'number' && Number.isFinite(x);
const estPositif = (x) => estNombre(x) && x > 0;
const estPositifOuNul = (x) => estNombre(x) && x >= 0;
const estDans = (table, cle) => Object.prototype.hasOwnProperty.call(table, cle);

const textesAvis = (p) => (Array.isArray(p.avis?.textes)
  ? p.avis.textes.filter((t) => typeof t === 'string' && t.trim() !== '')
  : []);

function chiffresAvisValides(a) {
  if (!a || !estNombre(a.note) || a.note < 1 || a.note > 5) return false;
  if (!Number.isInteger(a.nombre) || a.nombre < 1) return false;
  const parEtoile = [1, 2, 3, 4, 5].map((n) => a.repartition?.[n]);
  return parEtoile.every(estPositifOuNul) && somme(parEtoile) > 0;
}

const specsPrixValides = (s) => Boolean(s) && estDans(FACTEUR_RESOLUTION, s.resolution)
  && estDans(FACTEUR_DALLE, s.dalle) && estPositif(s.frequence) && estPositif(s.taille);

const specsQualiteValides = (s) => Boolean(s)
  && estDans(NOTE_MATERIAU, s.materiaux?.chassis) && estDans(NOTE_MATERIAU, s.materiaux?.pied)
  && estDans(NOTE_DALLE, s.dalle) && Array.isArray(s.reglages) && estDans(NOTE_GARANTIE, s.garantieAns)
  && estPositif(s.tempsReponseMs) && estPositif(s.frequence);

function revendeurValide(revendeurs, boutique) {
  if (!estDans(revendeurs, boutique)) return null;
  const r = revendeurs[boutique];
  return r && estNombre(r.note) && r.note >= 1 && r.note <= 5
    && typeof r.vendeurDirect === 'boolean' && estPositifOuNul(r.retourJours) ? r : null;
}

// Critère impossible à calculer
const indisponible = (raison, details = []) => ({ note: null, confiance: null, details: [`Non disponible : ${raison}.`, ...details] });

// ---------- Offres ----------

// Meilleure offre = prix total le plus bas, chez un revendeur fiable si possible.
// Les offres aux frais de livraison inconnus ne sont pas comparables. null s'il n'en reste aucune.
function meilleureOffre(produit, revendeurs) {
  const offres = (produit.offres || [])
    .filter((o) => estPositif(o.prix) && estPositifOuNul(o.livraison?.prix))
    .map((o) => ({ ...o, prixTotal: centimes(o.prix + o.livraison.prix) }));
  if (!offres.length) return null;
  const fiables = offres.filter((o) => (revendeurs[o.boutique]?.note ?? 0) >= NOTE_MIN_REVENDEUR);
  const candidates = fiables.length ? fiables : offres;
  return candidates.reduce((best, o) => (o.prixTotal < best.prixTotal ? o : best));
}

// ---------- 1. Prix ----------

// Indice technique : permet de comparer le prix d'écrans différents
function pointsTechniques(s) {
  const freq = 1 + Math.max(0, s.frequence - 60) / 300;
  const taille = 1 + Math.max(0, s.taille - 24) * 0.04;
  return FACTEUR_RESOLUTION[s.resolution] * FACTEUR_DALLE[s.dalle] * freq * taille;
}

function scorePrix(produit, catalogue, revendeurs) {
  const offre = meilleureOffre(produit, revendeurs);
  if (!offre) return indisponible('aucune offre avec un prix et des frais de livraison connus');
  const meilleure = `Meilleure offre : ${montant(offre.prixTotal)} € livraison comprise chez ${offre.boutique}.`;
  if (!specsPrixValides(produit.specs)) return indisponible('caractéristiques insuffisantes pour comparer le prix', [meilleure]);

  const prixParPoint = (p) => meilleureOffre(p, revendeurs).prixTotal / pointsTechniques(p.specs);
  const comparables = catalogue.filter((p) => specsPrixValides(p.specs) && meilleureOffre(p, revendeurs));
  if (comparables.length < 2) return indisponible('pas assez d\'écrans pour comparer le prix', [meilleure]);
  const reference = mediane(comparables.map(prixParPoint));
  const ecart = prixParPoint(produit) / reference;
  const note = borner(5 + (1 - ecart) * 15);

  const autres = produit.offres
    .filter((o) => o.boutique !== offre.boutique && estPositif(o.prix))
    .map((o) => (estPositifOuNul(o.livraison?.prix)
      ? `${montant(o.prix + o.livraison.prix)} € chez ${o.boutique}`
      : `${montant(o.prix)} € chez ${o.boutique} (frais de livraison inconnus)`));
  const pct = Math.round((ecart - 1) * 100);
  return {
    note: arrondir(note),
    confiance: niveauConfiance(comparables.length, [5, 20]),
    details: [
      meilleure,
      autres.length ? `Autres offres : ${autres.join(', ')}.` : 'Aucune autre offre trouvée.',
      pct === 0
        ? 'Prix dans la moyenne des écrans aux caractéristiques comparables.'
        : `${Math.abs(pct)} % ${pct < 0 ? 'moins cher' : 'plus cher'} que les écrans aux caractéristiques comparables.`,
    ],
  };
}

// Autres produits : on ne peut pas comparer un aspirateur à un casque. Le meilleur prix est donc
// comparé au prix médian des AUTRES boutiques qui vendent ce produit (il en faut au moins une).
// Même prix partout : 6/10. Chaque % d'économie ajoute 0,3 point.
function scorePrixGenerique(produit, revendeurs) {
  const offre = meilleureOffre(produit, revendeurs);
  if (!offre) return indisponible('aucune offre avec un prix et des frais de livraison connus');
  const meilleure = `Meilleure offre : ${montant(offre.prixTotal)} € livraison comprise chez ${offre.boutique}.`;
  const autres = (produit.offres || [])
    .filter((o) => o.boutique !== offre.boutique && estPositif(o.prix) && estPositifOuNul(o.livraison?.prix))
    .map((o) => centimes(o.prix + o.livraison.prix));
  if (!autres.length) return indisponible('une seule boutique suivie vend ce produit : impossible de comparer le prix', [meilleure]);

  const reference = mediane(autres);
  const ecart = offre.prixTotal / reference;
  const pct = Math.round((1 - ecart) * 100);
  const nb = autres.length;
  return {
    note: arrondir(borner(6 + (1 - ecart) * 30)),
    confiance: niveauConfiance(nb, [2, 4]),
    details: [
      meilleure,
      pct > 0
        ? `${pct} % moins cher que ${nb > 1 ? `le prix médian des ${nb} autres boutiques suivies` : 'l\'autre boutique suivie'}.`
        : pct < 0
          ? `${-pct} % plus cher que ${nb > 1 ? `le prix médian des ${nb} autres boutiques suivies` : 'l\'autre boutique suivie'} (vendeurs moins fiables écartés).`
          : `Même prix que ${nb > 1 ? `les ${nb} autres boutiques suivies` : 'l\'autre boutique suivie'}.`,
    ],
  };
}

// ---------- 2. Avis ----------

function scoreAvis(produit, catalogue) {
  if (!chiffresAvisValides(produit.avis)) return indisponible('note, nombre ou répartition des avis manquants');
  const { note, nombre, repartition } = produit.avis;
  // Moyenne de la même catégorie : un 4,2/5 n'a pas le même sens pour un jeu et pour un aspirateur
  const avecAvis = catalogue.filter((p) => chiffresAvisValides(p.avis) && categorieDe(p) === categorieDe(produit));
  const reference = avecAvis.length ? avecAvis : [produit];
  const moyenneCategorie = somme(reference.map((p) => p.avis.note * p.avis.nombre)) / somme(reference.map((p) => p.avis.nombre));
  const C = 30; // poids de la moyenne de la catégorie : évite qu'un 5/5 sur 3 avis batte un 4,6/5 sur 1 000 avis
  const corrigee = (C * moyenneCategorie + nombre * note) / (C + nombre);
  let sur10 = ((corrigee - 1) / 4) * 10;

  const total = somme(Object.values(repartition));
  const part1 = repartition[1] / total;
  if (part1 > 0.05) sur10 -= (part1 - 0.05) * 20;

  const details = [`${note}/5 sur ${nombre} avis.`];
  if (nombre < 100) details.push(`Peu d'avis : note ramenée vers la moyenne de la catégorie (${corrigee.toFixed(2)}/5).`);
  details.push(`${Math.round(part1 * 100)} % d'avis à 1 étoile${part1 > 0.05 ? ' : pénalité appliquée.' : '.'}`);
  return { note: arrondir(borner(sur10)), confiance: niveauConfiance(nombre, [30, 100]), details };
}

// ---------- 3. Qualité et matériaux ----------

function elementsQualite(produit) {
  const s = produit.specs;
  const materiaux = (NOTE_MATERIAU[s.materiaux.chassis] + NOTE_MATERIAU[s.materiaux.pied]) / 2;
  const dalle = NOTE_DALLE[s.dalle];
  const ergonomie = (s.reglages.length / 4) * 10;
  const garantie = NOTE_GARANTIE[s.garantieAns];
  const reactivite = s.tempsReponseMs <= 1 ? 10 : s.tempsReponseMs <= 4 ? 7 : 4;
  const fluidite = s.frequence >= 240 ? 10 : s.frequence >= 144 ? 8.5 : s.frequence >= 100 ? 6.5 : s.frequence >= 75 ? 5 : 4;
  const performances = (reactivite + fluidite) / 2;

  const textes = textesAvis(produit).map(normaliser);
  const pos = somme(textes.map((t) => compter(t, LEXIQUE.qualitePositif)));
  const neg = somme(textes.map((t) => compter(t, LEXIQUE.qualiteNegatif)));
  const ressenti = textes.length ? borner(5 + (pos - neg) * 1.5) : null;

  return { materiaux, dalle, ergonomie, garantie, performances, ressenti, pos, neg };
}

// Sans le ressenti des acheteurs, les autres poids sont ramenés à un total de 100 %.
function indiceQualite(produit, usage, avecRessenti) {
  const e = elementsQualite(produit);
  const p = POIDS_QUALITE[usage];
  const cles = Object.keys(p).filter((k) => avecRessenti || k !== 'ressenti');
  const total = somme(cles.map((k) => p[k] * e[k]));
  return avecRessenti ? total : total / somme(cles.map((k) => p[k]));
}

function scoreQualite(produit, catalogue, revendeurs, usage) {
  if (!specsQualiteValides(produit.specs)) return indisponible('fiche technique incomplète');
  const e = elementsQualite(produit);
  const avecRessenti = e.ressenti !== null;
  const q = indiceQualite(produit, usage, avecRessenti);
  const manquants = avecRessenti ? [] : ['ressenti des acheteurs'];

  // Qualité attendue au prix de ce produit (tendance de la catégorie).
  // Tous les écrans comparés sont mesurés de la même façon, avec ou sans ressenti.
  const offre = meilleureOffre(produit, revendeurs);
  const comparables = catalogue.filter((p) => specsQualiteValides(p.specs) && meilleureOffre(p, revendeurs)
    && (!avecRessenti || textesAvis(p).length));
  let note = q;
  let comparaison = `Qualité estimée ${q.toFixed(1)}/10, sans comparaison avec le prix.`;
  if (offre && comparables.length >= 2) {
    const prix = comparables.map((p) => meilleureOffre(p, revendeurs).prixTotal);
    const qualites = comparables.map((p) => indiceQualite(p, usage, avecRessenti));
    const { a, b } = regression(prix, qualites);
    const attendue = a + b * offre.prixTotal;
    note = borner(0.5 * q + 0.5 * (5 + (q - attendue) * 2));
    comparaison = `Qualité estimée ${q.toFixed(1)}/10, contre ${borner(attendue).toFixed(1)}/10 en moyenne à ce prix.`;
  } else manquants.push('comparaison avec la qualité attendue à ce prix');

  const s = produit.specs;
  let ressentiTexte = 'Aucun texte d\'avis disponible.';
  if (avecRessenti) {
    ressentiTexte = e.pos || e.neg
      ? `Les acheteurs citent ${e.pos} point(s) positif(s) et ${e.neg} point(s) négatif(s) sur la fabrication.`
      : 'Les acheteurs ne parlent pas de la fabrication.';
  }
  const critere = {
    note: arrondir(note),
    confiance: manquants.length ? 'faible' : 'moyenne',
    details: [
      `Châssis ${s.materiaux.chassis}, pied ${s.materiaux.pied}, dalle ${s.dalle}, ${s.reglages.length} réglage(s), garantie ${s.garantieAns} an(s).`,
      comparaison,
      ressentiTexte,
    ],
  };
  return manquants.length ? { ...critere, partiel: true, manquants } : critere;
}

// ---------- 4. Livraison ----------

function scoreLivraison(produit, revendeurs) {
  const offre = meilleureOffre(produit, revendeurs);
  if (!offre) return indisponible('frais de livraison inconnus');
  const frais = offre.livraison.prix;
  const delai = offre.livraison.delaiJours;
  const texteFrais = frais === 0 ? 'Livraison gratuite.' : `Frais de livraison : ${frais} € (${Math.round((frais / offre.prix) * 100)} % du prix).`;
  if (!estPositifOuNul(delai)) return indisponible('délai de livraison inconnu', [texteFrais]);
  const noteFrais = frais === 0 ? 10 : borner(10 - (frais / offre.prix) * 80);
  const noteDelai = delai <= 2 ? 10 : delai <= 4 ? 8 : delai <= 7 ? 6 : 3;

  // Expérience des anciens acheteurs sur la livraison
  const textes = textesAvis(produit);
  let pos = 0, neg = 0;
  for (const texte of textes) {
    for (const m of morceaux(texte)) {
      if (!compter(m, LEXIQUE.livraison)) continue;
      const p = compter(m, LEXIQUE.livraisonPositif);
      const n = compter(m, LEXIQUE.livraisonNegatif);
      if (p > n) pos++; else if (n > p) neg++;
    }
  }

  let note;
  const details = [texteFrais, `Délai annoncé : ${delai} jour(s).`];
  if (pos + neg > 0) {
    const noteAvis = (10 * (pos + 0.5)) / (pos + neg + 1);
    note = 0.4 * noteFrais + 0.3 * noteDelai + 0.3 * noteAvis;
    details.push(`Avis sur la livraison : ${pos} positif(s), ${neg} négatif(s).`);
  } else {
    note = 0.55 * noteFrais + 0.45 * noteDelai;
    details.push(textes.length ? 'Aucun avis ne parle de la livraison.' : 'Aucun texte d\'avis disponible.');
  }
  const critere = { note: arrondir(borner(note)), confiance: niveauConfiance(pos + neg, [2, 10]), details };
  return textes.length ? critere : { ...critere, partiel: true, manquants: ['avis sur la livraison'] };
}

// ---------- 5. Fiabilité (produit + revendeur) ----------

// Il faut les deux moitiés : la note du revendeur seule ne dit rien sur la fiabilité du produit.
function scoreFiabilite(produit, revendeurs) {
  const textes = textesAvis(produit).map(normaliser);
  const pannes = textes.filter((t) => compter(t, LEXIQUE.panne) > 0).length;
  const longTerme = textes.filter((t) => compter(t, LEXIQUE.longTermePositif) > 0).length;
  const offre = meilleureOffre(produit, revendeurs);
  const r = offre ? revendeurValide(revendeurs, offre.boutique) : null;

  const texteProduit = textes.length
    ? `Produit : ${pannes} avis sur ${textes.length} signalent une panne ou un défaut${longTerme ? `, ${longTerme} ${longTerme > 1 ? 'disent' : 'dit'} qu'il fonctionne encore bien après plusieurs mois` : ''}.`
    : null;
  const texteRevendeur = r
    ? `Revendeur ${offre.boutique} : ${r.note}/5, ${r.vendeurDirect ? 'vendu directement' : 'vendeur tiers (marketplace)'}, retour sous ${r.retourJours} jours.`
    : null;
  if (!texteProduit || !texteRevendeur) {
    const raisons = [!texteProduit && 'aucun texte d\'avis sur le produit', !texteRevendeur && 'informations sur le revendeur manquantes'];
    return indisponible(raisons.filter(Boolean).join(' et '), [texteProduit, texteRevendeur].filter(Boolean));
  }

  const noteProduit = borner(10 - (pannes / textes.length) * 30 + Math.min(longTerme, 2) * 0.5);
  let noteRevendeur = ((r.note - 1) / 4) * 10;
  if (!r.vendeurDirect) noteRevendeur -= 1.5;
  if (r.retourJours >= 30) noteRevendeur += 0.5;
  noteRevendeur = borner(noteRevendeur);

  const note = 0.6 * noteProduit + 0.4 * noteRevendeur;
  return {
    note: arrondir(note),
    confiance: niveauConfiance(textes.length, [5, 50]),
    details: [texteProduit, texteRevendeur],
  };
}

// ---------- Note globale ----------

// `usage` ne compte que pour les écrans ; les autres produits ont une seule façon d'être notés.
function evaluer(produit, catalogue, revendeurs, usage = 'polyvalent') {
  if (!POIDS_PAR_USAGE[usage]) throw new Error(`Usage inconnu : ${usage}`);
  const categorie = categorieDe(produit);
  const ecran = avecQualite(categorie);
  const criteres = ecran
    ? {
      prix: scorePrix(produit, catalogue, revendeurs),
      avis: scoreAvis(produit, catalogue),
      qualite: scoreQualite(produit, catalogue, revendeurs, usage),
      livraison: scoreLivraison(produit, revendeurs),
      fiabilite: scoreFiabilite(produit, revendeurs),
    }
    : {
      prix: scorePrixGenerique(produit, revendeurs),
      avis: scoreAvis(produit, catalogue),
      livraison: scoreLivraison(produit, revendeurs),
      fiabilite: scoreFiabilite(produit, revendeurs),
    };
  const poids = ecran ? POIDS_PAR_USAGE[usage] : POIDS_GENERIQUE;
  const cles = Object.keys(poids);
  const disponibles = cles.filter((k) => criteres[k].note !== null);
  const criteresManquants = cles.filter((k) => criteres[k].note === null);
  const criteresPartiels = cles.filter((k) => criteres[k].partiel);
  const complete = criteresManquants.length === 0 && criteresPartiels.length === 0;

  const points = somme(disponibles.map((k) => poids[k] * criteres[k].note));
  const couverture = somme(disponibles.map((k) => poids[k]));
  const faibles = Object.entries(criteres).filter(([, c]) => c.confiance === 'faible').map(([k]) => k);
  let confiance = 'faible';
  if (complete) confiance = faibles.length === 0 ? 'bonne' : faibles.length <= 1 ? 'moyenne' : 'faible';

  return {
    id: produit.id,
    nom: produit.nom,
    categorie,
    usage: ecran ? usage : null,
    complete,
    noteGlobale: complete ? arrondir(points) : null, // réservée aux notes complètes
    // Moyenne des critères disponibles (au moins 2). Deux notes partielles ne sont pas comparables.
    notePartielle: !complete && disponibles.length >= 2 ? arrondir(points / couverture) : null,
    couverture: Math.round(couverture * 100), // % du poids total couvert par les critères disponibles
    criteresManquants,
    criteresPartiels,
    confiance,
    criteresPeuFiables: faibles,
    meilleureOffre: meilleureOffre(produit, revendeurs),
    criteres,
  };
}

// Les notes complètes sont classées en premier. Les autres suivent, sans classement entre elles.
// Chaque produit est comparé à sa catégorie. Avec `categorie`, seuls les produits de cette catégorie sont renvoyés.
function classer(catalogue, revendeurs, usage = 'polyvalent', categorie = null) {
  const choisis = categorie ? catalogue.filter((p) => categorieDe(p) === categorie) : catalogue;
  const resultats = choisis.map((p) => evaluer(p, catalogue, revendeurs, usage));
  return [
    ...resultats.filter((r) => r.complete).sort((a, b) => b.noteGlobale - a.noteGlobale),
    ...resultats.filter((r) => !r.complete),
  ];
}

// Produits similaires : même catégorie, notés, au prix le plus proche (et, pour les écrans, à la taille la plus proche).
// `resultats` vient de classer(). Renvoie les `nombre` plus proches, du mieux noté au moins bien noté.
function similaires(id, resultats, catalogue, nombre = 3) {
  const ref = resultats.find((r) => r.id === id);
  if (!ref) return [];
  const specs = (rid) => catalogue.find((p) => p.id === rid)?.specs || {};
  const prixRef = ref.meilleureOffre?.prixTotal;
  const tailleRef = specs(id).taille;
  const typeRef = typeof specs(id).type === 'string' ? normaliser(specs(id).type) : null;
  const distance = (r) => {
    const prix = r.meilleureOffre?.prixTotal;
    let d = estPositif(prixRef) && estPositif(prix) ? Math.abs(Math.log(prix / prixRef)) : 1;
    const s = specs(r.id);
    if (estPositif(tailleRef) && estPositif(s.taille)) d += Math.abs(s.taille - tailleRef) / 8;
    // Même catégorie mais autre type (un matelas et une chaise) : bien moins proche
    if (typeRef && typeof s.type === 'string' && normaliser(s.type) !== typeRef) d += 3;
    return d;
  };
  return resultats
    .filter((r) => r.id !== id && r.complete && r.categorie === ref.categorie)
    .map((r) => ({ r, d: distance(r) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, nombre)
    .map((x) => x.r)
    .sort((a, b) => b.noteGlobale - a.noteGlobale);
}

// Catégories présentes dans un catalogue, écrans d'abord, puis par ordre alphabétique du nom affiché
function categoriesDu(catalogue) {
  const ids = [...new Set(catalogue.map(categorieDe))];
  return ids.sort((a, b) => (a === 'ecran' ? -1 : b === 'ecran' ? 1 : nomCategorie(a).localeCompare(nomCategorie(b), 'fr')));
}

// Node.js : require(). Extension Chrome (script classique) : globalThis.MoteurScore.
const API = { evaluer, classer, similaires, meilleureOffre, categorieDe, nomCategorie, categoriesDu, avecQualite,
  niveauNote, NIVEAUX, CATEGORIES, FAMILLES, caracteristiquesDe, POIDS_PAR_USAGE, POIDS_GENERIQUE, LEXIQUE };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else globalThis.MoteurScore = API;
