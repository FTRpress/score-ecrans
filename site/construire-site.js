'use strict';
/**
 * Construit les pages du site comparateur à partir du catalogue noté par moteur-score.js.
 * Pages statiques (du HTML simple) : Google les lit facilement et l'hébergement est gratuit.
 *
 * construireSite({ catalogue, revendeurs, moteur, maintenant, demo }) → { 'nom.html': '<html…>' }
 */

// ---------- Réglages ----------

const NOM_SITE = 'Score écrans';
const NOMBRE_PAR_CLASSEMENT = 10;

const USAGES = {
  polyvalent: { fichier: 'index.html', titre: 'Meilleurs écrans PC : le classement noté sur 10', court: 'Tous usages',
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

function menu(pages, actif) {
  const liens = [
    ...Object.values(USAGES).map((u) => [u.fichier, u.court]),
    ...pages.tailles.map((t) => [t.fichier, `${t.taille}"`]),
    ['methode.html', 'Méthode'],
    ['extension.html', 'Extension'],
  ];
  return `<nav aria-label="Classements"><ul>${liens.map(([f, t]) =>
    `<li><a href="${f}"${f === actif ? ' aria-current="page"' : ''}>${esc(t)}</a></li>`).join('')}</ul></nav>`;
}

// Même logo que l'extension (popup.html) : un écran avec des barres de notes
const LOGO = `<svg class="logo-image" viewBox="0 0 32 32" aria-hidden="true">
<rect width="32" height="32" rx="8" class="logo-fond"/>
<rect x="5.5" y="7.5" width="21" height="14" rx="2.5" class="logo-trait"/>
<path d="M12 25.5h8M16 21.5v4M11 18v-2M14.3 18v-3.5M17.7 18v-5M21 18v-6.5" class="logo-trait"/>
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
${demo ? '<p class="demo"><strong>Site en construction.</strong> Les écrans, prix, boutiques et avis de cette version sont inventés pour la démonstration.</p>' : ''}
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

function carte(r, rang, ficheDe) {
  const o = r.meilleureOffre;
  const criteres = Object.entries(r.criteres).map(([k, c]) =>
    `<li><span>${NOMS_CRITERES[k]}</span>${pastille(c.note)}</li>`).join('');
  return `<li class="carte">
  <div class="carte-haut">
    <span class="rang">${rang}</span>
    <h3><a href="${ficheDe(r.id)}">${esc(r.nom)}</a></h3>
    ${pastille(r.noteGlobale)}
  </div>
  ${o ? `<p class="offre"><strong>${euros(o.prixTotal)}</strong> livraison comprise chez ${esc(o.boutique)}, ${delai(o)}</p>` : '<p class="offre">Aucune offre comparable pour le moment.</p>'}
  <ul class="mini-criteres">${criteres}</ul>
  <div class="actions">${boutonOffre(o)}<a class="secondaire" href="${ficheDe(r.id)}">Pourquoi cette note ?</a></div>
</li>`;
}

function classement(resultats, ficheDe, vide) {
  const classes = resultats.filter((r) => r.complete).slice(0, NOMBRE_PAR_CLASSEMENT);
  const autres = resultats.filter((r) => !r.complete);
  let html = classes.length
    ? `<ol class="classement">${classes.map((r, i) => carte(r, i + 1, ficheDe)).join('')}</ol>`
    : `<p>${esc(vide)}</p>`;
  if (autres.length) {
    html += `<h2>Non classés : données insuffisantes</h2>
<p>Ces écrans n'ont pas les 5 critères complets. Nous préférons ne pas les classer plutôt que d'inventer une note.</p>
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

function blocSemaine(produit) {
  if (!produit?.offres?.length) return '';
  return `<section class="semaine">
<p class="etiquette">Le produit de la semaine</p>
<h2>${esc(produit.nom)}</h2>
<p>Où l'acheter au meilleur prix, livraison comprise :</p>
${tableauOffres(produit.offres)}
<p class="mention">Produit choisi par la rédaction. Comparaison sur le prix uniquement, parmi les boutiques suivies et les offres en stock.</p>
</section>`;
}

// ---------- Pages ----------

function pageFiche(produit, notes, ficheDe) {
  const p = notes.polyvalent;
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

  const notesUsages = Object.entries(USAGES).map(([u, def]) => {
    const r = notes[u];
    const valeur = r.complete ? pastille(r.noteGlobale) : '<span class="pastille vide">Données insuffisantes</span>';
    return `<li><a href="${def.fichier}">${esc(def.court)}</a>${valeur}</li>`;
  }).join('');

  const criteres = Object.entries(p.criteres).map(([k, c]) => `<section class="critere">
  <div class="critere-haut"><h3>${NOMS_CRITERES[k]}</h3>${pastille(c.note)}</div>
  <ul>${c.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
</section>`).join('');

  return `<p class="fil"><a href="index.html">Classement</a> › ${esc(produit.nom)}</p>
<h1>${esc(produit.nom)}</h1>
<ul class="notes-usages">${notesUsages}</ul>
${p.complete ? `<p class="confiance">Confiance dans la note : ${esc(p.confiance)}.</p>` : `<p class="confiance">Note globale non calculée : ${p.criteresManquants.length + p.criteresPartiels.length} critère(s) incomplet(s).</p>`}

<h2>Où l'acheter</h2>
${tableauOffres(produit.offres)}

<h2>Le détail de la note</h2>
<p>Notes calculées pour un usage polyvalent. <a href="methode.html">Comment sont-elles calculées ?</a></p>
${criteres}

<h2>Caractéristiques</h2>
<table class="specs"><tbody>${lignesSpecs.map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
}

function pageMethode(moteur) {
  const usages = Object.keys(USAGES);
  const lignes = Object.keys(NOMS_CRITERES).map((k) =>
    `<tr><th>${NOMS_CRITERES[k]}</th>${usages.map((u) => `<td>${pourcent(moteur.POIDS_PAR_USAGE[u][k])}</td>`).join('')}</tr>`).join('');
  return `<h1>Comment nous notons les écrans</h1>
<p>Chaque écran reçoit une note sur 10, calculée automatiquement à partir de 5 critères. La même méthode s'applique à tous les écrans.</p>

<h2>Les 5 critères</h2>
<dl class="definitions">
  <dt>Prix</dt><dd>Le prix livraison comprise de la meilleure offre, comparé à celui des écrans aux caractéristiques proches.</dd>
  <dt>Avis</dt><dd>La note moyenne des acheteurs, corrigée selon le nombre d'avis, et la part d'avis à 1 étoile.</dd>
  <dt>Qualité</dt><dd>Matériaux, dalle, réglages, garantie et performances, plus ce que disent les acheteurs de la fabrication, comparés à ce qu'on peut attendre à ce prix.</dd>
  <dt>Livraison</dt><dd>Frais et délai annoncés, et avis des acheteurs sur la livraison.</dd>
  <dt>Fiabilité</dt><dd>Pannes et défauts signalés par les acheteurs, et sérieux de la boutique (note, vente directe, délai de retour).</dd>
</dl>

<h2>Le poids de chaque critère</h2>
<p>Il dépend de l'usage choisi :</p>
<table class="poids"><thead><tr><th></th>${usages.map((u) => `<th>${esc(USAGES[u].court)}</th>`).join('')}</tr></thead><tbody>${lignes}</tbody></table>

<h2>Quand il manque des données</h2>
<p>Si un critère ne peut pas être calculé (par exemple pas assez d'avis ou de délai de livraison connu), nous l'indiquons « non disponible ». Un écran n'est classé que si ses 5 critères sont complets : nous préférons ne pas le classer plutôt que d'inventer une note.</p>

<h2>D'où viennent les données</h2>
<p>Les prix, frais de livraison et disponibilités proviennent des flux produits que les boutiques fournissent officiellement à leurs partenaires d'affiliation. Les avis proviennent uniquement de sources qui autorisent leur réutilisation. Nous ne copions pas automatiquement le contenu de sites qui l'interdisent.</p>

<h2 id="affiliation">Liens affiliés et classement</h2>
<div class="encadre">
  <p>Les boutons « Voir l'offre » peuvent être des liens affiliés : si vous achetez après avoir cliqué, la boutique peut nous verser une commission, sans surcoût pour vous. C'est ce qui finance le site.</p>
  <p><strong>Aucune boutique ne paie pour être classée ou mieux notée.</strong> Les écrans sont classés uniquement selon leur note sur 10. Pour chaque écran, l'offre mise en avant est la moins chère livraison comprise, parmi les boutiques bien notées que nous suivons. Les boutiques suivies ne couvrent pas tout le marché.</p>
</div>`;
}

function pageExtension() {
  return `<h1>L'extension Chrome Score écrans</h1>
<p class="bandeau-info"><strong>Bientôt disponible.</strong> L'extension est en cours de développement et pas encore publiée sur le Chrome Web Store.</p>
<p>Avec l'extension, vous voyez la note d'un écran directement sur la page de la boutique où vous êtes, sans revenir sur ce site.</p>
<h2>Comment ça marche</h2>
<ol>
  <li>Vous êtes sur la page d'un écran dans une boutique en ligne.</li>
  <li>Vous cliquez sur l'icône de l'extension.</li>
  <li>Elle reconnaît l'écran grâce à son code-barres, affiche sa note et vous propose les écrans mieux notés.</li>
</ol>
<p>L'extension ne lit la page qu'au moment où vous cliquez. Elle ne suit pas votre navigation et n'enregistre rien. <a href="confidentialite.html">Politique de confidentialité</a></p>`;
}

function pageConfidentialite() {
  return `<h1>Politique de confidentialité</h1>
<h2>Sur ce site</h2>
<p>Ce site ne crée pas de compte, n'utilise pas de cookies publicitaires et ne contient pas d'outil de mesure d'audience. L'hébergeur (GitHub Pages) peut enregistrer des données techniques de connexion, comme l'adresse IP, pour assurer la sécurité du service.</p>
<p>Quand vous cliquez sur un lien affilié, vous quittez ce site. La plateforme d'affiliation et la boutique peuvent alors déposer leurs propres cookies, selon leur propre politique de confidentialité, pour savoir que vous venez de chez nous.</p>
<h2>Dans l'extension Chrome</h2>
<p>L'extension lit la page ouverte uniquement quand vous cliquez sur « Reconnaître l'écran de cette page », et seulement pour y chercher le code-barres du produit. Elle n'envoie ces informations nulle part, n'enregistre pas votre historique et ne vend aucune donnée.</p>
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

function construireSite({ catalogue, revendeurs, moteur, produitSemaine = null, maintenant = new Date(), demo = true }) {
  const usages = Object.keys(USAGES);
  const resultats = Object.fromEntries(usages.map((u) => [u, moteur.classer(catalogue, revendeurs, u)]));

  // Une fiche par écran, au nom unique
  const fiches = new Map();
  for (const p of catalogue) {
    let nom = slug(p.nom) || slug(p.id);
    for (let i = 2; [...fiches.values()].includes(`ecran-${nom}.html`); i++) nom = `${slug(p.nom)}-${i}`;
    fiches.set(p.id, `ecran-${nom}.html`);
  }
  const ficheDe = (id) => fiches.get(id);

  // Un classement par taille présente dans le catalogue
  const tailles = [...new Set(catalogue.map((p) => p.specs?.taille).filter(Number.isFinite))]
    .sort((a, b) => a - b)
    .map((taille) => ({ taille, fichier: `meilleurs-ecrans-${String(taille).replace('.', '-')}-pouces.html` }));

  const pages = { tailles };
  const fichiers = {};
  const ajouter = (fichier, titre, description, contenu) => {
    fichiers[fichier] = gabarit({ titre, description, fichier, contenu, pages, demo, maintenant });
  };

  for (const u of usages) {
    const def = USAGES[u];
    ajouter(def.fichier, def.titre, `${def.intro} Note sur 10, prix livraison comprise et comparaison des boutiques.`,
      `<h1>${esc(def.titre)}</h1>
<p class="intro">${esc(def.intro)} Chaque écran est noté sur 10 selon le prix, les avis, la qualité, la livraison et la fiabilité.</p>
${u === 'polyvalent' ? blocSemaine(produitSemaine) : ''}
${classement(resultats[u], ficheDe, 'Pas encore assez de données pour établir ce classement.')}`);
  }

  for (const { taille, fichier } of tailles) {
    const titre = `Meilleurs écrans PC ${nombre(taille)} pouces`;
    const ids = new Set(catalogue.filter((p) => p.specs?.taille === taille).map((p) => p.id));
    ajouter(fichier, titre, `Les écrans PC ${nombre(taille)} pouces les mieux notés sur 10, prix livraison comprise.`,
      `<h1>${esc(titre)}</h1>
<p class="intro">Classement pour un usage polyvalent, parmi les écrans de ${nombre(taille)} pouces que nous suivons.</p>
${classement(resultats.polyvalent.filter((r) => ids.has(r.id)), ficheDe, 'Pas encore assez de données pour établir ce classement.')}`);
  }

  for (const p of catalogue) {
    const notes = Object.fromEntries(usages.map((u) => [u, resultats[u].find((r) => r.id === p.id)]));
    const n = notes.polyvalent;
    const resume = n.complete ? `noté ${nombre(n.noteGlobale)}/10` : 'note en cours de calcul';
    ajouter(ficheDe(p.id), `${p.nom} : avis, note et meilleur prix`,
      `${p.nom} ${resume} : détail de la note, avis des acheteurs et comparaison des prix livraison comprise.`,
      pageFiche(p, notes, ficheDe));
  }

  ajouter('methode.html', 'Méthode de notation', 'Comment les écrans sont notés sur 10, d\'où viennent les données et comment fonctionnent les liens affiliés.', pageMethode(moteur));
  ajouter('extension.html', 'Extension Chrome', 'Voir la note d\'un écran directement sur la page de la boutique, avec l\'extension Chrome Score écrans.', pageExtension());
  ajouter('confidentialite.html', 'Politique de confidentialité', 'Données personnelles : ce que font ce site et l\'extension Chrome Score écrans.', pageConfidentialite());
  ajouter('mentions-legales.html', 'Mentions légales', 'Mentions légales du site Score écrans.', pageMentions());

  return fichiers;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { construireSite, slug };
else globalThis.ConstruireSite = { construireSite, slug };
