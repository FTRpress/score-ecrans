'use strict';
// Badge « note sur 10 » posé sur la photo du produit (en bas à droite de l'écran si la photo n'est pas trouvée
// ou n'est plus visible), sur les sites des boutiques suivies (liste dans manifest.json).
// Il lit seulement le code-barres déclaré par la page (lireCodesPage), demande la note à l'extension,
// et n'affiche rien si le produit n'est pas dans le comparateur. Rien n'est envoyé hors de l'ordinateur.
(() => {
  if (window.top !== window) return; // pas dans les cadres intégrés à la page

  const NOMS = { prix: 'Prix', avis: 'Avis', qualite: 'Qualité', livraison: 'Livraison', fiabilite: 'Fiabilité' };
  const USAGES = { polyvalent: 'polyvalent', jeu: 'jeu', bureautique: 'bureautique' };
  const ESSAIS_MAX = 5; // la page peut déclarer son code-barres un peu après le chargement
  const INTERVALLE_MS = 1500; // vérifie si l'adresse a changé (sites qui changent de produit sans recharger)

  let etat = { adresse: null, essais: 0, fini: false };
  let fermeeSur = null; // adresse où l'utilisateur a masqué la bulle
  let hote = null;
  let boite = null; // le badge, dans l'ombre de `hote`
  let photo = null; // photo du produit sur laquelle le badge est posé
  const TAILLE_MIN_PHOTO = 180; // px : en dessous, ce n'est pas la photo principale
  const MARGE = 12;

  const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  // Mêmes seuils que NIVEAUX dans moteur-score.js
  const niveau = (note) => (note >= 8 ? 'bon' : note >= 6 ? 'moyen' : 'faible');

  function element(balise, texte, classe) {
    const e = document.createElement(balise);
    if (texte !== undefined && texte !== null) e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  }

  function retirer() {
    hote?.remove();
    hote = null;
    boite = null;
    photo = null;
  }

  // ---------- Photo du produit ----------

  const surface = (img) => { const r = img.getBoundingClientRect(); return r.width * r.height; };
  const chemin = (adresse) => { try { return new URL(adresse, location.href).pathname; } catch { return null; } };

  // La photo annoncée par la page (balise og:image) si elle est affichée ;
  // sinon la plus grande image visible du haut de la page. null si aucune ne convient.
  function trouverPhoto() {
    const grandes = [...document.images].filter((img) => {
      const r = img.getBoundingClientRect();
      return r.width >= TAILLE_MIN_PHOTO && r.height >= TAILLE_MIN_PHOTO && r.top + scrollY < 1600
        && img.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) !== false;
    });
    const annoncee = chemin(document.querySelector('meta[property="og:image"]')?.content ?? '');
    return (annoncee && grandes.find((img) => chemin(img.currentSrc || img.src) === annoncee))
      || grandes.sort((a, b) => surface(b) - surface(a))[0] || null;
  }

  // Badge en haut à gauche de la photo, tant qu'on la voit ; sinon dans le coin de l'écran.
  function placer() {
    if (!boite) return;
    if (!photo?.isConnected) photo = trouverPhoto();
    const r = photo?.getBoundingClientRect();
    const visible = r && r.width >= TAILLE_MIN_PHOTO && r.bottom > 90 && r.top < innerHeight - 60;
    boite.classList.toggle('sur-image', Boolean(visible));
    if (visible) {
      boite.style.top = `${Math.max(MARGE, r.top + MARGE)}px`;
      boite.style.left = `${Math.max(MARGE, r.left + MARGE)}px`;
    } else {
      boite.style.top = '';
      boite.style.left = '';
    }
  }

  let placementPrevu = false;
  const replacer = () => {
    if (placementPrevu) return;
    placementPrevu = true;
    requestAnimationFrame(() => { placementPrevu = false; placer(); });
  };
  addEventListener('scroll', replacer, { passive: true, capture: true });
  addEventListener('resize', replacer, { passive: true });

  // ---------- Affichage ----------

  // Style des bulles de Chrome (Material Design 3, couleurs de Chrome)
  const STYLE = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .bulle { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
      max-width: calc(100vw - 24px);
      font: 13px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: var(--texte);
      --fond: #ffffff; --surface: #f0f4f9; --texte: #1f1f1f; --doux: #444746; --contour: #c4c7c5; --accent: #0b57d0; --accent-texte: #ffffff;
      --survol: rgb(31 31 31 / 0.08);
      --bon: #146c2e; --bon-fond: #c4eed0; --moyen: #7a4f00; --moyen-fond: #ffdf99; --faible: #b3261e; --faible-fond: #f9dedc;
      --ombre: 0 1px 3px rgb(0 0 0 / 0.3), 0 4px 8px 3px rgb(0 0 0 / 0.15); }
    @media (prefers-color-scheme: dark) {
      .bulle { --fond: #282a2c; --surface: #333537; --texte: #e3e3e3; --doux: #c4c7c5; --contour: #444746; --accent: #a8c7fa; --accent-texte: #062e6f;
        --survol: rgb(227 227 227 / 0.08);
        --bon: #6dd58c; --bon-fond: #0f5223; --moyen: #fdd663; --moyen-fond: #5c3f00; --faible: #f2b8b5; --faible-fond: #8c1d18; }
    }
    /* Sur la photo : le badge en haut, le détail en dessous */
    .bulle.sur-image { right: auto; bottom: auto; flex-direction: column-reverse; align-items: flex-start; }
    button { font: inherit; color: inherit; cursor: pointer; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .ligne { display: flex; align-items: center; gap: 6px; }
    .pastille { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 14px 0 10px; border: 0; border-radius: 16px;
      background: var(--fond); box-shadow: var(--ombre); }
    .pastille:hover { background: linear-gradient(var(--survol), var(--survol)), var(--fond); }
    .logo { width: 26px; height: 26px; flex: none; }
    .note { padding: 2px 8px; border-radius: 8px; font-size: 16px; font-weight: 600; white-space: nowrap; }
    .note small { font-size: 11px; font-weight: 500; opacity: 0.8; }
    .bon { background: var(--bon-fond); color: var(--bon); }
    .moyen { background: var(--moyen-fond); color: var(--moyen); }
    .faible { background: var(--faible-fond); color: var(--faible); }
    .note.bon, .note.moyen, .note.faible { display: flex; flex-direction: column; align-items: center; justify-content: center;
      min-width: 38px; height: 36px; padding: 0 5px; border-radius: 8px; color: #ffffff; font-size: 15px; line-height: 1.05; }
    .note.bon { background: #0d6b3c; }
    .note.moyen { background: #a35c17; }
    .note.faible { background: #c4222b; }
    .note small { font-size: 9px; }
    .marque { display: flex; flex-direction: column; line-height: 1.2; text-align: left; }
    .marque strong { font-size: 13px; font-weight: 500; }
    .marque small { font-size: 12px; color: var(--accent); font-weight: 500; }
    .fermer { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 50%;
      background: var(--fond); color: var(--doux); font-size: 18px; line-height: 1; box-shadow: var(--ombre); }
    .fermer:hover { background: linear-gradient(var(--survol), var(--survol)), var(--fond); color: var(--texte); }
    .panneau { width: 300px; padding: 16px; border-radius: 12px; background: var(--fond); box-shadow: var(--ombre); }
    .panneau[hidden] { display: none; }
    .titre { margin: 0; font-size: 15px; font-weight: 500; }
    .sous { margin: 2px 0 12px; font-size: 12px; color: var(--doux); }
    ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 12.5px; }
    li { display: grid; grid-template-columns: 64px 1fr 30px; align-items: center; gap: 8px; }
    .barre { height: 4px; border-radius: 2px; background: var(--surface); overflow: hidden; }
    .barre span { display: block; height: 100%; border-radius: 2px; background: currentColor; }
    .valeur { text-align: right; font-weight: 500; font-variant-numeric: tabular-nums; }
    .mieux { margin: 12px 0 0; font-size: 12.5px; color: var(--doux); }
    .comparer { display: block; margin: 14px 0 0 auto; height: 36px; padding: 0 20px; border: 0; border-radius: 999px; background: var(--accent); color: var(--accent-texte); font-weight: 500; }
    .comparer:hover { box-shadow: 0 1px 3px rgb(0 0 0 / 0.3); }
    .analyse { display: block; margin: 10px 0 0; text-align: right; color: var(--accent); font-weight: 500; text-decoration: none; }
    .analyse:hover { text-decoration: underline; }
    .aide { margin: 8px 0 0; font-size: 12px; color: var(--doux); }
    .aide[hidden] { display: none; }
    /* Article indisponible sur la page : signalé sur le badge et en tête du détail */
    .marque small.rupture { color: var(--faible); }
    .dispo { margin: 0 0 12px; padding: 8px 10px; border-radius: 8px; font-size: 12.5px; background: var(--faible-fond); color: var(--faible); }
    .dispo.precommande { background: var(--moyen-fond); color: var(--moyen); }
    .dispo strong { display: block; font-weight: 600; }
    .dispo[hidden] { display: none; }
  `;
  const TEXTES_DISPO = {
    indisponible: { badge: 'Indisponible ici ›', titre: 'Indisponible sur cette page' },
    precommande: { badge: 'En précommande ici ›', titre: 'En précommande sur cette page' },
  };

  // Où trouver le produit en stock : d'après les flux des boutiques suivies (elles n'envoient que leurs offres en stock)
  function texteAilleurs(n) {
    if (!n) return 'Aucune autre boutique suivie ne l\'a en stock pour le moment.';
    return `En stock chez ${n} autre${n > 1 ? 's' : ''} boutique${n > 1 ? 's' : ''} suivie${n > 1 ? 's' : ''} : cliquez pour comparer.`;
  }

  // Met à jour le badge et le détail selon la disponibilité lue sur la page
  function montrerDispo(dispo) {
    if (!boite) return;
    const texte = TEXTES_DISPO[dispo];
    const petit = boite.querySelector('.marque small');
    petit.textContent = texte ? texte.badge : 'Voir les offres ›';
    petit.classList.toggle('rupture', Boolean(texte));
    const bloc = boite.querySelector('.dispo');
    bloc.hidden = !texte;
    bloc.classList.toggle('precommande', dispo === 'precommande');
    if (texte) {
      bloc.replaceChildren(element('strong', texte.titre), element('span', texteAilleurs(bloc.dataset.ailleurs ? Number(bloc.dataset.ailleurs) : 0)));
    }
  }

  // Logo : une loupe bleue avec une coche verte (même dessin que icones/logo.svg)
  function logo() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 128 128');
    svg.setAttribute('class', 'logo');
    svg.setAttribute('aria-hidden', 'true');
    const forme = (balise, attributs) => {
      const e = document.createElementNS(ns, balise);
      Object.entries(attributs).forEach(([k, v]) => e.setAttribute(k, v));
      return e;
    };
    svg.append(
      forme('path', { d: 'M82 82l28 28', stroke: '#0B57D0', 'stroke-width': 20, 'stroke-linecap': 'round' }),
      forme('circle', { cx: 54, cy: 54, r: 38, fill: '#FFFFFF', stroke: '#1A73E8', 'stroke-width': 14 }),
      forme('path', { d: 'M36 55l13 13 24-26', fill: 'none', stroke: '#188038', 'stroke-width': 11, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    );
    return svg;
  }

  async function ouvrirFenetre() {
    try { return (await chrome.runtime.sendMessage({ type: 'ouvrir-fenetre' })) === true; } catch { return false; /* extension rechargée */ }
  }

  function panneau(res) {
    const div = element('div', undefined, 'panneau');
    div.hidden = true;
    div.id = 'detail';
    const [nom, ...reste] = String(res.nom).split(' — ');
    // Écrans : la note dépend de l'usage choisi. Autres produits : on rappelle la catégorie.
    const contexte = res.usage ? `note ${USAGES[res.usage]}` : res.nomCategorie;
    div.append(element('p', nom, 'titre'),
      element('p', [...reste, contexte].filter(Boolean).join(' · '), 'sous'));
    const dispo = element('p', undefined, 'dispo');
    dispo.hidden = true;
    dispo.dataset.ailleurs = String(Number.isInteger(res.boutiquesEnStock) ? res.boutiquesEnStock : 0);
    div.append(dispo);

    const ul = element('ul');
    for (const [cle, note] of Object.entries(res.criteres)) {
      const barre = element('span', undefined, `barre ${niveau(note)}`);
      const rempli = element('span');
      rempli.style.width = `${note * 10}%`;
      barre.append(rempli);
      const li = element('li');
      li.append(element('span', NOMS[cle] ?? cle), barre, element('span', nombre(note), 'valeur'));
      ul.append(li);
    }
    div.append(ul);
    const s = res.mieuxNotes > 1 ? 's' : '';
    div.append(element('p', res.mieuxNotes
      ? `${res.mieuxNotes} produit${s} mieux noté${s} dans la même catégorie.`
      : 'Le mieux noté de sa catégorie dans notre comparateur.', 'mieux'));

    const comparer = element('button', 'Comparer les prix', 'comparer');
    comparer.type = 'button';
    const aide = element('p', 'Cliquez sur l\'icône Compara en haut à droite de Chrome pour voir les prix.', 'aide');
    aide.hidden = true;
    comparer.addEventListener('click', async () => { aide.hidden = await ouvrirFenetre(); });
    div.append(comparer, aide);
    // Fiche complète sur le site Compara (adresse fournie par l'extension, jamais par la page)
    if (/^https:\/\/ftrpress\.github\.io\//.test(res.fiche ?? '')) {
      const analyse = element('a', 'Voir l\'analyse complète ›', 'analyse');
      analyse.href = res.fiche;
      analyse.target = '_blank';
      analyse.rel = 'noopener';
      div.append(analyse);
    }
    return div;
  }

  function afficher(res, dispo) {
    retirer();
    hote = document.createElement('compara-bulle');
    const ombre = hote.attachShadow({ mode: 'closed' });
    const style = element('style', STYLE);
    const bulle = element('div', undefined, 'bulle');
    bulle.setAttribute('role', 'complementary');
    bulle.setAttribute('aria-label', 'Compara');

    const detail = panneau(res);
    const ligne = element('div', undefined, 'ligne');
    const pastille = element('button', undefined, 'pastille');
    pastille.type = 'button';
    pastille.setAttribute('aria-expanded', 'false');
    pastille.setAttribute('aria-controls', 'detail');
    pastille.title = 'Voir les meilleures offres';
    const note = element('span', nombre(res.note), `note ${niveau(res.note)}`);
    note.append(element('small', '/10'));
    const marque = element('span', undefined, 'marque');
    marque.append(element('strong', 'Compara'), element('small', 'Voir les offres ›'));
    pastille.append(logo(), note, marque);
    // Clic : ouvre la fenêtre de l'extension (meilleures offres).
    // Si Chrome refuse, on déplie le détail de la note avec la marche à suivre.
    pastille.addEventListener('click', async () => {
      if (!detail.hidden) {
        detail.hidden = true;
        pastille.setAttribute('aria-expanded', 'false');
        return;
      }
      if (await ouvrirFenetre()) return;
      detail.hidden = false;
      detail.querySelector('.aide').hidden = false;
      pastille.setAttribute('aria-expanded', 'true');
    });

    const fermer = element('button', '×', 'fermer');
    fermer.type = 'button';
    fermer.title = 'Masquer sur cette page';
    fermer.setAttribute('aria-label', 'Masquer la note sur cette page');
    fermer.addEventListener('click', () => { fermeeSur = location.href; retirer(); });

    bulle.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !detail.hidden) { detail.hidden = true; pastille.setAttribute('aria-expanded', 'false'); pastille.focus(); }
    });

    ligne.append(pastille, fermer);
    bulle.append(detail, ligne);
    ombre.append(style, bulle);
    document.documentElement.append(hote);
    boite = bulle;
    montrerDispo(dispo);
    // Indisponible ici : le détail s'ouvre seul la première fois, pour le dire tout de suite
    if (dispo === 'indisponible') {
      detail.hidden = false;
      pastille.setAttribute('aria-expanded', 'true');
    }
    placer();
  }

  // ---------- Lecture de la page ----------

  async function verifier() {
    if (location.href !== etat.adresse) {
      etat = { adresse: location.href, essais: 0, fini: false };
      retirer();
    }
    placer(); // la photo a pu changer (carrousel, chargement tardif)
    // La disponibilité peut changer sans recharger la page (choix d'une couleur, d'une taille…)
    if (boite) {
      const dispo = etatDisponibilite(lireDisponibilitePage());
      if (dispo !== etat.dispo) { etat.dispo = dispo; montrerDispo(dispo); }
    }
    if (etat.fini || fermeeSur === location.href) return;
    etat.essais += 1;
    const codes = lireCodesPage();
    if (!codes.length) {
      if (etat.essais >= ESSAIS_MAX) etat.fini = true;
      return;
    }
    etat.fini = true;
    const adresse = location.href;
    let res = null;
    try { res = await chrome.runtime.sendMessage({ type: 'noter', codes }); } catch { return; /* extension rechargée */ }
    if (res && location.href === adresse && fermeeSur !== adresse) {
      etat.dispo = etatDisponibilite(lireDisponibilitePage());
      afficher(res, etat.dispo);
    }
  }

  // La fenêtre de l'extension, ouverte depuis la bulle, demande les codes-barres déjà lus ici
  // (Chrome ne la laisse pas relire la page dans ce cas).
  chrome.runtime.onMessage.addListener((message, expediteur, repondre) => {
    if (expediteur.id !== chrome.runtime.id) return false;
    if (message?.type === 'codes') repondre(lireCodesPage());
    else if (message?.type === 'dispo') repondre(lireDisponibilitePage());
    return false;
  });

  verifier();
  setInterval(verifier, INTERVALLE_MS);
})();
