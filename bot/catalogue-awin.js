'use strict';
/**
 * Catalogue Awin : lit le grand flux « Create-a-Feed » qui regroupe toutes les boutiques acceptées,
 * range chaque produit dans une rubrique du site et en garde un nombre raisonnable par rubrique.
 *
 * Aucun accès au réseau ni au disque (testable) : collecter.js lui donne le texte morceau par morceau.
 *
 * Ce qui sort est ensuite traité comme n'importe quel flux par adaptateur-flux.js
 * (mêmes vérifications : prix, devise, stock, état, lien). On n'invente rien :
 *  - un produit sans code-barres valide, hors stock, sans prix en euros ou sans rubrique reconnue est ignoré ;
 *  - la fiche ne contient que le nom et la marque donnés par la boutique.
 */
const { lireEan, lireMontant } = require('../adaptateur-flux');

// ---------- Lecture d'un CSV morceau par morceau ----------

// Même règles que lireCsv (guillemets, guillemets doublés, retours à la ligne dans un champ),
// mais sans garder tout le fichier en mémoire : chaque ligne est donnée à `surLigne` dès qu'elle est complète.
function creerLecteurCsv(surLigne, separateur = ',') {
  let ligne = [], champ = '', entreGuillemets = false, guillemetEnAttente = false, crEnAttente = false, debut = true;
  const finirLigne = () => {
    ligne.push(champ);
    if (ligne.length > 1 || ligne[0] !== '') surLigne(ligne);
    ligne = []; champ = '';
  };
  return {
    ecrire(texte) {
      let t = texte;
      if (debut) { t = t.replace(/^﻿/, ''); debut = false; }
      for (let i = 0; i < t.length; i++) {
        const c = t[i];
        if (crEnAttente) { crEnAttente = false; if (c === '\n') continue; }
        if (guillemetEnAttente) { // un guillemet en fin de morceau : doublé ou fin de champ ?
          guillemetEnAttente = false;
          if (c === '"') { champ += '"'; continue; }
          entreGuillemets = false;
        }
        if (entreGuillemets) {
          if (c !== '"') champ += c;
          else if (i + 1 < t.length) { if (t[i + 1] === '"') { champ += '"'; i++; } else entreGuillemets = false; }
          else guillemetEnAttente = true;
        } else if (c === '"' && champ === '') entreGuillemets = true;
        else if (c === separateur) { ligne.push(champ); champ = ''; }
        else if (c === '\n') finirLigne();
        else if (c === '\r') { finirLigne(); crEnAttente = true; }
        else champ += c;
      }
    },
    finir() {
      if (guillemetEnAttente) { guillemetEnAttente = false; entreGuillemets = false; }
      if (entreGuillemets) throw new Error('CSV incomplet : un guillemet n\'est pas refermé.');
      if (champ !== '' || ligne.length) finirLigne();
    },
  };
}

// ---------- Rubrique d'un produit ----------

// Mots cherchés dans la catégorie donnée par la boutique (et la catégorie Awin), sans accents ni majuscules.
// Un mot correspond au début d'un mot du texte (« chaussure » trouve « chaussures ») ;
// terminé par « $ », il doit correspondre au mot entier (« tv$ » ne trouve pas « tva »).
// L'ordre compte : la première rubrique trouvée l'emporte (« vêtements bébé » → puériculture).
const RUBRIQUES = [
  ['tv', ['televis', 'tv$', 'tvs$', 'home cinema', 'videoprojecteur', 'projector']],
  ['ecran', ['ecran pc', 'ecrans pc', 'ecran d\'ordinateur', 'ecrans d\'ordinateur', 'moniteur pc', 'computer monitor', 'moniteurs$', 'monitors$']],
  ['console', ['console', 'manette', 'gamepad', 'controller$']],
  ['jeu-video', ['jeux video', 'jeu video', 'video game', 'videogame']],
  ['telephonie', ['telephon', 'smartphone', 'mobile phone', 'phone case', 'coque', 'protection d\'ecran', 'protecteur d\'ecran',
    'screen protector', 'iphone', 'ipad case', 'airpods case', 'chargeur', 'charger', 'powerbank', 'power bank', 'batterie externe']],
  ['photo', ['appareil photo', 'appareils photo', 'camera', 'objectif', 'drone', 'photographi', 'camescope', 'action cam']],
  ['audio', ['audio', 'casque audio', 'ecouteur', 'headphone', 'earbud', 'earphone', 'enceinte', 'speaker', 'hi-fi', 'hifi', 'barre de son', 'soundbar']],
  ['informatique', ['informatique', 'ordinateur', 'laptop', 'computer', 'pc portable', 'tablette', 'tablet', 'imprimante', 'printer',
    'impression', 'cartouche', 'toner', 'clavier', 'keyboard', 'souris', 'mouse$', 'disque dur', 'ssd$', 'logiciel', 'software',
    'scanner', 'imprimante 3d', 'reseau', 'routeur', 'stockage usb', 'cle usb', 'carte memoire', 'memory card']],
  ['electromenager', ['electromenager', 'appliance', 'aspirateur', 'vacuum', 'robot laveur', 'robot aspirateur', 'refrigerat', 'congelat',
    'lave-linge', 'lave-vaisselle', 'seche-linge', 'four$', 'micro-onde', 'cafetiere', 'machine a cafe', 'blender', 'mixeur', 'friteuse',
    'ventilat', 'fan$', 'fans$', 'climatis', 'air condition', 'deshumidif', 'dehumidif', 'humidificat', 'humidifier', 'purificat', 'purifier',
    'chauffage', 'radiateur', 'heater', 'filtre a eau', 'filtres a eau', 'water filter', 'osmose', 'fer a repasser', 'nettoyeur vapeur']],
  ['puericulture', ['bebe', 'baby', 'puericult', 'poussette', 'stroller', 'maternite', 'allaitement', 'nursing', 'naissance']],
  ['animalerie', ['animalerie', 'animaux', 'animal', 'pet supplies', 'pets$', 'chien', 'dog$', 'dogs$', 'chat$', 'chats$', 'cat$', 'cats$', 'aquarium']],
  ['jouets', ['jouet', 'toy$', 'toys$', 'jeux de societe', 'jeu de societe', 'board game', 'peluche', 'puzzle', 'lego']],
  ['loisirs-creatifs', ['loisirs creatifs', 'loisir creatif', 'craft', 'mercerie', 'tissu', 'fabric', 'couture', 'sewing', 'tricot', 'knitting',
    'broderie', 'scrapbook', 'vinyle', 'flex thermo', 'heat transfer', 'htv$', 'sublimation', 'perles', 'beads$', 'beaux-arts', 'peinture sur']],
  ['livres', ['livre', 'book$', 'books$', 'papeterie', 'stationery', 'agenda', 'carnet', 'cahier', 'calendrier', 'carte de voeux', 'faire-part']],
  ['musique', ['instrument', 'guitare', 'guitar', 'piano', 'ukulele', 'violon', 'batterie electronique', 'synthetiseur']],
  ['chaussures', ['chaussure', 'basket', 'sneaker', 'footwear', 'shoe', 'botte', 'bottine', 'boots$', 'sandale', 'escarpin', 'mocassin',
    'tong$', 'tongs$', 'chausson', 'maroquinerie', 'sac a main', 'sacs a main', 'handbag', 'portefeuille', 'wallet', 'bagage', 'valise', 'luggage',
    'sac a dos', 'backpack']],
  ['mode', ['vetement', 'clothing', 'apparel', 'mode$', 'fashion', 't-shirt', 'tee-shirt', 'robe', 'dress', 'pantalon', 'trousers', 'jean$',
    'jeans$', 'veste', 'jacket', 'manteau', 'coat$', 'chaussette', 'sock', 'sous-vetement', 'underwear', 'lingerie', 'pyjama', 'maillot',
    'pull$', 'pulls$', 'sweat', 'hoodie', 'legging', 'short$', 'shorts$', 'chemise', 'shirt', 'jupe', 'casquette', 'bonnet', 'echarpe', 'gant',
    'textile', 'brassiere']],
  ['sport', ['montre gps', 'montres gps', 'montre cardio', 'montres cardio', 'montre de sport', 'montres de sport', 'cardiofrequencemetre']],
  ['bijoux', ['bijou', 'jewel', 'montre', 'montres', 'watch', 'bague', 'collier', 'necklace', 'bracelet', 'boucle d\'oreille', 'earring', 'pendentif']],
  ['beaute', ['beaute', 'beauty', 'parfum', 'perfume', 'fragrance', 'eau de toilette', 'cosmeti', 'maquillage', 'makeup', 'make-up', 'skincare',
    'soin du visage', 'soins du visage', 'soin du corps', 'soins du corps', 'soin des cheveux', 'cheveux', 'hair care', 'rasage', 'rasoir', 'shaving']],
  ['sante', ['sante', 'health', 'medical', 'glucometre', 'glycemie', 'tensiometre', 'bien-etre', 'wellness', 'massage', 'complement alimentaire',
    'supplement', 'orthopedi', 'posture', 'pharmacie']],
  ['alimentation', ['epicerie', 'grocery', 'aliments', 'alimentaire', 'food$', 'confiserie', 'chocolat', 'bonbon', 'candy', 'sweets', 'cafe$',
    'coffee', 'the$', 'tea$', 'boisson', 'drink', 'vin$', 'vins$', 'wine', 'gourmand', 'biscuit', 'nougat', 'calisson']],
  ['auto', ['auto$', 'automobile', 'voiture', 'car$', 'cars$', 'vehicule', 'vehicle', 'pneu', 'tyre', 'tire$', 'tires$', 'jante', 'moto',
    'motorcycle', 'carplay', 'android auto', 'autoradio', 'dashcam']],
  ['outdoor', ['camping', 'tente', 'tent$', 'tents$', 'randonnee', 'hiking', 'outdoor', 'sac de couchage', 'sleeping bag', 'bivouac']],
  ['sport', ['sport', 'fitness', 'running', 'course a pied', 'trail', 'training', 'musculation', 'yoga', 'natation', 'swim', 'velo', 'bike', 'cycl',
    'e-bike', 'trottinette', 'scooter', 'ski$', 'tennis', 'football', 'gym$', 'triathlon', 'nutrition sportive', 'montre gps', 'cardio',
    'boxe', 'escalade', 'golf']],
  ['mobilier', ['meuble', 'mobilier', 'furniture', 'matelas', 'mattress', 'literie', 'bedding', 'canape', 'sofa', 'chaise', 'chair', 'fauteuil',
    'bureau', 'desk', 'lit$', 'lits$', 'sommier', 'oreiller', 'pillow', 'couette', 'etagere', 'armoire', 'table$', 'tables$']],
  ['bricolage', ['bricolage', 'outil', 'tool', 'jardin', 'garden', 'perceuse', 'drill', 'scie', 'saw$', 'quincaillerie', 'hardware', 'soudure',
    'soudage', 'welding', 'atelier', 'workshop', 'gabion', 'cloture', 'pompe', 'compresseur', 'nettoyeur haute pression', 'groupe electrogene',
    'generat', 'station electrique', 'centrale electrique', 'power station', 'panneau solaire', 'solar', 'energie', 'batterie domestique',
    'eclairage exterieur', 'piscine', 'barbecue', 'plomberie', 'electricite']],
  ['maison', ['maison', 'home', 'decor', 'decoration', 'cuisine', 'kitchen', 'ustensile', 'linge de maison', 'salle de bain', 'bathroom',
    'luminaire', 'lighting', 'lampe', 'lamp$', 'rideau', 'curtain', 'moustiquaire', 'tapis', 'rug$', 'vaisselle', 'tableau', 'wall art',
    'canvas', 'toile', 'poster', 'cadre', 'menage', 'rangement', 'storage', 'bougie', 'candle', 'textile maison']],
];

const sansAccents = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const echapper = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LETTRE = 'a-z0-9';
const REGLES = RUBRIQUES.map(([id, mots]) => [id, new RegExp(mots.map((m) => {
  const entier = m.endsWith('$');
  const mot = echapper(sansAccents(entier ? m.slice(0, -1) : m));
  return `(?:^|[^${LETTRE}])${mot}${entier ? `(?![${LETTRE}])` : ''}`;
}).join('|'))]);

// Rubrique à partir des textes de catégorie (le premier texte qui donne une rubrique l'emporte).
function rubriqueDe(...textes) {
  for (const t of textes) {
    const s = sansAccents(t);
    if (!s.trim()) continue;
    for (const [id, re] of REGLES) if (re.test(s)) return id;
  }
  return null;
}

// ---------- Sélection des produits ----------

// Colonnes du fichier produit par Awin (noms anglais, même si l'interface les affiche en français)
const COL = {
  ean: 'ean', gtin: 'product_GTIN', upc: 'upc', nom: 'product_name', marque: 'brand_name', boutique: 'merchant_name',
  prix: 'search_price', devise: 'currency', fraisLivraison: 'delivery_cost', delai: 'delivery_time', stock: 'in_stock',
  etat: 'condition', lien: 'aw_deep_link', image: 'merchant_image_url', imageAwin: 'aw_image_url',
  categorie: 'merchant_category', chemin: 'merchant_product_category_path', categorieAwin: 'category_name',
};
const REQUISES = ['ean', 'nom', 'boutique', 'prix', 'devise', 'stock', 'lien', 'categorie'];

// En-têtes du fichier transmis à l'adaptateur (noms par défaut de COLONNES_PAR_DEFAUT)
const SORTIE = ['ean', 'price', 'currency', 'delivery_cost', 'delivery_time', 'in_stock', 'condition', 'deep_link', 'image_url'];
const csvChamp = (v) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

const NON_NEUF = /(?:^|[^a-z])(reconditionn|occasion|refurb|seconde main|second hand|d'exposition|pre-owned|used$)/;

// Ordre stable d'un jour à l'autre (les mêmes produits restent publiés, l'historique des prix suit)
function empreinte(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) { h ^= texte.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/**
 * @param {object} [options]
 * @param {number} [options.maxParRubrique=120]  produits gardés au plus par rubrique
 * @param {string[]} [options.boutiquesExclues]  noms de boutiques (merchant_name) à ignorer
 * @returns {{ ligne(champs: string[]): void, resultat(): object }}
 */
function creerSelection({ maxParRubrique = 120, boutiquesExclues = [] } = {}) {
  const exclues = new Set(boutiquesExclues.map(sansAccents));
  let index = null; // nom de colonne → position
  const compte = { lignes: 0, gardees: 0, sansEan: 0, horsStock: 0, sansRubrique: 0, autres: 0 };
  const produits = new Map(); // ean → { ean, nom, marque, rubrique, offres: Map(boutique → champs de sortie) }
  const dejaVus = new Set(); // boutique + nom : une seule déclinaison (taille, couleur…) par produit et par boutique

  function ligne(champs) {
    if (!index) {
      index = Object.fromEntries(champs.map((c, i) => [c.trim(), i]));
      const manquantes = REQUISES.filter((k) => !(COL[k] in index)).map((k) => COL[k]);
      if (manquantes.length) throw new Error(`colonnes absentes du flux Awin : ${manquantes.join(', ')}`);
      return;
    }
    compte.lignes++;
    const v = (k) => (COL[k] in index ? (champs[index[COL[k]]] ?? '').trim() : '');
    const boutique = v('boutique');
    const nom = v('nom');
    if (!boutique || !nom || exclues.has(sansAccents(boutique))) { compte.autres++; return; }
    if (v('stock') !== '1') { compte.horsStock++; return; }
    const ean = lireEan(v('ean')) || lireEan(v('gtin')) || lireEan(v('upc'));
    if (!ean) { compte.sansEan++; return; }
    const prix = lireMontant(v('prix'));
    const etat = sansAccents(v('etat'));
    const image = [v('image'), v('imageAwin')].find((u) => /^https:\/\/\S+$/.test(u)) || '';
    if (prix === null || prix <= 0 || v('devise').toUpperCase() !== 'EUR' || !/^https:\/\/\S+$/.test(v('lien')) || !image
        || (etat && !['new', 'neuf'].includes(etat)) || NON_NEUF.test(sansAccents(nom))) { compte.autres++; return; }
    const rubrique = rubriqueDe(v('categorie'), v('chemin'), v('categorieAwin'));
    if (!rubrique) { compte.sansRubrique++; return; }

    const cle = `${sansAccents(boutique)}|${sansAccents(nom)}`;
    let p = produits.get(ean);
    if (p?.offres.has(boutique)) return;
    if (dejaVus.has(cle)) return;
    dejaVus.add(cle);
    if (!p) { p = { ean, nom, marque: v('marque'), rubrique, offres: new Map() }; produits.set(ean, p); }
    // L'état vide est accepté ici seulement pour les boutiques qui vendent du neuf (vérifié par le nom ci-dessus) :
    // il est écrit « new » pour l'adaptateur.
    p.offres.set(boutique, [ean, v('prix'), 'EUR', v('fraisLivraison'), v('delai'), '1', 'new', v('lien'), image]);
    compte.gardees++;
  }

  function resultat() {
    if (!index) throw new Error('flux Awin vide');
    // Par rubrique : d'abord les produits vendus par plusieurs boutiques (vraie comparaison),
    // puis à tour de rôle entre boutiques, pour ne pas remplir une rubrique avec une seule boutique.
    const parRubrique = new Map();
    for (const p of produits.values()) {
      if (!parRubrique.has(p.rubrique)) parRubrique.set(p.rubrique, []);
      parRubrique.get(p.rubrique).push(p);
    }
    const choisis = [];
    const resume = {};
    for (const [rubrique, liste] of parRubrique) {
      liste.sort((a, b) => b.offres.size - a.offres.size || empreinte(a.ean) - empreinte(b.ean));
      const multi = liste.filter((p) => p.offres.size > 1).slice(0, maxParRubrique);
      const groupes = new Map();
      for (const p of liste.filter((x) => x.offres.size === 1)) {
        const b = [...p.offres.keys()][0];
        if (!groupes.has(b)) groupes.set(b, []);
        groupes.get(b).push(p);
      }
      const files = [...groupes.keys()].sort().map((b) => groupes.get(b));
      const garde = [...multi];
      for (let tour = 0; garde.length < maxParRubrique && files.some((f) => f.length > tour); tour++) {
        for (const f of files) if (f[tour] && garde.length < maxParRubrique) garde.push(f[tour]);
      }
      resume[rubrique] = garde.length;
      choisis.push(...garde);
    }

    const fiches = {};
    const csvParBoutique = new Map();
    for (const p of choisis) {
      fiches[p.ean] = { nom: p.nom, categorie: p.rubrique, ...(p.marque ? { specs: { marque: p.marque } } : {}) };
      for (const [boutique, champs] of p.offres) {
        if (!csvParBoutique.has(boutique)) csvParBoutique.set(boutique, [SORTIE.join(',')]);
        csvParBoutique.get(boutique).push(champs.map(csvChamp).join(','));
      }
    }
    return {
      fiches,
      boutiques: [...csvParBoutique].map(([boutique, lignes]) => ({ boutique, csv: lignes.join('\n') })),
      compte, resume,
    };
  }

  return { ligne, resultat };
}

module.exports = { creerLecteurCsv, creerSelection, rubriqueDe, RUBRIQUES };
