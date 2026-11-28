'use strict';
// Bulle « note sur 10 » en bas à droite des pages produit (tous les produits suivis), sur les sites des boutiques suivies
// (liste dans manifest.json). Elle lit seulement le code-barres déclaré par la page (lireCodesPage),
// demande la note à l'extension, et n'affiche rien si le produit n'est pas dans le comparateur.
// Rien n'est envoyé hors de l'ordinateur.
(() => {
  if (window.top !== window) return; // pas dans les cadres intégrés à la page

  const NOMS = { prix: 'Prix', avis: 'Avis', qualite: 'Qualité', livraison: 'Livraison', fiabilite: 'Fiabilité' };
  const USAGES = { polyvalent: 'polyvalent', jeu: 'jeu', bureautique: 'bureautique' };
  const ESSAIS_MAX = 5; // la page peut déclarer son code-barres un peu après le chargement
  const INTERVALLE_MS = 1500; // vérifie si l'adresse a changé (sites qui changent de produit sans recharger)

  let etat = { adresse: null, essais: 0, fini: false };
  let fermeeSur = null; // adresse où l'utilisateur a masqué la bulle
  let hote = null;

  const nombre = (n) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const niveau = (note) => (note >= 7 ? 'bon' : note >= 5 ? 'moyen' : 'faible');

  function element(balise, texte, classe) {
    const e = document.createElement(balise);
    if (texte !== undefined && texte !== null) e.textContent = texte;
    if (classe) e.className = classe;
    return e;
  }

  function retirer() {
    hote?.remove();
    hote = null;
  }

  // ---------- Affichage ----------

  const STYLE = `
    :host { all: initial; }
    * { box-sizing: border-box; }
    .bulle { position: fixed; right: 20px; bottom: 20px; z-index: 2147483647; display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
      font: 14px/1.4 Inter, system-ui, -apple-system, "Segoe UI", sans-serif; color: var(--texte);
      --fond: #ffffff; --surface: #f7f7f7; --texte: #202020; --doux: #5f6870; --bord: #e3e7eb; --accent: #202020; --accent-texte: #fff;
      --bon: #1d6b45; --bon-fond: #e7f2ec; --moyen: #845a0c; --moyen-fond: #f7eedb; --faible: #a12a20; --faible-fond: #f8e6e3; }
    @media (prefers-color-scheme: dark) {
      .bulle { --fond: #1a1b1d; --surface: #232528; --texte: #f2f2f2; --doux: #a3abb2; --bord: #33363a; --accent: #f2f2f2; --accent-texte: #121314;
        --bon: #7fd3a4; --bon-fond: #19301f; --moyen: #e9c27a; --moyen-fond: #33291a; --faible: #f2a097; --faible-fond: #3a201d; }
    }
    button { font: inherit; color: inherit; cursor: pointer; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    .ligne { display: flex; align-items: center; gap: 4px; }
    .pastille { display: flex; align-items: center; gap: 8px; padding: 6px 12px 6px 6px; border: 1px solid var(--bord); border-radius: 999px;
      background: var(--fond); box-shadow: 0 4px 16px rgb(0 0 0 / 0.18); }
    .pastille:hover { border-color: var(--texte); }
    .logo { width: 28px; height: 28px; flex: none; }
    .logo-fond { fill: var(--accent); }
    .logo-trait { fill: none; stroke: var(--accent-texte); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
    .note { padding: 2px 8px; border-radius: 8px; font-size: 16px; font-weight: 800; white-space: nowrap; }
    .note small { font-size: 11px; font-weight: 600; opacity: 0.75; }
    .bon { background: var(--bon-fond); color: var(--bon); }
    .moyen { background: var(--moyen-fond); color: var(--moyen); }
    .faible { background: var(--faible-fond); color: var(--faible); }
    .marque { display: flex; flex-direction: column; line-height: 1.15; text-align: left; }
    .marque strong { font-size: 11px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; }
    .marque small { font-size: 11px; color: var(--doux); }
    .fermer { display: grid; place-items: center; width: 26px; height: 26px; padding: 0; border: 1px solid var(--bord); border-radius: 50%;
      background: var(--fond); color: var(--doux); font-size: 16px; line-height: 1; box-shadow: 0 2px 8px rgb(0 0 0 / 0.12); }
    .fermer:hover { color: var(--texte); }
    .panneau { width: 280px; padding: 14px; border: 1px solid var(--bord); border-radius: 12px; background: var(--fond); box-shadow: 0 8px 28px rgb(0 0 0 / 0.2); }
    .panneau[hidden] { display: none; }
    .titre { margin: 0; font-weight: 700; }
    .sous { margin: 2px 0 10px; font-size: 12px; color: var(--doux); }
    ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; font-size: 12.5px; }
    li { display: grid; grid-template-columns: 64px 1fr 30px; align-items: center; gap: 8px; }
    .barre { height: 6px; border-radius: 3px; background: var(--bord); overflow: hidden; }
    .barre span { display: block; height: 100%; border-radius: 3px; background: currentColor; }
    .valeur { text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
    .mieux { margin: 10px 0 0; font-size: 12.5px; color: var(--doux); }
    .comparer { width: 100%; margin-top: 10px; padding: 8px 12px; border: 0; border-radius: 8px; background: var(--accent); color: var(--accent-texte); font-weight: 600; letter-spacing: 0.01em; }
    .aide { margin: 8px 0 0; font-size: 12px; color: var(--doux); }
    .aide[hidden] { display: none; }
  `;

  function logo() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 32 32');
    svg.setAttribute('class', 'logo');
    svg.setAttribute('aria-hidden', 'true');
    const fond = document.createElementNS(ns, 'rect');
    Object.entries({ width: 32, height: 32, rx: 8, class: 'logo-fond' }).forEach(([k, v]) => fond.setAttribute(k, v));
    const traits = document.createElementNS(ns, 'path');
    traits.setAttribute('d', 'M21.2 11.2A7 7 0 1 0 21.2 20.8');
    traits.setAttribute('class', 'logo-trait');
    svg.append(fond, traits);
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
    return div;
  }

  function afficher(res) {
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
  }

  // ---------- Lecture de la page ----------

  async function verifier() {
    if (location.href !== etat.adresse) {
      etat = { adresse: location.href, essais: 0, fini: false };
      retirer();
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
    if (res && location.href === adresse && fermeeSur !== adresse) afficher(res);
  }

  // La fenêtre de l'extension, ouverte depuis la bulle, demande les codes-barres déjà lus ici
  // (Chrome ne la laisse pas relire la page dans ce cas).
  chrome.runtime.onMessage.addListener((message, expediteur, repondre) => {
    if (expediteur.id !== chrome.runtime.id || message?.type !== 'codes') return false;
    repondre(lireCodesPage());
    return false;
  });

  verifier();
  setInterval(verifier, INTERVALLE_MS);
})();
