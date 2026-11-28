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

  const choix = document.getElementById('usage');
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

  function carte(r, rang) {
    const li = element('li');
    const titre = element('div', undefined, 'titre');
    titre.append(element('span', `${rang}. ${r.nom}`), element('span', `${nombre(r.noteGlobale)}/10`, 'note'));
    const offre = r.meilleureOffre;
    li.append(titre, element('p', `${prix(offre.prixTotal)} € livraison comprise chez ${offre.boutique}`));

    const details = element('details');
    details.append(element('summary', `Pourquoi cette note ? (confiance ${r.confiance})`));
    for (const [cle, c] of Object.entries(r.criteres)) details.append(element('p', `${NOMS[cle]} : ${c.note === null ? 'non disponible' : `${nombre(c.note)}/10`}`));
    li.append(details);

    const lien = offre.lien ?? (donnees.demo ? LIEN_DEMO : null);
    const bouton = element('button', `Voir l'offre chez ${offre.boutique}`);
    if (/^https:\/\//.test(lien ?? '')) bouton.addEventListener('click', () => ouvrir(lien));
    else bouton.disabled = true;
    li.append(bouton);
    return li;
  }

  // Sans écran reconnu : les mieux notés. Sinon : seulement ceux qui ont une note supérieure.
  function afficher() {
    const resultats = MoteurScore.classer(donnees.catalogue, donnees.revendeurs, choix.value);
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
    if (!classes.length) liste.append(element('li', vide));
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
      const reponse = await fetch(URL_DONNEES, { cache: 'no-cache' });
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

  boutonReconnaitre.addEventListener('click', reconnaitrePage);
  choix.addEventListener('change', afficher);
  chargerDonnees().then(afficher);
})();
