'use strict';
// Fenêtre de l'extension. La page ouverte n'est lue qu'au clic sur « Reconnaître » (permission activeTab).
(() => {
  const NOMBRE_AFFICHE = 3;
  // Adresse du fichier publié chaque jour par le bot, ex. 'https://PSEUDO.github.io/score-ecrans/donnees.json'.
  // Vide, ou site injoignable : l'extension utilise les données d'exemple intégrées.
  const URL_DONNEES = 'https://ftrpress.github.io/score-ecrans/donnees.json';
  // Les données d'exemple n'ont pas de lien : on ouvre une page d'exemple (jamais avec de vraies données).
  const LIEN_DEMO = 'https://example.com/';
  let donnees = { catalogue, revendeurs, demo: true };
  const NOMS = { prix: 'Prix', avis: 'Avis', qualite: 'Qualité', livraison: 'Livraison', fiabilite: 'Fiabilité' };

  const choix = document.querySelector('.usages');
  const usage = () => choix.querySelector('input:checked').value;
  const liste = document.getElementById('liste');
  const boutonReconnaitre = document.getElementById('reconnaitre');
  const etat = document.getElementById('etat');
  const titreListe = document.getElementById('titre-liste');
  let reconnu = null; // écran reconnu sur la page, ou null

  const MESSAGES = {
    'sans-code': 'Écran non reconnu : la page ne déclare pas de code-barres lisible.',
    ambigu: 'Écran non reconnu : la page déclare plusieurs produits ou variantes.',
    inconnu: 'Cet article n\'est pas dans notre catalogue d\'écrans.',
  };

  // Nombres à la française : 6,4 et 1 299,90 (virgule, espace pour les milliers).
  const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
  const prix = (n) => n.toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

  // textContent (et jamais innerHTML) : un nom venant d'un flux ne peut pas injecter de code.
  function element(balise, texte, classe) {
    const e = document.createElement(balise);
    if (texte !== undefined) e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  }

  // La page ne s'ouvre qu'au clic, dans un nouvel onglet : la page en cours reste ouverte.
  function ouvrir(lien) {
    if (globalThis.chrome?.tabs) chrome.tabs.create({ url: lien });
    else window.open(lien, '_blank', 'noopener');
  }

  // Couleur de la note, comme sur le site : vert (bon), orange (moyen), rouge (faible)
  const niveau = (note) => (note >= 7 ? 'bon' : note >= 5 ? 'moyen' : 'faible');

  function pastille(note) {
    const p = element('span', nombre(note), `pastille ${niveau(note)}`);
    p.append(element('small', '/10'));
    return p;
  }

  // « Modèle B — 27" QHD IPS 165 Hz » : nom en gras, caractéristiques en dessous
  function blocNom(nomComplet) {
    const [nom, ...reste] = nomComplet.split(' — ');
    const bloc = element('span', undefined, 'nom');
    bloc.append(element('strong', nom));
    if (reste.length) bloc.append(element('small', reste.join(' — ')));
    return bloc;
  }

  function lignePrix(offre) {
    const p = element('p', undefined, 'prix');
    const j = offre.livraison?.delaiJours;
    const delai = Number.isFinite(j) ? ` · livré en ${j} j` : '';
    p.append(element('strong', `${prix(offre.prixTotal)} €`), element('span', `livraison comprise · ${offre.boutique}${delai}`));
    return p;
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
      li.append(element('span', NOMS[cle]), barre,
        element('span', c.note === null ? 'n. d.' : nombre(c.note), c.note === null ? 'valeur na' : 'valeur'));
      ul.append(li);
    }
    details.append(ul, element('p', `Confiance dans ces données : ${r.confiance}.`, 'confiance'));
    return details;
  }

  function carte(r, rang) {
    const li = element('li', undefined, 'carte');
    const haut = element('div', undefined, 'carte-haut');
    haut.append(element('span', String(rang), 'rang'), blocNom(r.nom), pastille(r.noteGlobale));
    const offre = r.meilleureOffre;
    li.append(haut, lignePrix(offre), detailNote(r));

    const lien = offre.lien ?? (donnees.demo ? LIEN_DEMO : null);
    const bouton = element('button', `Voir l'offre chez ${offre.boutique}`, 'principal');
    bouton.type = 'button';
    li.append(bouton);
    if (/^https:\/\//.test(lien ?? '')) {
      bouton.addEventListener('click', () => ouvrir(lien));
      if (!donnees.demo) li.append(element('span', 'Lien affilié', 'mention'));
    } else {
      bouton.disabled = true;
      bouton.textContent = 'Lien bientôt disponible';
    }
    return li;
  }

  // Sans écran reconnu : les mieux notés. Sinon : seulement ceux qui ont une note supérieure.
  function afficher() {
    const resultats = MoteurScore.classer(donnees.catalogue, donnees.revendeurs, usage());
    let classes = resultats.filter((r) => r.complete);
    let titre = 'Les mieux notés';
    let vide = 'Données insuffisantes pour établir un classement.';

    if (reconnu) {
      const actuel = resultats.find((r) => r.id === reconnu.id);
      if (actuel.complete) {
        etat.textContent = `Écran reconnu : ${actuel.nom}, noté ${nombre(actuel.noteGlobale)}/10.`;
        classes = classes.filter((r) => r.noteGlobale > actuel.noteGlobale);
        titre = 'Mieux notés que cet écran (tailles et prix différents possibles)';
        vide = 'Aucun écran de notre catalogue n\'a une note supérieure.';
      } else {
        etat.textContent = `Écran reconnu : ${actuel.nom}. Données insuffisantes pour le noter, donc pour le comparer.`;
      }
    }

    titreListe.textContent = titre;
    liste.replaceChildren(...classes.slice(0, NOMBRE_AFFICHE).map((r, i) => carte(r, i + 1)));
    if (!classes.length) liste.append(element('li', vide, 'vide'));
  }

  async function reconnaitrePage() {
    boutonReconnaitre.disabled = true;
    reconnu = null;
    let message;
    try {
      const [onglet] = await chrome.tabs.query({ active: true, currentWindow: true });
      const [reponse] = await chrome.scripting.executeScript({ target: { tabId: onglet.id }, func: lireCodesPage });
      const resultat = reconnaitre(reponse.result, donnees.catalogue);
      if (resultat.etat === 'trouve') reconnu = resultat.produit;
      else message = MESSAGES[resultat.etat];
    } catch {
      message = 'Impossible de lire cette page.';
    }
    etat.textContent = message ?? '';
    afficher();
    boutonReconnaitre.disabled = false;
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
    if (!donnees.demo) {
      const date = new Date(donnees.genereLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
      document.getElementById('alerte').textContent =
        `Prix mis à jour le ${date}. Certains boutons sont des liens affiliés : la boutique peut nous verser une commission, sans effet sur le classement.`;
    }
  }

  // L'usage choisi est retenu pour la prochaine ouverture (sur cet ordinateur seulement).
  try {
    const memorise = localStorage.getItem('usage');
    const case_ = memorise && choix.querySelector(`input[value="${CSS.escape(memorise)}"]`);
    if (case_) case_.checked = true;
  } catch { /* stockage indisponible : on garde « Polyvalent » */ }

  boutonReconnaitre.addEventListener('click', reconnaitrePage);
  choix.addEventListener('change', () => {
    try { localStorage.setItem('usage', usage()); } catch { /* sans importance */ }
    afficher();
  });
  chargerDonnees().then(afficher);
})();
