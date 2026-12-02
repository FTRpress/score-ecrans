'use strict';
/**
 * Construit les pages du site comparateur à partir du catalogue noté par moteur-score.js.
 * Pages statiques (du HTML simple) : Google les lit facilement et l'hébergement est gratuit.
 *
 * construireSite({ catalogue, revendeurs, moteur, maintenant, demo }) → { 'nom.html': '<html…>' }
 */

// ---------- Réglages ----------

const NOM_SITE = 'Compara';
const NOMBRE_PAR_CLASSEMENT = 10;

const USAGES = {
  polyvalent: { fichier: 'meilleurs-ecrans.html', titre: 'Meilleurs écrans PC : le classement noté sur 10', court: 'Tous usages',
    intro: 'Les écrans PC les mieux notés pour un usage polyvalent : jeu occasionnel, travail, films.' },
  jeu: { fichier: 'meilleurs-ecrans-jeu.html', titre: 'Meilleurs écrans PC pour jouer', court: 'Jeu',
    intro: 'Pour le jeu, la qualité d\'image et la fluidité comptent davantage dans la note.' },
  bureautique: { fichier: 'meilleurs-ecrans-bureautique.html', titre: 'Meilleurs écrans PC pour la bureautique', court: 'Bureautique',
    intro: 'Pour le travail, le prix, le confort de réglage et la livraison comptent davantage dans la note.' },
};

const NOMS_CRITERES = { prix: 'Prix', avis: 'Avis', qualite: 'Qualité', livraison: 'Livraison', fiabilite: 'Fiabilité' };
const DALLES = { IPS: 'IPS', VA: 'VA', TN: 'TN', OLED: 'OLED' };
const MATERIAUX = { metal: 'métal', aluminium: 'aluminium', plastique: 'plastique' };

// ---------- Outils ----------

// Tout texte venant des données est échappé : un nom de produit ne peut pas injecter de code.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
const euros = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;
const pourcent = (x) => `${Math.round(x * 100)} %`; // espace insécable : « 20 % » reste sur une ligne

function slug(texte) {
  return String(texte).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/["″]/g, '-pouces').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}

function dateFr(d) {
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
}

// Les trois niveaux de notation (vert, orange, rouge) viennent du moteur : NIVEAUX dans moteur-score.js.
// Réglés au début de construireSite().
let NIVEAUX_NOTE = [];
const niveauDe = (note) => NIVEAUX_NOTE.find((n) => note >= n.min) ?? NIVEAUX_NOTE[NIVEAUX_NOTE.length - 1];
const niveau = (note) => niveauDe(note).id;
// Petite note teintée (notes des critères)
const pastille = (note) => (note === null
  ? '<span class="pastille vide">–</span>'
  : `<span class="pastille ${niveau(note)}">${nombre(note)}<small>/10</small></span>`);
// Note globale : carré de couleur pleine, chiffre blanc, « /10 » en dessous
const noteCarree = (note, classe = '') => (note === null
  ? '<span class="pastille vide">–</span>'
  : `<span class="note-carree ${niveau(note)} ${classe}" title="${esc(niveauDe(note).titre)}"><strong>${nombre(note)}</strong><small>/10</small></span>`);

// Légende : « Les trois niveaux de notation », avec un exemple de note pour chacun
function legendeNiveaux() {
  const exemples = { bon: 9.2, moyen: 7.1, faible: 4.3 };
  const bornes = NIVEAUX_NOTE.map((n, i) => (i === 0 ? `Note de ${nombre(n.min)} à 10`
    : n.min > 0 ? `Note de ${nombre(n.min)} à ${nombre(NIVEAUX_NOTE[i - 1].min - 0.1)}` : `Note sous ${nombre(NIVEAUX_NOTE[i - 1].min)}`));
  return `<section class="niveaux" aria-labelledby="titre-niveaux">
<h2 id="titre-niveaux">Les trois niveaux de notation</h2>
<ul>${NIVEAUX_NOTE.map((n, i) => `<li>${noteCarree(exemples[n.id] ?? n.min)}<div><strong>${esc(n.titre)}</strong><span>${esc(n.phrase)}</span><small>${bornes[i]}</small></div></li>`).join('')}</ul>
</section>`;
}

// ---------- Morceaux de page ----------

function liens(liste, actif) {
  return `<ul>${liste.map(([f, t]) => `<li><a href="${f}"${f === actif ? ' aria-current="page"' : ''}>${esc(t)}</a></li>`).join('')}</ul>`;
}

// Noms courts pour le menu (le nom complet reste dans les titres des pages)
const NOMS_COURTS = { ecran: 'Écrans', bricolage: 'Bricolage', sport: 'Sport', mobilier: 'Mobilier', tv: 'TV', telephonie: 'Téléphones',
  photo: 'Photo', musique: 'Musique', outdoor: 'Camping', mode: 'Mode', chaussures: 'Chaussures', beaute: 'Beauté', bijoux: 'Bijoux',
  alimentation: 'Épicerie', sante: 'Santé', puericulture: 'Bébé', jouets: 'Jouets', 'loisirs-creatifs': 'Loisirs créatifs',
  livres: 'Livres', animalerie: 'Animaux', auto: 'Auto' };

// Menu principal : une entrée par catégorie (les pages écrans comptent comme « Écrans PC »)
function menu(pages, actif) {
  const pageEcran = pages.ecrans.some(([f]) => f === actif);
  const liste = [
    ...(pages.categories.length > 1 ? [['categories.html', 'Toutes les catégories']] : []),
    ...pages.categories.map((c) => [c.fichier, NOMS_COURTS[c.id] ?? c.nom]),
    ['methode.html', 'Méthode'],
    ['extension.html', 'Extension'],
  ];
  return `<nav aria-label="Catégories">${liens(liste, pageEcran ? USAGES.polyvalent.fichier : actif)}</nav>`;
}

// Sous-menu des écrans : usages et tailles
const sousMenu = (pages, actif) => `<nav class="sous-menu" aria-label="Classements des écrans">${liens(pages.ecrans, actif)}</nav>`;

// Même logo que l'extension (icones/logo.svg) : une loupe avec une coche
const LOGO = `<svg class="logo-image" viewBox="0 0 128 128" aria-hidden="true">
<path d="M82 82l28 28" stroke="#0B57D0" stroke-width="20" stroke-linecap="round"/>
<circle cx="54" cy="54" r="38" fill="#FFFFFF" stroke="#1A73E8" stroke-width="14"/>
<path d="M36 55l13 13 24-26" fill="none" stroke="#188038" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

function gabarit({ titre, description, fichier, contenu, pages, demo, maintenant }) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}${fichier === 'index.html' ? '' : ` | ${NOM_SITE}`}</title>
<meta name="description" content="${esc(description)}">
${demo ? '<meta name="robots" content="noindex">\n' : ''}${fichier === 'index.html' ? '<meta name="verification" content="772897307de23558526a6d68ed4c382e">\n' : ''}<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="entete">
  <div class="entete-dedans">
  <a class="logo" href="index.html">${LOGO}<strong>${NOM_SITE}</strong></a>
  ${menu(pages, fichier)}
  </div>
</header>
${demo ? '<p class="demo"><strong>Version de lancement.</strong> Les fiches affichées sont des exemples : elles seront remplacées par les vrais produits des boutiques partenaires dès l’arrivée de leurs catalogues.</p>' : ''}
<main${fichier === 'index.html' ? ' class="large"' : ''}>
${contenu}
</main>
<footer>
  <p>Mis à jour le ${dateFr(maintenant)}. Les prix peuvent changer : vérifiez le prix final sur le site de la boutique.</p>
  <p>Certains liens sont des liens affiliés : la boutique peut nous verser une commission, sans surcoût pour vous. <a href="methode.html#affiliation">Cela ne change pas le classement.</a></p>
  <p><a href="methode.html">Méthode de notation</a> · <a href="extension.html">Extension Chrome</a> · <a href="confidentialite.html">Confidentialité</a> · <a href="mentions-legales.html">Mentions légales</a></p>
</footer>
<script src="contact.js"></script>
</body>
</html>
`;
}

function boutonOffre(offre) {
  if (offre?.lien && /^https:\/\//.test(offre.lien)) {
    return `<a class="bouton" href="${esc(offre.lien)}" rel="sponsored noopener" target="_blank">Voir l'offre chez ${esc(offre.boutique)}</a>
      <span class="mention">Lien affilié</span>`;
  }
  return '<span class="bouton inactif">Lien bientôt disponible</span>';
}

function delai(offre) {
  const j = offre.livraison?.delaiJours;
  return Number.isFinite(j) ? `livré en ${j} jour${j > 1 ? 's' : ''}` : 'délai non communiqué';
}

// Photo du produit, fournie par la boutique dans son flux. Sans photo : un cadre vide discret.
const ICONE_PHOTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M5 17l4.5-4.5 3 3 2.5-2.5L19 17"/></svg>';
function photo(url, nom, classe) {
  if (typeof url === 'string' && /^https:\/\/[^\s"'<>]+$/.test(url)) {
    return `<img class="photo ${classe}" src="${esc(url)}" alt="${esc(nom)}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
  }
  return `<span class="photo ${classe} sans-photo" aria-hidden="true">${ICONE_PHOTO}</span>`;
}

function carte(r, rang, ficheDe) {
  const o = r.meilleureOffre;
  const criteres = Object.entries(r.criteres).map(([k, c]) =>
    `<li><span>${NOMS_CRITERES[k]}</span>${pastille(c.note)}</li>`).join('');
  return `<li class="carte">
  <div class="carte-haut">
    <span class="rang">${rang}</span>
    ${photo(r.image, r.nom, 'petite')}
    <div class="carte-nom"><h3><a href="${ficheDe(r.id)}">${esc(r.nom)}</a></h3><small class="niveau-titre ${niveau(r.noteGlobale)}">${esc(niveauDe(r.noteGlobale).titre)}</small></div>
    ${noteCarree(r.noteGlobale)}
  </div>
  ${o ? `<p class="offre"><strong>${euros(o.prixTotal)}</strong> livraison comprise chez ${esc(o.boutique)}, ${delai(o)}</p>` : '<p class="offre">Aucune offre comparable pour le moment.</p>'}
  <ul class="mini-criteres">${criteres}</ul>
  <div class="actions">${boutonOffre(o)}<a class="secondaire" href="${ficheDe(r.id)}">Pourquoi cette note ?</a></div>
</li>`;
}

function classement(resultats, ficheDe, vide, nombreMax = NOMBRE_PAR_CLASSEMENT, avecNonClasses = true) {
  const classes = resultats.filter((r) => r.complete).slice(0, nombreMax);
  const autres = resultats.filter((r) => !r.complete);
  let html = classes.length
    ? `<ol class="classement">${classes.map((r, i) => carte(r, i + 1, ficheDe)).join('')}</ol>`
    : `<p>${esc(vide)}</p>`;
  if (avecNonClasses && autres.length) {
    html += `<h2>Non classés : données insuffisantes</h2>
<p>Ces produits n'ont pas tous leurs critères complets. Nous préférons ne pas les classer plutôt que d'inventer une note.</p>
<ul class="liste-simple">${autres.map((r) => `<li><a href="${ficheDe(r.id)}">${esc(r.nom)}</a></li>`).join('')}</ul>`;
  }
  return html;
}

// Offres triées du total le moins cher au plus cher ; celles aux frais inconnus à la fin.
function tableauOffres(liste) {
  const offres = (liste || [])
    .map((o) => ({ ...o, total: Number.isFinite(o.livraison?.prix) ? o.prix + o.livraison.prix : null }))
    .sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity));
  return `<table class="offres">
<thead><tr><th>Boutique</th><th>Prix</th><th>Livraison</th><th>Total</th><th></th></tr></thead>
<tbody>${offres.map((o) => `<tr>
  <td class="boutique">${esc(o.boutique)}</td>
  <td data-titre="Prix">${euros(o.prix)}</td>
  <td data-titre="Livraison">${o.livraison?.prix === 0 ? 'gratuite' : Number.isFinite(o.livraison?.prix) ? euros(o.livraison.prix) : 'non communiquée'}<br><small>${delai(o)}</small></td>
  <td data-titre="Total"><strong>${o.total === null ? '–' : euros(o.total)}</strong></td>
  <td>${boutonOffre(o)}</td>
</tr>`).join('')}</tbody>
</table>`;
}

// Articles du moment : en tête de l'accueil, comparés seulement sur le prix (pas de note sur 10).
// Une version sans offre en stock s'affiche « prix bientôt comparés » : jamais de prix inventé.
function blocMoment(articles) {
  if (!articles?.length) return '';
  const carte = (a) => {
    const avecPrix = a.versions.filter((v) => v.offres?.length);
    const sansPrix = a.versions.filter((v) => !v.offres?.length);
    const plateformes = a.versions.map((v) => v.plateforme).filter(Boolean);
    return `<li class="article-moment">
  <div class="moment-haut">
  ${photo(a.image, a.nom, 'grande')}
  <div>
  <h2>${esc(a.nom)}</h2>
  ${a.detail || plateformes.length ? `<p class="moment-detail">${[a.detail, plateformes.length ? `sur ${plateformes.join(' et ')}` : null].filter(Boolean).map(esc).join(', ')}</p>` : ''}
  ${avecPrix.map((v) => `${v.plateforme ? `<h3>${esc(v.plateforme)}</h3>` : ''}
  <p>Où l'acheter au meilleur prix, livraison comprise :</p>
  ${tableauOffres(v.offres)}`).join('')}
  </div>
  </div>
  ${sansPrix.length ? `<p class="moment-attente">${sansPrix.some((v) => v.plateforme) && avecPrix.length ? `${esc(sansPrix.map((v) => v.plateforme).filter(Boolean).join(', '))} : ` : ''}Prix bientôt comparés : ils arriveront dès que les boutiques partenaires nous les enverront.</p>` : ''}
</li>`;
  };
  return `<section class="moment" aria-labelledby="titre-moment">
<p class="etiquette" id="titre-moment">Les articles du moment</p>
<ul class="moment-liste">${articles.map(carte).join('')}</ul>
<p class="mention">Choisis par la rédaction. Comparaison sur le prix uniquement, parmi les boutiques suivies et les offres en stock.</p>
</section>`;
}

// Haut de l'accueil : grand titre à gauche, carte du produit le mieux noté à droite
function carteVedette(r, produit, categorie, ficheDe) {
  const o = r.meilleureOffre;
  const barres = Object.entries(r.criteres).filter(([, c]) => c.note !== null).map(([k, c]) => `<li><span>${NOMS_CRITERES[k]}</span>
    <span class="barre"><span class="${niveau(c.note)}" style="width:${Math.round(c.note * 10)}%"></span></span><strong>${nombre(c.note)}</strong></li>`).join('');
  const offres = (produit?.offres || [])
    .map((x) => ({ boutique: x.boutique, total: Number.isFinite(x.livraison?.prix) ? x.prix + x.livraison.prix : null }))
    .filter((x) => x.total !== null)
    .sort((a, b) => a.total - b.total)
    .slice(0, 4);
  return `<aside class="vedette" aria-label="Le produit le mieux noté">
  <div class="vedette-haut">
    ${photo(r.image, r.nom, 'petite')}
    <div class="vedette-nom"><a href="${ficheDe(r.id)}">${esc(r.nom)}</a><small><span class="niveau-titre ${niveau(r.noteGlobale)}">${esc(niveauDe(r.noteGlobale).titre)}</span> · n°1 en ${esc(categorie.nom)}</small></div>
    ${noteCarree(r.noteGlobale)}
  </div>
  <div class="vedette-corps">
    ${o ? `<p class="vedette-prix"><strong>${euros(o.prixTotal)}</strong><span>Meilleure offre chez ${esc(o.boutique)}, livraison comprise</span></p>` : ''}
    <ul class="barres">${barres}</ul>
  </div>
  ${offres.length ? `<ul class="puces-offres">${offres.map((x) => `<li${x.boutique === o?.boutique ? ' class="meilleure"' : ''}><span class="point"></span>${esc(x.boutique)} <strong>${euros(x.total)}</strong></li>`).join('')}</ul>` : ''}
</aside>`;
}

function accroche({ vedette, categories, nbProduits, nbBoutiques }) {
  return `<section class="accroche">
<div class="accroche-texte">
  <h1>Le bon produit, <span>au meilleur prix.</span></h1>
  <p class="accroche-intro">Chaque produit est noté sur 10 face aux autres produits de sa catégorie, et la meilleure offre livraison comprise. Gratuit, sans créer de compte.</p>
  <a class="bouton bouton-grand" href="extension.html"><span class="rond-logo">${LOGO}</span>Découvrir l'extension Chrome</a>
  <p class="accroche-note">Gratuite, bientôt sur le Chrome Web Store</p>
  ${categories.length ? `<p class="accroche-liens">Classements : ${categories.map((c) => `<a href="${c.fichier}">${esc(c.nom)}</a>`).join(' · ')}</p>` : ''}
</div>
${vedette || ''}
</section>
<div class="chiffres">
  <p><strong>${nbProduits}</strong> produit${nbProduits > 1 ? 's' : ''} noté${nbProduits > 1 ? 's' : ''} dans <strong>${categories.length}</strong> catégorie${categories.length > 1 ? 's' : ''}</p>
  <p><strong>${nbBoutiques}</strong> boutique${nbBoutiques > 1 ? 's' : ''} comparée${nbBoutiques > 1 ? 's' : ''} · mis à jour chaque jour</p>
</div>`;
}

// ---------- Pages ----------

// Caractéristiques d'un écran, dans l'ordre d'affichage (valeurs absentes : null)
function lignesSpecsEcran(s = {}) {
  return [
    ['Taille', s.taille && `${nombre(s.taille)} pouces`],
    ['Définition', s.resolution],
    ['Fréquence', s.frequence && `${nombre(s.frequence)} Hz`],
    ['Dalle', DALLES[s.dalle]],
    ['Temps de réponse', Number.isFinite(s.tempsReponseMs) && `${nombre(s.tempsReponseMs)} ms`],
    ['Garantie', s.garantieAns && `${s.garantieAns} an${s.garantieAns > 1 ? 's' : ''}`],
    ['Matériaux', s.materiaux && `châssis ${MATERIAUX[s.materiaux.chassis] ?? '?'}, pied ${MATERIAUX[s.materiaux.pied] ?? '?'}`],
    ['Réglages', Array.isArray(s.reglages) && s.reglages.join(', ')],
  ].map(([k, v]) => [k, v || null]);
}

// Autres catégories : la liste du moteur (caracteristiquesDe), réglée au début de construireSite().
let caracteristiquesCategorie = () => [];
function valeurCaracteristique(v, unite) {
  if (typeof v === 'boolean') return v ? 'Oui' : 'Non';
  if (typeof v === 'number' && Number.isFinite(v)) return unite ? `${nombre(v)} ${unite === 'an' && v > 1 ? 'ans' : unite}` : nombre(v);
  if (Array.isArray(v)) {
    const textes = v.filter((x) => typeof x === 'string' && x.trim());
    return textes.length ? textes.join(', ') : null;
  }
  if (typeof v === 'string' && v.trim()) return unite && /^[\d\s×x.,]+$/.test(v.trim()) ? `${v.trim()} ${unite}` : v.trim();
  return null;
}
// [nom affiché, valeur ou null] pour chaque caractéristique de la catégorie
function lignesCaracteristiques(categorie, specs) {
  if (categorie === 'ecran') return lignesSpecsEcran(specs || {});
  const s = specs || {};
  return caracteristiquesCategorie(categorie).map(([cle, titre, unite]) => [titre, valeurCaracteristique(s[cle], unite)]);
}

// Avantages et inconvénients : les critères excellents (vert) et ceux sous la note « bon produit » (rouge),
// avec la phrase du calcul qui l'explique.
const POINTS = {
  prix: ['Prix intéressant', 'Prix élevé'],
  avis: ['Très apprécié des acheteurs', 'Avis des acheteurs mitigés'],
  qualite: ['Bonne qualité pour ce prix', 'Qualité en retrait pour ce prix'],
  livraison: ['Livraison rapide et peu chère', 'Livraison lente ou chère'],
  fiabilite: ['Peu de pannes signalées', 'Fiabilité à surveiller'],
};
const EXPLICATION = {
  prix: (d) => d[d.length - 1],
  avis: (d) => d[0],
  qualite: (d) => d[1],
  livraison: (d) => d.slice(0, 2).join(' '),
  fiabilite: (d) => d.join(' '),
};
function pourEtContre(criteres) {
  const [excellent, bon] = [NIVEAUX_NOTE[0].min, NIVEAUX_NOTE[1].min];
  const point = ([k, c], i) => `<li><strong>${esc(POINTS[k]?.[i] ?? NOMS_CRITERES[k])}</strong> ${pastille(c.note)}<span>${esc(EXPLICATION[k]?.(c.details) ?? '')}</span></li>`;
  const notes = Object.entries(criteres).filter(([, c]) => c.note !== null);
  const pour = notes.filter(([, c]) => c.note >= excellent).sort((a, b) => b[1].note - a[1].note);
  const contre = notes.filter(([, c]) => c.note < bon).sort((a, b) => a[1].note - b[1].note);
  return `<div class="pour-contre">
<div class="pour"><h3>Points forts</h3>${pour.length ? `<ul>${pour.map((x) => point(x, 0)).join('')}</ul>` : `<p>Aucun critère à ${nombre(excellent)}/10 ou plus.</p>`}</div>
<div class="contre"><h3>Points faibles</h3>${contre.length ? `<ul>${contre.map((x) => point(x, 1)).join('')}</ul>` : `<p>Aucun critère sous ${nombre(bon)}/10.</p>`}</div>
</div>`;
}

// ---------- Historique du meilleur prix ----------
// Un point par jour : { date: 'AAAA-MM-JJ', prix } ou { date, indispo: true } (aucune boutique ne l'avait en stock).

const JOUR_MS = 24 * 3600 * 1000;
const jourVersTemps = (date) => Date.parse(`${date}T00:00:00Z`);
const tempsVersJour = (t) => new Date(t).toISOString().slice(0, 10);
const arrondiPrix = (n) => Math.round(n * 100) / 100;

function mediane(valeurs) {
  const v = [...valeurs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// Suites de jours consécutifs qui vérifient `test` : [{ debut, fin }] (indices inclus)
function suites(points, test) {
  const res = [];
  points.forEach((p, i) => {
    if (!test(p)) return;
    const der = res[res.length - 1];
    if (der && der.fin === i - 1) der.fin = i; else res.push({ debut: i, fin: i });
  });
  return res;
}

/**
 * Lecture de l'historique : prix habituel (médiane des jours en stock), plus bas, aujourd'hui,
 * périodes sans stock, et « pic » suspect : prix gonflé peu de temps (souvent avant une fausse promo).
 */
function analyserHistorique(points) {
  const valides = (points || []).filter((p) => p && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && (p.indispo === true || (Number.isFinite(p.prix) && p.prix > 0)))
    .sort((a, b) => a.date.localeCompare(b.date));
  const enStock = valides.filter((p) => !p.indispo);
  if (enStock.length < 2) return null;
  const habituel = arrondiPrix(mediane(enStock.map((p) => p.prix)));
  const plusBas = enStock.reduce((m, p) => (p.prix < m.prix ? p : m));
  const plusHaut = enStock.reduce((m, p) => (p.prix > m.prix ? p : m));
  const dernier = valides[valides.length - 1];
  // Pic : au moins 15 % au-dessus du prix habituel, pendant 30 jours au plus, le plus cher retenu
  const pics = suites(valides, (p) => !p.indispo && p.prix >= habituel * 1.15)
    .filter((s) => s.fin - s.debut + 1 <= 30 && s.fin - s.debut + 1 < enStock.length / 2)
    .map((s) => ({ ...s, prix: Math.max(...valides.slice(s.debut, s.fin + 1).map((p) => p.prix)), jours: s.fin - s.debut + 1 }))
    .sort((a, b) => b.prix - a.prix);
  return {
    points: valides, habituel, plusBas, plusHaut, dernier,
    aujourdhui: dernier.indispo ? null : dernier.prix,
    ecart: dernier.indispo ? null : Math.round(((dernier.prix - habituel) / habituel) * 100),
    pic: pics[0] ?? null,
    indispos: suites(valides, (p) => p.indispo),
  };
}

// Courbe d'exemple pour le site de démonstration (clairement signalée) : 6 mois autour du prix actuel
function historiqueExemple(prixActuel, graine, fin) {
  let s = [...String(graine)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) || 1;
  const hasard = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 2 ** 32; };
  const habituel = prixActuel * (1.04 + hasard() * 0.08);
  const jours = 180;
  const debutPic = 30 + Math.floor(hasard() * 25); // compté en jours depuis aujourd'hui
  const debutRupture = 95 + Math.floor(hasard() * 15);
  const debutBaisse = 125 + Math.floor(hasard() * 15);
  const points = [];
  for (let k = jours - 1; k >= 0; k--) {
    const date = tempsVersJour(jourVersTemps(fin) - k * JOUR_MS);
    let prix = habituel;
    if (k <= debutBaisse && k > debutBaisse - 18) prix = habituel * 0.86;
    if (k <= debutPic && k > debutPic - 16) prix = habituel * 1.38;
    if (k < 12) prix = prixActuel;
    if (k <= debutRupture && k > debutRupture - 6) { points.push({ date, indispo: true }); continue; }
    if (k >= 150 && k < 165) prix = habituel * 0.95;
    points.push({ date, prix: Math.round(prix) - 0.01 });
  }
  points[points.length - 1].prix = prixActuel;
  return points;
}

// Graduations rondes de l'axe des prix
function graduations(bas, haut, nombreVoulu = 4) {
  const brut = (haut - bas) / nombreVoulu;
  const puissance = 10 ** Math.floor(Math.log10(brut));
  // Le pas « rond » qui donne le nombre de graduations le plus proche de celui voulu
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * puissance)
    .reduce((m, p) => (Math.abs((haut - bas) / p - nombreVoulu) < Math.abs((haut - bas) / m - nombreVoulu) ? p : m));
  const res = [];
  for (let v = Math.ceil(bas / pas) * pas; v <= haut + 1e-9; v += pas) res.push(Math.round(v * 100) / 100);
  return res;
}

/**
 * Graphique en escalier du meilleur prix (livraison comprise), dessiné sans JavaScript.
 * Repères : prix habituel, plus bas, pic suspect, périodes sans stock.
 * Sans assez de données : une phrase honnête. Sur le site de démonstration : une courbe d'exemple signalée.
 */
function historiquePrix(points, demo, { prixActuel = null, graine = '' } = {}) {
  let exemple = false;
  if ((!points || points.length < 2) && demo && Number.isFinite(prixActuel)) {
    points = historiqueExemple(prixActuel, graine, tempsVersJour(Date.now()));
    exemple = true;
  }
  const a = analyserHistorique(points);
  if (!a) {
    return `<p class="discret-site">${demo
      ? 'Bientôt disponible : le meilleur prix sera enregistré chaque jour dès que les boutiques partenaires nous enverront leurs prix.'
      : 'Le meilleur prix est enregistré chaque jour : le graphique apparaîtra dès demain.'}</p>`;
  }
  const { habituel, plusBas, dernier, pic } = a;
  const pts = a.points;
  const t0 = jourVersTemps(pts[0].date);
  const t1 = jourVersTemps(dernier.date) + JOUR_MS; // le dernier jour occupe sa journée entière
  const prixEnStock = pts.filter((p) => !p.indispo).map((p) => p.prix);
  const [pMin, pMax] = [Math.min(...prixEnStock), Math.max(...prixEnStock)];
  const marge = (pMax - pMin) * 0.25 || pMax * 0.08;
  const ticks = graduations(Math.max(0, pMin - marge), pMax + marge);
  const [bas, haut] = [Math.min(ticks[0], pMin - marge * 0.5), Math.max(ticks[ticks.length - 1], pMax + marge * 0.4)];
  // Dessin dans un repère 1000 × 100, étiré à la taille du cadre ; les textes sont en HTML (lisibles sur téléphone)
  const X = (t) => ((t - t0) / (t1 - t0)) * 1000;
  const Y = (v) => ((haut - v) / (haut - bas)) * 100;
  const r = (n) => Math.round(n * 100) / 100;
  const pc = (n, max) => `${r(Math.min(Math.max(n / max * 100, 0), 100))}%`;
  // Étiquette posée au-dessus d'un point : centrée au milieu, alignée sur le point près des bords (jamais coupée)
  const pcEtiquette = (n) => {
    const x = Math.min(Math.max(n / 10, 0), 100);
    const dx = x < 30 ? Math.max(-50, -x * 1.6) : x > 70 ? Math.min(-50, -50 - (x - 70) * 1.66) : -50;
    return `${r(x)}%;--dx:${r(dx)}%`;
  };
  const xJour = (i) => X(jourVersTemps(pts[i].date));
  const xFin = (i) => X(jourVersTemps(pts[i].date) + JOUR_MS);

  // Escalier et surface, une partie par période en stock
  let trace = '', surface = '';
  for (const s of suites(pts, (p) => !p.indispo)) {
    let d = `M${r(xJour(s.debut))} ${r(Y(pts[s.debut].prix))}`;
    for (let i = s.debut + 1; i <= s.fin; i++) {
      if (pts[i].prix !== pts[i - 1].prix) d += `H${r(xJour(i))}V${r(Y(pts[i].prix))}`;
    }
    d += `H${r(xFin(s.fin))}`;
    trace += d;
    surface += `${d}V100H${r(xJour(s.debut))}Z`;
  }
  const bandes = [
    ...a.indispos.map((s) => `<rect class="bande-rupture" x="${r(xJour(s.debut))}" y="0" width="${r(xFin(s.fin) - xJour(s.debut))}" height="100"/>`),
    ...(pic ? [`<rect class="bande-pic" x="${r(xJour(pic.debut))}" y="0" width="${r(xFin(pic.fin) - xJour(pic.debut))}" height="100"/>`] : []),
  ].join('');
  const lignes = ticks.map((v) => `<line class="grille-ligne" x1="0" x2="1000" y1="${r(Y(v))}" y2="${r(Y(v))}"/>`).join('');

  // Étiquettes HTML posées en pourcentage du cadre
  const iBas = pts.indexOf(plusBas);
  const centre = (debut, fin) => (xJour(debut) + xFin(fin)) / 2;
  const etiquettes = [
    ...ticks.map((v) => `<span class="axe-prix" style="top:${pc(Y(v), 100)}">${esc(euros(v))}</span>`),
    `<span class="repere repere-habituel" style="top:${pc(Y(habituel), 100)}">Prix habituel ${esc(euros(habituel))}</span>`,
    `<span class="repere repere-bas" style="left:${pcEtiquette(centre(iBas, iBas))};top:${pc(Y(plusBas.prix), 100)}">Plus bas ${esc(euros(plusBas.prix))}</span>`,
    ...(pic ? [`<span class="repere repere-pic" style="left:${pcEtiquette(centre(pic.debut, pic.fin))};top:${pc(Y(pic.prix), 100)}">${esc(euros(pic.prix))} pendant ${pic.jours} jour${pic.jours > 1 ? 's' : ''} seulement</span>`] : []),
    ...a.indispos.filter((s) => s.fin - s.debut + 1 >= 3).map((s) => `<span class="repere repere-rupture" style="left:${pcEtiquette(centre(s.debut, s.fin))}">Indisponible</span>`),
  ].join('');
  const point = `<span class="point-bas" style="left:${pc(centre(iBas, iBas), 1000)};top:${pc(Y(plusBas.prix), 100)}"></span>`;

  // Dates : début de chaque mois si l'historique est long, sinon quelques jours
  const duree = (t1 - t0) / JOUR_MS;
  const dates = [];
  if (duree > 45) {
    const d = new Date(t0);
    for (let m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1)).getTime(); m < t1; m = new Date(Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)).getTime()) {
      dates.push([m + 15 * JOUR_MS < t1 ? m + 15 * JOUR_MS : m, new Date(m).toLocaleDateString('fr-FR', { month: 'short', timeZone: 'UTC' })]);
    }
  } else {
    const pas = Math.max(1, Math.ceil(duree / 5));
    for (let t = t0; t < t1; t += pas * JOUR_MS) dates.push([t + JOUR_MS / 2, new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })]);
  }
  const axeDates = dates.map(([t, texte]) => `<span style="left:${pc(X(t), 1000)}">${esc(texte)}</span>`).join('');

  const longJour = (p) => new Date(`${p.date}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
  const badge = a.ecart === null ? '<span class="ecart rupture">Indisponible aujourd\'hui</span>'
    : a.ecart <= -3 ? `<span class="ecart bon">${a.ecart} % sous le prix habituel</span>`
      : a.ecart >= 3 ? `<span class="ecart cher">+${a.ecart} % au-dessus du prix habituel</span>`
        : '<span class="ecart neutre">Au prix habituel</span>';
  const nbJours = pts.length;
  const resume = `Meilleur prix sur ${nbJours} jours : habituellement ${euros(habituel)}, au plus bas ${euros(plusBas.prix)} le ${longJour(plusBas)}${a.aujourdhui === null ? ', indisponible aujourd\'hui' : `, ${euros(a.aujourdhui)} aujourd'hui`}.`;

  return `<figure class="historique${exemple ? ' exemple' : ''}">
<div class="historique-haut">
  <div><strong>Meilleur prix, livraison comprise</strong><span>${nbJours > 60 ? `${Math.round(nbJours / 30)} derniers mois` : `${nbJours} derniers jours`}${exemple ? ' · exemple' : ''}</span></div>
  <div class="historique-prix">${badge}${a.aujourdhui === null ? '' : `<strong>${esc(euros(a.aujourdhui))}</strong>`}</div>
</div>
<div class="courbe-cadre" role="img" aria-label="${esc(resume)}">
<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">${lignes}${bandes}<path class="aire" d="${surface}"/><path class="courbe" d="${trace}"/><line class="ligne-habituel" x1="0" x2="1000" y1="${r(Y(habituel))}" y2="${r(Y(habituel))}"/></svg>
${point}${etiquettes}
<div class="axe-dates" aria-hidden="true">${axeDates}</div>
</div>
<figcaption>${exemple ? '<strong>Exemple :</strong> cette courbe est inventée pour la démonstration. ' : ''}Prix le plus bas : <strong>${euros(plusBas.prix)}</strong> le ${esc(longJour(plusBas))}. Prix habituel : <strong>${euros(habituel)}</strong> (prix médian des jours en stock).${pic ? ` Le prix est monté à ${euros(pic.prix)} pendant ${pic.jours} jour${pic.jours > 1 ? 's' : ''} : une « promotion » calculée depuis ce prix gonflé serait trompeuse.` : ''}</figcaption>
</figure>`;
}

// Tableau « ce produit contre ses alternatives » : note, prix, critères et caractéristiques
function comparaison(r, produit, proches, catalogue, ficheDe, categorie) {
  const colonnes = [{ r, p: produit, ici: true }, ...proches.map((x) => ({ r: x, p: catalogue.find((c) => c.id === x.id) }))];
  const entete = colonnes.map((c) => `<th scope="col"${c.ici ? ' class="ici"' : ''}>${c.ici ? `<span class="ce-produit">Ce produit</span>${esc(c.r.nom)}` : `<a href="${ficheDe(c.r.id)}">${esc(c.r.nom)}</a>`}</th>`).join('');
  const ligne = (titre, cellule) => `<tr><th scope="row">${titre}</th>${colonnes.map((c) => `<td${c.ici ? ' class="ici"' : ''}>${cellule(c)}</td>`).join('')}</tr>`;
  const lignes = [
    ligne('Note', (c) => (c.r.complete ? noteCarree(c.r.noteGlobale, 'petite') : '–')),
    ligne('Meilleur prix', (c) => (c.r.meilleureOffre ? `<strong>${euros(c.r.meilleureOffre.prixTotal)}</strong><br><small>chez ${esc(c.r.meilleureOffre.boutique)}</small>` : '–')),
    ...Object.keys(r.criteres).map((k) => ligne(NOMS_CRITERES[k], (c) => pastille(c.r.criteres[k]?.note ?? null))),
  ];
  // Caractéristiques : une ligne dès qu'au moins un des produits la renseigne
  {
    const specs = colonnes.map((c) => lignesCaracteristiques(categorie, c.p?.specs));
    specs[0].forEach(([titre], i) => {
      if (specs.some((s) => s[i][1])) lignes.push(ligne(esc(titre), (c) => esc(specs[colonnes.indexOf(c)][i][1] ?? '–')));
    });
  }
  return `<div class="defilant"><table class="comparaison"><thead><tr><th></th>${entete}</tr></thead><tbody>${lignes.join('')}</tbody></table></div>`;
}

// Petite carte d'un produit similaire
function carteAlternative(x, produit, ficheDe, reference) {
  const o = x.meilleureOffre;
  const ecart = reference?.complete ? Math.round((x.noteGlobale - reference.noteGlobale) * 10) / 10 : null;
  return `<li class="alternative">
  <div class="alternative-haut">${photo(produit?.image, x.nom, 'petite')}${noteCarree(x.noteGlobale, 'petite')}</div>
  <h3><a href="${ficheDe(x.id)}">${esc(x.nom)}</a></h3>
  <p><small class="niveau-titre ${niveau(x.noteGlobale)}">${esc(niveauDe(x.noteGlobale).titre)}</small>${ecart ? ` · ${ecart > 0 ? `${nombre(ecart)} point${Math.abs(ecart) >= 2 ? 's' : ''} de plus` : `${nombre(-ecart)} point${Math.abs(ecart) >= 2 ? 's' : ''} de moins`}` : ecart === 0 ? ' · même note' : ''}</p>
  ${o ? `<p class="alternative-prix"><strong>${euros(o.prixTotal)}</strong> chez ${esc(o.boutique)}</p>` : ''}
  <div class="actions">${boutonOffre(o)}</div>
</li>`;
}

function pageFiche(produit, notes, ficheDe, categorie, { proches = [], catalogue = [], points = null, demo = true } = {}) {
  const p = notes.polyvalent;
  const ecran = Boolean(notes.jeu); // les écrans ont une note par usage
  const lignesSpecs = lignesCaracteristiques(categorie.id, produit.specs).filter(([, v]) => v);

  const valeur = (r) => (r.complete ? noteCarree(r.noteGlobale, 'petite') : '<span class="pastille vide">Données insuffisantes</span>');
  const n = p.complete ? niveauDe(p.noteGlobale) : null;
  const notesUsages = !ecran ? '' : Object.entries(USAGES).map(([u, def]) => `<li><a href="${def.fichier}">${esc(def.court)}</a>${valeur(notes[u])}</li>`).join('');

  const criteres = Object.entries(p.criteres).map(([k, c]) => `<section class="critere">
  <div class="critere-haut"><h3>${NOMS_CRITERES[k]}</h3>${pastille(c.note)}</div>
  ${c.note === null ? '' : `<span class="barre large-barre"><span class="${niveau(c.note)}" style="width:${Math.round(c.note * 10)}%"></span></span>`}
  <ul>${c.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
</section>`).join('');

  return `<p class="fil"><a href="index.html">Accueil</a> › <a href="${categorie.fichier}">${esc(categorie.nom)}</a> › ${esc(produit.nom)}</p>
<div class="fiche-haut">
${photo(produit.image, produit.nom, 'grande')}
<h1>${esc(produit.nom)}</h1>
</div>
${n ? `<div class="verdict">${noteCarree(p.noteGlobale)}<div><strong class="niveau-titre ${n.id}">${esc(n.titre)}</strong><span>${esc(n.phrase)}${ecran ? ' Note pour un usage polyvalent.' : ''}</span></div></div>` : ''}
${ecran ? `<ul class="notes-usages">${notesUsages}</ul>` : ''}
${p.complete ? `<p class="confiance">Confiance dans la note : ${esc(p.confiance)}.</p>` : `<p class="confiance">Note globale non calculée : ${p.criteresManquants.length + p.criteresPartiels.length} critère(s) incomplet(s).</p>`}

<h2>Avantages et inconvénients</h2>
${pourEtContre(p.criteres)}

<h2>Offres des marchands</h2>
${tableauOffres(produit.offres)}

<h2>Historique des prix</h2>
${historiquePrix(points, demo, { prixActuel: p.meilleureOffre?.prixTotal ?? null, graine: produit.id })}

<h2>Analyse détaillée de la note</h2>
<p>${ecran ? 'Notes calculées pour un usage polyvalent. ' : ''}<a href="methode.html">Comment sont-elles calculées ?</a></p>
${criteres}
${proches.length ? `
<h2>Comparaison avec les produits similaires</h2>
<p class="intro">Les produits de la même catégorie au prix le plus proche${ecran ? ' et à la taille la plus proche' : produit.specs?.type ? ', du même type en priorité' : ''}.</p>
${comparaison(p, produit, proches, catalogue, ficheDe, categorie.id)}

<h2>Alternatives</h2>
<ul class="alternatives">${proches.map((x) => carteAlternative(x, catalogue.find((c) => c.id === x.id), ficheDe, p)).join('')}</ul>` : `${lignesSpecs.length ? `
<h2>Caractéristiques</h2>
<table class="specs"><tbody>${lignesSpecs.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : ''}`}`;
}

function pageMethode(moteur) {
  const usages = Object.keys(USAGES);
  const lignes = Object.keys(NOMS_CRITERES).map((k) =>
    `<tr><th>${NOMS_CRITERES[k]}</th>${usages.map((u) => `<td>${pourcent(moteur.POIDS_PAR_USAGE[u][k])}</td>`).join('')}</tr>`).join('');
  const generique = Object.keys(moteur.POIDS_GENERIQUE).map((k) =>
    `<tr><th>${NOMS_CRITERES[k]}</th><td>${pourcent(moteur.POIDS_GENERIQUE[k])}</td></tr>`).join('');
  return `<h1>Comment nous notons</h1>
<p>Chaque produit reçoit une note sur 10, calculée automatiquement. Il n'est comparé qu'aux produits de sa catégorie : un casque avec des casques, un aspirateur avec des aspirateurs.</p>
${legendeNiveaux()}

<h2>Tous les produits : 4 critères</h2>
<dl class="definitions">
  <dt>Prix</dt><dd>Le prix livraison comprise de la meilleure offre, comparé aux prix du même produit dans les autres boutiques suivies.</dd>
  <dt>Avis</dt><dd>La note moyenne des acheteurs, corrigée selon le nombre d'avis, et la part d'avis à 1 étoile.</dd>
  <dt>Livraison</dt><dd>Frais et délai annoncés, et avis des acheteurs sur la livraison.</dd>
  <dt>Fiabilité</dt><dd>Pannes et défauts signalés par les acheteurs, et sérieux de la boutique (note, vente directe, délai de retour).</dd>
</dl>
<table class="poids"><thead><tr><th></th><th>Poids</th></tr></thead><tbody>${generique}</tbody></table>

<h2>Les écrans PC : 5 critères</h2>
<p>Pour les écrans, nous ajoutons la qualité, et le prix est comparé à celui des écrans aux caractéristiques proches.</p>
<dl class="definitions">
  <dt>Qualité</dt><dd>Matériaux, dalle, réglages, garantie et performances, plus ce que disent les acheteurs de la fabrication, comparés à ce qu'on peut attendre à ce prix.</dd>
</dl>
<p>Le poids de chaque critère dépend de l'usage choisi :</p>
<table class="poids"><thead><tr><th></th>${usages.map((u) => `<th>${esc(USAGES[u].court)}</th>`).join('')}</tr></thead><tbody>${lignes}</tbody></table>

<h2>Quand il manque des données</h2>
<p>Si un critère ne peut pas être calculé (par exemple pas assez d'avis ou de délai de livraison connu), nous l'indiquons « non disponible ». Un produit n'est classé que si tous ses critères sont complets : nous préférons ne pas le classer plutôt que d'inventer une note.</p>

<h2>D'où viennent les données</h2>
<p>Les prix, frais de livraison et disponibilités proviennent des flux produits que les boutiques fournissent officiellement à leurs partenaires d'affiliation. Les avis proviennent uniquement de sources qui autorisent leur réutilisation. Nous ne copions pas automatiquement le contenu de sites qui l'interdisent.</p>

<h2 id="affiliation">Liens affiliés et classement</h2>
<div class="encadre">
  <p>Les boutons « Voir l'offre » peuvent être des liens affiliés : si vous achetez après avoir cliqué, la boutique peut nous verser une commission, sans surcoût pour vous. C'est ce qui finance le site.</p>
  <p><strong>Aucune boutique ne paie pour être classée ou mieux notée.</strong> Les produits sont classés uniquement selon leur note sur 10. Pour chaque produit, l'offre mise en avant est la moins chère livraison comprise, parmi les boutiques bien notées que nous suivons. Les boutiques suivies ne couvrent pas tout le marché.</p>
</div>`;
}

function pageExtension() {
  return `<h1>L'extension Chrome Compara</h1>
<p class="bandeau-info"><strong>Bientôt disponible.</strong> L'extension est en cours de développement et pas encore publiée sur le Chrome Web Store.</p>
<p>Avec l'extension, vous voyez la note d'un produit directement sur la page de la boutique où vous êtes, sans revenir sur ce site.</p>
<h2>Comment ça marche</h2>
<ol>
  <li>Vous êtes sur la page d'un produit dans une boutique suivie.</li>
  <li>Un badge apparaît sur la photo du produit avec sa note sur 10.</li>
  <li>Un clic sur le badge ouvre l'extension : la note, les meilleurs prix chez les autres marchands et les produits similaires.</li>
  <li>Le bouton « Voir l'analyse complète » ouvre la fiche du produit sur ce site : détail de la note, avantages et inconvénients, comparaison, historique des prix et alternatives.</li>
</ol>
<p>Sur les autres sites, rien n'apparaît : un clic sur l'icône de l'extension affiche les produits les mieux notés, par catégorie. L'extension ne suit pas votre navigation et n'enregistre rien. <a href="confidentialite.html">Politique de confidentialité</a></p>`;
}

function pageConfidentialite() {
  return `<h1>Politique de confidentialité</h1>
<h2>Sur ce site</h2>
<p>Ce site ne crée pas de compte, n'utilise pas de cookies publicitaires et ne contient pas d'outil de mesure d'audience. L'hébergeur (GitHub Pages) peut enregistrer des données techniques de connexion, comme l'adresse IP, pour assurer la sécurité du service.</p>
<p>Quand vous cliquez sur un lien affilié, vous quittez ce site. La plateforme d'affiliation et la boutique peuvent alors déposer leurs propres cookies, selon leur propre politique de confidentialité, pour savoir que vous venez de chez nous.</p>
<h2>Dans l'extension Chrome</h2>
<p>Sur les sites des boutiques suivies (Fnac, Darty, Cdiscount, GrosBill, Samsung, E.Leclerc et Dyson), l'extension lit automatiquement la page ouverte, seulement pour y chercher le code-barres du produit et afficher sa note. Sur les autres sites, elle ne lit la page que si vous cliquez sur son icône. Ce code-barres reste sur votre ordinateur : l'extension ne l'envoie nulle part, n'enregistre pas votre historique et ne vend aucune donnée.</p>
<p>L'extension garde seulement, sur votre ordinateur, vos choix d'affichage : la catégorie et, pour les écrans, l'usage (polyvalent, jeu ou bureautique).</p>
<p>Les photos des produits sont affichées directement depuis les serveurs des boutiques, qui les fournissent à leurs partenaires : comme pour toute image sur le web, la boutique voit alors l'adresse IP qui la demande (sans savoir de quelle page vous venez).</p>
<p>À l'ouverture, l'extension télécharge la liste des notes et des prix depuis ce site (fichier donnees.json). Ce téléchargement ne contient aucune information sur vous ; comme pour toute page web, l'hébergeur voit l'adresse IP qui le demande.</p>
<p>Cette politique sera mise à jour avant toute évolution qui changerait ce fonctionnement.</p>
<h2 id="contact">Contact</h2>
<p>Pour toute question : <a class="lien-contact" href="mentions-legales.html">voir les mentions légales</a>.</p>`;
}

function pageMentions() {
  return `<h1>Mentions légales</h1>
<h2>Éditeur</h2>
<p>Ce site est édité à titre non professionnel. Conformément à la loi, l'identité de l'éditeur a été communiquée à l'hébergeur.</p>
<p>Contact : <a class="lien-contact" href="confidentialite.html">voir la politique de confidentialité</a>.</p>
<h2>Hébergeur</h2>
<p>GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.</p>
<h2>Liens affiliés</h2>
<p>Certains liens vers les boutiques sont des liens affiliés. <a href="methode.html#affiliation">En savoir plus.</a></p>`;
}

// ---------- Assemblage ----------

// Nom de la page de chaque produit (unique). L'extension s'en sert aussi pour le bouton « Voir l'analyse complète ».
function fichesDuCatalogue(catalogue, moteur) {
  const fiches = new Map();
  const prises = new Set();
  for (const p of catalogue) {
    const prefixe = moteur.categorieDe(p) === 'ecran' ? 'ecran' : 'produit';
    const base = slug(p.nom) || slug(p.id);
    let fichier = `${prefixe}-${base}.html`;
    for (let i = 2; prises.has(fichier); i++) fichier = `${prefixe}-${base}-${i}.html`;
    prises.add(fichier);
    fiches.set(p.id, fichier);
  }
  return fiches;
}

function construireSite({ catalogue, revendeurs, moteur, articlesMoment = [], historique = null, maintenant = new Date(), demo = true }) {
  NIVEAUX_NOTE = moteur.NIVEAUX;
  caracteristiquesCategorie = moteur.caracteristiquesDe;
  const usages = Object.keys(USAGES);
  const ecrans = catalogue.filter((p) => moteur.categorieDe(p) === 'ecran');
  // Les classements gardent la photo de chaque produit (venue du flux de la boutique)
  const images = new Map(catalogue.map((p) => [p.id, p.image]));
  const classer = (usage, categorie) => moteur.classer(catalogue, revendeurs, usage, categorie)
    .map((r) => (images.get(r.id) ? { ...r, image: images.get(r.id) } : r));
  const resultats = Object.fromEntries(usages.map((u) => [u, classer(u, 'ecran')]));

  // Une page par catégorie présente (écrans d'abord)
  const categories = moteur.categoriesDu(catalogue).map((id) => ({
    id,
    nom: moteur.nomCategorie(id),
    fichier: id === 'ecran' ? USAGES.polyvalent.fichier : `meilleurs-${slug(moteur.nomCategorie(id))}.html`,
    resultats: id === 'ecran' ? resultats.polyvalent : classer('polyvalent', id),
  }));
  const categorieDe = (p) => categories.find((c) => c.id === moteur.categorieDe(p));

  const fiches = fichesDuCatalogue(catalogue, moteur);
  const ficheDe = (id) => fiches.get(id);

  // Écrans : un classement par taille présente
  const tailles = [...new Set(ecrans.map((p) => p.specs?.taille).filter(Number.isFinite))]
    .sort((a, b) => a - b)
    .map((taille) => ({ taille, fichier: `meilleurs-ecrans-${String(taille).replace('.', '-')}-pouces.html` }));

  const pages = {
    categories,
    ecrans: ecrans.length ? [...Object.values(USAGES).map((u) => [u.fichier, u.court]), ...tailles.map((t) => [t.fichier, `${nombre(t.taille)}"`])] : [],
  };
  const fichiers = {};
  const ajouter = (fichier, titre, description, contenu) => {
    fichiers[fichier] = gabarit({ titre, description, fichier, contenu, pages, demo, maintenant });
  };
  const vide = 'Pas encore assez de données pour établir ce classement.';

  // Accueil : accroche, articles du moment, puis les 3 mieux notés de chaque catégorie
  const sections = categories.map((c) => `<section class="categorie-accueil">
<div class="categorie-titre"><h2>${esc(c.nom)}</h2><a class="voir-tout" href="${c.fichier}">Tout le classement ${esc(c.nom)} ›</a></div>
${classement(c.resultats, ficheDe, vide, 3, false)}
</section>`).join('');
  // Le produit mis en avant : la meilleure note parmi les premiers de chaque catégorie
  let vedette = null;
  for (const c of categories) {
    const premier = c.resultats.find((r) => r.complete);
    if (premier && (!vedette || premier.noteGlobale > vedette.r.noteGlobale)) vedette = { r: premier, c };
  }
  const boutiques = new Set(catalogue.flatMap((p) => (p.offres || []).map((o) => o.boutique)));
  ajouter('index.html', `${NOM_SITE} : les meilleurs produits notés sur 10`,
    'Les produits les mieux notés sur 10 par catégorie, avec le meilleur prix livraison comprise.',
    `${accroche({
      vedette: vedette && carteVedette(vedette.r, catalogue.find((p) => p.id === vedette.r.id), vedette.c, ficheDe),
      categories, nbProduits: catalogue.length, nbBoutiques: boutiques.size,
    })}
${blocMoment(articlesMoment)}
<h2 class="titre-section">Les mieux notés, par catégorie</h2>
<p class="intro">Chaque produit est noté sur 10 selon le prix, les avis, la livraison et la fiabilité, et comparé seulement aux produits de sa catégorie.</p>
${legendeNiveaux()}
${sections || `<p>${vide}</p>`}`);

  if (ecrans.length) {
    for (const u of usages) {
      const def = USAGES[u];
      ajouter(def.fichier, def.titre, `${def.intro} Note sur 10, prix livraison comprise et comparaison des boutiques.`,
        `<h1>${esc(def.titre)}</h1>
${sousMenu(pages, def.fichier)}
<p class="intro">${esc(def.intro)} Chaque écran est noté sur 10 selon le prix, les avis, la qualité, la livraison et la fiabilité.</p>
${classement(resultats[u], ficheDe, vide)}`);
    }

    for (const { taille, fichier } of tailles) {
      const titre = `Meilleurs écrans PC ${nombre(taille)} pouces`;
      const ids = new Set(ecrans.filter((p) => p.specs?.taille === taille).map((p) => p.id));
      ajouter(fichier, titre, `Les écrans PC ${nombre(taille)} pouces les mieux notés sur 10, prix livraison comprise.`,
        `<h1>${esc(titre)}</h1>
${sousMenu(pages, fichier)}
<p class="intro">Classement pour un usage polyvalent, parmi les écrans de ${nombre(taille)} pouces que nous suivons.</p>
${classement(resultats.polyvalent.filter((r) => ids.has(r.id)), ficheDe, vide)}`);
    }
  }

  for (const c of categories.filter((x) => x.id !== 'ecran')) {
    const titre = `${c.nom} : les mieux notés`;
    ajouter(c.fichier, titre, `Les produits ${c.nom} les mieux notés sur 10, prix livraison comprise et comparaison des boutiques.`,
      `<h1>${esc(titre)}</h1>
<p class="intro">Chaque produit est noté sur 10 selon le prix, les avis, la livraison et la fiabilité, comparé aux autres produits ${esc(c.nom)} que nous suivons.</p>
${classement(c.resultats, ficheDe, vide)}`);
  }

  for (const p of catalogue) {
    const c = categorieDe(p);
    const notes = c.id === 'ecran'
      ? Object.fromEntries(usages.map((u) => [u, resultats[u].find((r) => r.id === p.id)]))
      : { polyvalent: c.resultats.find((r) => r.id === p.id) };
    const n = notes.polyvalent;
    const resume = n.complete ? `noté ${nombre(n.noteGlobale)}/10` : 'note en cours de calcul';
    ajouter(ficheDe(p.id), `${p.nom} : avis, note et meilleur prix`,
      `${p.nom} ${resume} : détail de la note, avis des acheteurs et comparaison des prix livraison comprise.`,
      pageFiche(p, notes, ficheDe, c, {
        proches: moteur.similaires(p.id, c.id === 'ecran' ? resultats.polyvalent : c.resultats, catalogue, 3),
        catalogue, demo,
        points: historique?.produits?.[String(p.ean || p.id)] ?? null,
      }));
  }

  // Toutes les catégories, rangées par famille (les catégories sans famille connue vont dans « Autres »)
  if (categories.length > 1) {
    const familles = moteur.FAMILLES ?? [];
    const rangees = new Set(familles.flatMap(([, ids]) => ids));
    const groupes = [...familles, ['Autres', categories.map((c) => c.id).filter((id) => !rangees.has(id))]]
      .map(([nom, ids]) => [nom, ids.map((id) => categories.find((c) => c.id === id)).filter(Boolean)])
      .filter(([, liste]) => liste.length);
    const nbDe = (c) => catalogue.filter((p) => moteur.categorieDe(p) === c.id).length;
    ajouter('categories.html', 'Toutes les catégories', 'Toutes les catégories de produits notés sur 10 par Compara.',
      `<h1>Toutes les catégories</h1>
<p class="intro">Chaque produit est comparé seulement aux produits de sa catégorie.</p>
${groupes.map(([nom, liste]) => `<section class="famille">
<h2>${esc(nom)}</h2>
<ul class="liste-categories">${liste.map((c) => `<li><a href="${c.fichier}">${esc(c.nom)}</a> <small>${nbDe(c)} produit${nbDe(c) > 1 ? 's' : ''}</small></li>`).join('')}</ul>
</section>`).join('\n')}`);
  }

  ajouter('methode.html', 'Méthode de notation', 'Comment les produits sont notés sur 10, d\'où viennent les données et comment fonctionnent les liens affiliés.', pageMethode(moteur));
  ajouter('extension.html', 'Extension Chrome', 'Voir la note d\'un produit directement sur la page de la boutique, avec l\'extension Chrome Compara.', pageExtension());
  ajouter('confidentialite.html', 'Politique de confidentialité', 'Données personnelles : ce que font ce site et l\'extension Chrome Compara.', pageConfidentialite());
  ajouter('mentions-legales.html', 'Mentions légales', 'Mentions légales du site Compara.', pageMentions());

  return fichiers;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { construireSite, fichesDuCatalogue, slug, analyserHistorique };
else globalThis.ConstruireSite = { construireSite, fichesDuCatalogue, slug, analyserHistorique };
