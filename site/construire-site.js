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

// Couleur de la note : vert (bon), orange (moyen), rouge (faible)
const niveau = (note) => (note >= 7 ? 'bon' : note >= 5 ? 'moyen' : 'faible');
const pastille = (note) => (note === null
  ? '<span class="pastille vide">–</span>'
  : `<span class="pastille ${niveau(note)}">${nombre(note)}<small>/10</small></span>`);

// ---------- Morceaux de page ----------

function liens(liste, actif) {
  return `<ul>${liste.map(([f, t]) => `<li><a href="${f}"${f === actif ? ' aria-current="page"' : ''}>${esc(t)}</a></li>`).join('')}</ul>`;
}

// Menu principal : une entrée par catégorie (les pages écrans comptent comme « Écrans PC »)
function menu(pages, actif) {
  const pageEcran = pages.ecrans.some(([f]) => f === actif);
  const liste = [
    ...pages.categories.map((c) => [c.fichier, c.nom]),
    ['methode.html', 'Méthode'],
    ['extension.html', 'Extension'],
  ];
  return `<nav aria-label="Catégories">${liens(liste, pageEcran ? USAGES.polyvalent.fichier : actif)}</nav>`;
}

// Sous-menu des écrans : usages et tailles
const sousMenu = (pages, actif) => `<nav class="sous-menu" aria-label="Classements des écrans">${liens(pages.ecrans, actif)}</nav>`;

// Même logo que l'extension (popup.html)
const LOGO = `<svg class="logo-image" viewBox="0 0 32 32" aria-hidden="true">
<rect width="32" height="32" rx="8" class="logo-fond"/>
<path d="M21.2 11.2A7 7 0 1 0 21.2 20.8" class="logo-trait"/>
</svg>`;

function gabarit({ titre, description, fichier, contenu, pages, demo, maintenant }) {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}${fichier === 'index.html' ? '' : ` | ${NOM_SITE}`}</title>
<meta name="description" content="${esc(description)}">
${demo ? '<meta name="robots" content="noindex">\n' : ''}<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="style.css">
</head>
<body>
<header class="entete">
  <a class="logo" href="index.html">${LOGO}<span><strong>${NOM_SITE}</strong><small>Le meilleur choix, noté sur 10</small></span></a>
  ${menu(pages, fichier)}
</header>
${demo ? '<p class="demo"><strong>Site en construction.</strong> Les produits, prix, boutiques et avis de cette version sont inventés pour la démonstration.</p>' : ''}
<main>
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
    <h3><a href="${ficheDe(r.id)}">${esc(r.nom)}</a></h3>
    ${pastille(r.noteGlobale)}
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

// ---------- Pages ----------

function pageFiche(produit, notes, ficheDe, categorie) {
  const p = notes.polyvalent;
  const ecran = Boolean(notes.jeu); // les écrans ont une note par usage
  const s = produit.specs || {};
  const lignesSpecs = [
    ['Taille', s.taille && `${nombre(s.taille)} pouces`],
    ['Définition', s.resolution],
    ['Fréquence', s.frequence && `${nombre(s.frequence)} Hz`],
    ['Dalle', DALLES[s.dalle]],
    ['Temps de réponse', Number.isFinite(s.tempsReponseMs) && `${nombre(s.tempsReponseMs)} ms`],
    ['Garantie', s.garantieAns && `${s.garantieAns} an${s.garantieAns > 1 ? 's' : ''}`],
    ['Matériaux', s.materiaux && `châssis ${MATERIAUX[s.materiaux.chassis] ?? '?'}, pied ${MATERIAUX[s.materiaux.pied] ?? '?'}`],
    ['Réglages', Array.isArray(s.reglages) && s.reglages.join(', ')],
  ].filter(([, v]) => v);

  const valeur = (r) => (r.complete ? pastille(r.noteGlobale) : '<span class="pastille vide">Données insuffisantes</span>');
  const notesUsages = ecran
    ? Object.entries(USAGES).map(([u, def]) => `<li><a href="${def.fichier}">${esc(def.court)}</a>${valeur(notes[u])}</li>`).join('')
    : `<li>Note globale${valeur(p)}</li>`;

  const criteres = Object.entries(p.criteres).map(([k, c]) => `<section class="critere">
  <div class="critere-haut"><h3>${NOMS_CRITERES[k]}</h3>${pastille(c.note)}</div>
  <ul>${c.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
</section>`).join('');

  return `<p class="fil"><a href="index.html">Accueil</a> › <a href="${categorie.fichier}">${esc(categorie.nom)}</a> › ${esc(produit.nom)}</p>
<div class="fiche-haut">
${photo(produit.image, produit.nom, 'grande')}
<h1>${esc(produit.nom)}</h1>
</div>
<ul class="notes-usages">${notesUsages}</ul>
${p.complete ? `<p class="confiance">Confiance dans la note : ${esc(p.confiance)}.</p>` : `<p class="confiance">Note globale non calculée : ${p.criteresManquants.length + p.criteresPartiels.length} critère(s) incomplet(s).</p>`}

<h2>Où l'acheter</h2>
${tableauOffres(produit.offres)}

<h2>Le détail de la note</h2>
<p>${ecran ? 'Notes calculées pour un usage polyvalent. ' : ''}<a href="methode.html">Comment sont-elles calculées ?</a></p>
${criteres}
${lignesSpecs.length ? `
<h2>Caractéristiques</h2>
<table class="specs"><tbody>${lignesSpecs.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : ''}`;
}

function pageMethode(moteur) {
  const usages = Object.keys(USAGES);
  const lignes = Object.keys(NOMS_CRITERES).map((k) =>
    `<tr><th>${NOMS_CRITERES[k]}</th>${usages.map((u) => `<td>${pourcent(moteur.POIDS_PAR_USAGE[u][k])}</td>`).join('')}</tr>`).join('');
  const generique = Object.keys(moteur.POIDS_GENERIQUE).map((k) =>
    `<tr><th>${NOMS_CRITERES[k]}</th><td>${pourcent(moteur.POIDS_GENERIQUE[k])}</td></tr>`).join('');
  return `<h1>Comment nous notons</h1>
<p>Chaque produit reçoit une note sur 10, calculée automatiquement. Il n'est comparé qu'aux produits de sa catégorie : un casque avec des casques, un aspirateur avec des aspirateurs.</p>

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
  <li>Une petite bulle apparaît en bas à droite avec sa note sur 10.</li>
  <li>Un clic sur la bulle ouvre l'extension : les prix de ce produit dans les autres boutiques et les produits mieux notés de la même catégorie.</li>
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

function construireSite({ catalogue, revendeurs, moteur, articlesMoment = [], maintenant = new Date(), demo = true }) {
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

  // Une fiche par produit, au nom unique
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

  // Accueil : les 3 mieux notés de chaque catégorie
  const sections = categories.map((c) => `<section>
<h2>${esc(c.nom)}</h2>
${classement(c.resultats, ficheDe, vide, 3, false)}
<p class="voir-tout"><a href="${c.fichier}">Tout le classement ${esc(c.nom)} ›</a></p>
</section>`).join('');
  ajouter('index.html', `${NOM_SITE} : les meilleurs produits notés sur 10`,
    'Les produits les mieux notés sur 10 par catégorie, avec le meilleur prix livraison comprise.',
    `<h1>Les meilleurs produits, notés sur 10</h1>
${blocMoment(articlesMoment)}
<p class="intro">Chaque produit est noté sur 10 selon le prix, les avis, la livraison et la fiabilité, et comparé seulement aux produits de sa catégorie.</p>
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
      pageFiche(p, notes, ficheDe, c));
  }

  ajouter('methode.html', 'Méthode de notation', 'Comment les produits sont notés sur 10, d\'où viennent les données et comment fonctionnent les liens affiliés.', pageMethode(moteur));
  ajouter('extension.html', 'Extension Chrome', 'Voir la note d\'un produit directement sur la page de la boutique, avec l\'extension Chrome Compara.', pageExtension());
  ajouter('confidentialite.html', 'Politique de confidentialité', 'Données personnelles : ce que font ce site et l\'extension Chrome Compara.', pageConfidentialite());
  ajouter('mentions-legales.html', 'Mentions légales', 'Mentions légales du site Compara.', pageMentions());

  return fichiers;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { construireSite, slug };
else globalThis.ConstruireSite = { construireSite, slug };
