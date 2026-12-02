'use strict';
// Fenêtre de l'extension.
// À l'ouverture, elle regarde si la page en cours déclare le code-barres d'un produit du catalogue
// (permission activeTab : Chrome n'autorise cette lecture que parce que l'utilisateur a cliqué sur l'icône).
// Produit reconnu : ses prix dans toutes les boutiques. Sinon : les mieux notés, par catégorie.
(() => {
  const NOMBRE_AFFICHE = 3;
  const NOMBRE_SIMILAIRES = 3;
  const URL_SITE = 'https://ftrpress.github.io/score-ecrans/';
  // Fichier publié chaque jour par le bot. Vide, ou site injoignable : données d'exemple intégrées.
  const URL_DONNEES = `${URL_SITE}donnees.json`;
  // Les données d'exemple n'ont pas de lien : on ouvre une page d'exemple (jamais avec de vraies données).
  const LIEN_DEMO = 'https://example.com/';
  const NOMS = { prix: 'Prix', avis: 'Avis', qualite: 'Qualité', livraison: 'Livraison', fiabilite: 'Fiabilité' };
  // Messages discrets quand la page parle d'un produit qu'on ne peut pas comparer
  const MESSAGES = {
    ambigu: 'Cette page présente plusieurs produits : ouvrez celui qui vous intéresse.',
    inconnu: 'Cet article n\'est pas encore dans notre comparateur.',
  };

  let donnees = { catalogue, revendeurs, demo: true };
  let page = { etat: 'sans-code' }; // résultat de la lecture de la page en cours
  let dispoPage = 'inconnu'; // disponibilité déclarée par la page en cours (etatDisponibilite)

  const vue = document.getElementById('vue');
  const choix = document.querySelector('.segments'); // usage : seulement pour les écrans
  const usage = () => choix.querySelector('input:checked').value;
  const zoneCategories = document.getElementById('categories');
  let categorieChoisie = null; // catégorie affichée quand la page n'est pas un produit reconnu

  // ---------- Petits outils ----------

  // Nombres à la française : 6,4 et 1 299,90
  const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const euros = (n) => `${n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} €`;
  const niveau = (note) => MoteurScore.niveauNote(note).id;

  // textContent (jamais innerHTML) : un nom venant d'un flux ne peut pas injecter de code.
  function element(balise, texte, classe) {
    const e = document.createElement(balise);
    if (texte !== undefined && texte !== null) e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  }

  // La page ne s'ouvre qu'au clic, dans un nouvel onglet : la page en cours reste ouverte.
  function ouvrir(lien) {
    if (globalThis.chrome?.tabs) chrome.tabs.create({ url: lien });
    else window.open(lien, '_blank', 'noopener');
  }

  const lienValide = (o) => {
    const lien = o?.lien ?? (donnees.demo ? LIEN_DEMO : null);
    return /^https:\/\//.test(lien ?? '') ? lien : null;
  };

  function pastille(note) {
    if (note === null || note === undefined) return element('span', '–', 'pastille vide');
    const p = element('span', nombre(note), `pastille ${niveau(note)}`);
    p.append(element('small', '/10'));
    return p;
  }

  // « Modèle B — 27" QHD IPS 165 Hz » → nom en gras, caractéristiques en dessous
  function blocNom(nomComplet, classe = 'nom') {
    const [nom, ...reste] = String(nomComplet).split(' — ');
    const bloc = element('span', undefined, classe);
    bloc.append(element('strong', nom));
    if (reste.length) bloc.append(element('small', reste.join(' — ')));
    return bloc;
  }

  const delai = (o) => (Number.isFinite(o.livraison?.delaiJours) ? `livré en ${o.livraison.delaiJours} j` : 'délai non communiqué');

  // ---------- Produit reconnu sur la page ----------

  function vueProduit(resultat, resultats) {
    const fragment = document.createDocumentFragment();

    const fiche = element('section', undefined, 'produit');
    fiche.append(element('p', 'Sur cette page', 'etiquette'));
    const haut = element('div', undefined, 'produit-haut');
    haut.append(blocNom(resultat.nom), pastille(resultat.complete ? resultat.noteGlobale : null));
    fiche.append(haut);
    if (resultat.complete) {
      const n = MoteurScore.niveauNote(resultat.noteGlobale);
      const verdict = element('p', undefined, `verdict niveau-${n.id}`);
      verdict.append(element('strong', n.titre), ` ${n.phrase}`);
      fiche.append(verdict);
    }
    if (resultat.complete) fiche.append(detailNote(resultat));
    else fiche.append(element('p', 'Pas assez de données pour le noter.', 'discret'));
    fragment.append(fiche);

    // Toutes les offres, de la moins chère à la plus chère (frais de livraison inconnus à la fin)
    const produit = donnees.catalogue.find((p) => p.id === resultat.id);
    const offres = (produit?.offres || [])
      .filter((o) => Number.isFinite(o.prix) && o.prix > 0)
      .map((o) => ({ ...o, total: Number.isFinite(o.livraison?.prix) ? o.prix + o.livraison.prix : null }))
      .sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity));

    if (dispoPage === 'indisponible' || dispoPage === 'precommande') {
      const alerte = element('p', undefined, `alerte-dispo ${dispoPage}`);
      alerte.append(element('strong', dispoPage === 'indisponible' ? 'Indisponible sur la page ouverte.' : 'En précommande sur la page ouverte.'),
        ` ${offres.length ? 'Voici les offres en stock dans les boutiques suivies.' : 'Aucune boutique suivie ne l\'a en stock pour le moment.'}`);
      fragment.append(alerte);
    }
    fragment.append(element('h2', 'Meilleurs prix, par marchand'));
    if (!offres.length) {
      fragment.append(element('p', 'Aucune offre suivie pour le moment.', 'discret'));
    } else {
      // En vert : l'offre retenue par la note (la moins chère chez un vendeur fiable), pas forcément la première
      const choisie = resultat.meilleureOffre;
      const liste = element('ul', undefined, 'offres');
      offres.forEach((o) => liste.append(ligneOffre(o, choisie && o.boutique === choisie.boutique && o.total === choisie.prixTotal)));
      fragment.append(liste);
    }

    // Produits similaires : même catégorie, prix proche
    const proches = MoteurScore.similaires(resultat.id, resultats, donnees.catalogue, NOMBRE_SIMILAIRES);
    if (proches.length) {
      fragment.append(element('h2', 'Produits similaires'));
      fragment.append(listeEcrans(proches));
    }

    // Pour aller plus loin : la fiche complète sur le site
    const analyse = element('button', 'Voir l\'analyse complète', 'analyse');
    analyse.type = 'button';
    analyse.addEventListener('click', () => ouvrir(adresseFiche(resultat.id)));
    fragment.append(analyse);
    return fragment;
  }

  // Page du produit sur le site (même nom que celui donné par le site)
  function adresseFiche(id) {
    const fichier = ConstruireSite.fichesDuCatalogue(donnees.catalogue, MoteurScore).get(id);
    return fichier ? URL_SITE + fichier : URL_SITE;
  }

  function ligneOffre(o, meilleur) {
    const li = element('li');
    const lien = lienValide(o);
    const ligne = element(lien ? 'button' : 'div', undefined, `ligne${meilleur ? ' meilleur' : ''}`);
    if (lien) { ligne.type = 'button'; ligne.addEventListener('click', () => ouvrir(lien)); }

    const gauche = element('span', undefined, 'boutique');
    gauche.append(element('strong', o.boutique), element('small', [meilleur ? 'Meilleur choix' : null, avertissement(o), delai(o)].filter(Boolean).join(' · ')));
    const droite = element('span', o.total === null ? `${euros(o.prix)} + livraison` : euros(o.total), 'montant');
    ligne.append(gauche, droite);
    if (lien) ligne.append(fleche());
    li.append(ligne);
    return li;
  }

  // Vendeur de marketplace ou peu noté : on le dit, sans le cacher
  function avertissement(o) {
    const r = donnees.revendeurs[o.boutique];
    if (!r) return 'vendeur non évalué';
    if (r.note < 3.5) return `vendeur noté ${nombre(r.note)}/5`;
    if (r.vendeurDirect === false) return 'vendeur tiers';
    return null;
  }

  function detailNote(r) {
    const details = element('details');
    details.append(element('summary', 'Pourquoi cette note ?'));
    const ul = element('ul', undefined, 'criteres');
    for (const [cle, c] of Object.entries(r.criteres)) {
      const li = element('li');
      const barre = element('span', undefined, `barre ${c.note === null ? '' : niveau(c.note)}`);
      const rempli = element('span');
      rempli.style.width = `${c.note === null ? 0 : c.note * 10}%`;
      barre.append(rempli);
      li.append(element('span', NOMS[cle]), barre, element('span', c.note === null ? 'n. d.' : nombre(c.note), 'valeur'));
      ul.append(li);
    }
    details.append(ul, element('p', `Confiance dans ces données : ${r.confiance}.`, 'discret'));
    return details;
  }

  // ---------- Liste des mieux notés ----------

  function listeEcrans(liste) {
    const ol = element('ol', undefined, 'ecrans');
    liste.forEach((r) => {
      const li = element('li');
      const offre = r.meilleureOffre;
      const lien = lienValide(offre);
      const ligne = element(lien ? 'button' : 'div', undefined, 'ligne');
      if (lien) {
        ligne.type = 'button';
        ligne.title = `Voir l'offre chez ${offre.boutique}`;
        ligne.addEventListener('click', () => ouvrir(lien));
      }
      const texte = blocNom(r.nom, 'nom');
      texte.append(element('span', `${euros(offre.prixTotal)} chez ${offre.boutique}`, 'prix'));
      ligne.append(pastille(r.noteGlobale), texte);
      if (lien) ligne.append(fleche());
      li.append(ligne);
      ol.append(li);
    });
    return ol;
  }

  function fleche() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('class', 'fleche');
    svg.setAttribute('aria-hidden', 'true');
    const chemin = document.createElementNS(ns, 'path');
    chemin.setAttribute('d', 'M8 5l5 5-5 5');
    svg.append(chemin);
    return svg;
  }

  // ---------- Affichage ----------

  // Onglets de catégories (seulement s'il y en a plusieurs)
  function dessinerCategories(ids) {
    zoneCategories.replaceChildren(...ids.map((id) => {
      const b = element('button', MoteurScore.nomCategorie(id), 'categorie');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(id === categorieChoisie));
      b.addEventListener('click', () => {
        categorieChoisie = id;
        try { localStorage.setItem('categorie', id); } catch { /* sans importance */ }
        afficher();
      });
      return b;
    }));
    zoneCategories.hidden = ids.length < 2;
  }

  function afficher() {
    const resultats = MoteurScore.classer(donnees.catalogue, donnees.revendeurs, usage());
    const reconnu = page.etat === 'trouve' ? resultats.find((r) => r.id === page.produit.id) : null;

    // Chaque produit n'est comparé qu'aux produits de sa catégorie
    if (reconnu) {
      zoneCategories.hidden = true;
      choix.hidden = !MoteurScore.avecQualite(reconnu.categorie);
      vue.replaceChildren(vueProduit(reconnu, resultats.filter((r) => r.categorie === reconnu.categorie)));
      return;
    }
    const ids = MoteurScore.categoriesDu(donnees.catalogue);
    if (!ids.includes(categorieChoisie)) categorieChoisie = ids[0] ?? null;
    dessinerCategories(ids);
    choix.hidden = !MoteurScore.avecQualite(categorieChoisie);

    const contenu = [];
    if (MESSAGES[page.etat]) contenu.push(element('p', MESSAGES[page.etat], 'info'));
    contenu.push(element('h2', ids.length > 1 ? `${MoteurScore.nomCategorie(categorieChoisie)} les mieux notés` : 'Les mieux notés'));
    const classes = resultats.filter((r) => r.complete && r.categorie === categorieChoisie).slice(0, NOMBRE_AFFICHE);
    contenu.push(classes.length ? listeEcrans(classes) : element('p', 'Données insuffisantes pour établir un classement.', 'discret'));
    vue.replaceChildren(...contenu);
  }

  // ---------- Chargement ----------

  // Lit les codes-barres déclarés par la page en cours. Page impossible à lire (chrome://, boutique Chrome…) : rien.
  async function lirePage() {
    if (!globalThis.chrome?.tabs) return;
    let onglet;
    try {
      [onglet] = await chrome.tabs.query({ active: true, currentWindow: true });
      const [reponse] = await chrome.scripting.executeScript({ target: { tabId: onglet.id }, func: lireCodesPage });
      page = { codes: reponse.result };
      const [dispo] = await chrome.scripting.executeScript({ target: { tabId: onglet.id }, func: lireDisponibilitePage });
      dispoPage = etatDisponibilite(dispo.result);
      return;
    } catch { /* pas de permission : fenêtre ouverte par la bulle, ou page protégée */ }
    try {
      // Boutique suivie : la bulle de la page a déjà lu les codes-barres
      const codes = await chrome.tabs.sendMessage(onglet.id, { type: 'codes' });
      if (Array.isArray(codes)) page = { codes };
      const dispo = await chrome.tabs.sendMessage(onglet.id, { type: 'dispo' });
      if (Array.isArray(dispo)) dispoPage = etatDisponibilite(dispo);
    } catch { /* aucune bulle sur cette page : on affiche simplement les mieux notés */ }
  }

  // Données du bot si elles sont valides ; sinon on garde les données d'exemple, signalées comme telles.
  async function chargerDonnees() {
    if (!URL_DONNEES) return;
    try {
      // 5 secondes maximum : au-delà, on affiche les données intégrées plutôt que de faire attendre
      const reponse = await fetch(URL_DONNEES, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
      const d = await reponse.json();
      if (Array.isArray(d.catalogue) && d.revendeurs && typeof d.revendeurs === 'object') {
        donnees = { catalogue: d.catalogue, revendeurs: d.revendeurs, demo: d.demo !== false, genereLe: d.genereLe };
      }
    } catch { /* hors ligne ou fichier invalide */ }
  }

  function afficherSource() {
    document.getElementById('badge-demo').hidden = !donnees.demo;
    if (!donnees.demo && donnees.genereLe) {
      const date = new Date(donnees.genereLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
      const pied = document.getElementById('pied-texte');
      pied.textContent = `Prix du ${date} · liens affiliés`;
      pied.title = 'Certains liens sont affiliés : la boutique peut nous verser une commission, sans effet sur le classement.';
    }
  }

  // L'usage et la catégorie choisis sont retenus pour la prochaine ouverture (sur cet ordinateur seulement).
  try {
    categorieChoisie = localStorage.getItem('categorie');
    const memorise = localStorage.getItem('usage');
    const bouton = memorise && choix.querySelector(`input[value="${CSS.escape(memorise)}"]`);
    if (bouton) bouton.checked = true;
  } catch { /* stockage indisponible : « Polyvalent » */ }
  const partagerUsage = () => globalThis.chrome?.storage?.local.set({ usage: usage() }).catch(() => {});
  partagerUsage();

  choix.addEventListener('change', () => {
    try { localStorage.setItem('usage', usage()); } catch { /* sans importance */ }
    partagerUsage(); // la bulle des pages produit affiche la note du même usage
    afficher();
  });

  Promise.all([lirePage(), chargerDonnees()]).then(() => {
    if (page.codes) page = reconnaitre(page.codes, donnees.catalogue);
    afficherSource();
    afficher();
  });
})();
