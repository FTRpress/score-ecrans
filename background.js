'use strict';
// Partie invisible de l'extension. Elle répond à la bulle des pages produit :
// « voici les codes-barres de la page » → « voici la note à afficher ».
// Les données viennent du site (donnees.json), gardées une heure en mémoire.
importScripts('moteur-score.js', 'donnees-exemple.js', 'reconnaissance.js', 'noter.js', 'site/construire-site.js');

const URL_SITE = 'https://ftrpress.github.io/score-ecrans/';
const URL_DONNEES = `${URL_SITE}donnees.json`;
const DUREE_CACHE_MS = 60 * 60 * 1000;
let cache = null; // { donnees, le }

async function donneesAJour() {
  if (cache && Date.now() - cache.le < DUREE_CACHE_MS) return cache.donnees;
  let donnees = { catalogue, revendeurs, demo: true }; // données d'exemple si le site est injoignable
  try {
    const reponse = await fetch(URL_DONNEES, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
    const d = await reponse.json();
    if (Array.isArray(d.catalogue) && d.revendeurs && typeof d.revendeurs === 'object') {
      donnees = { catalogue: d.catalogue, revendeurs: d.revendeurs, demo: d.demo !== false };
    }
  } catch { /* hors ligne ou fichier invalide */ }
  cache = { donnees, le: Date.now() };
  return donnees;
}

chrome.runtime.onMessage.addListener((message, expediteur, repondre) => {
  // Seulement les messages de notre propre bulle, dans un onglet
  if (expediteur.id !== chrome.runtime.id || !expediteur.tab) return false;

  if (message?.type === 'noter' && Array.isArray(message.codes)) {
    (async () => {
      const { usage } = await chrome.storage.local.get('usage');
      const donnees = await donneesAJour();
      let hote = null; // boutique de l'onglet, d'après Chrome (pas d'après la page)
      try { hote = new URL(expediteur.url || expediteur.tab.url).hostname; } catch { /* adresse inconnue */ }
      const res = noterPage(message.codes.slice(0, 200), donnees, usage, { reconnaitre, classer: MoteurScore.classer, nomCategorie: MoteurScore.nomCategorie }, hote);
      // Adresse de la fiche du produit sur le site (bouton « Voir l'analyse complète »)
      if (res) res.fiche = URL_SITE + (ConstruireSite.fichesDuCatalogue(donnees.catalogue, MoteurScore).get(res.id) ?? '');
      repondre(res);
    })().catch(() => repondre(null));
    return true; // réponse envoyée plus tard
  }

  if (message?.type === 'ouvrir-fenetre') {
    // Ouvre la fenêtre de l'extension (prix par boutique). Refusé sur certaines versions de Chrome :
    // la bulle explique alors de cliquer sur l'icône.
    chrome.action.openPopup().then(() => repondre(true), () => repondre(false));
    return true;
  }
  return false;
});
