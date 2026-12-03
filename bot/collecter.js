'use strict';
/**
 * Bot de collecte, lancé chaque jour par GitHub (.github/workflows/bot.yml).
 *   node bot/collecter.js [dossier_de_sortie]
 *
 * 1. Télécharge les flux produits officiels (adresses rangées dans les « Secrets » GitHub).
 * 2. Les transforme et calcule les notes.
 * 3. Écrit le site et donnees.json (lu par l'extension) dans le dossier de sortie.
 *
 * Node.js 20 ou plus, sans dépendance. Ne lit JAMAIS les pages des boutiques : uniquement leurs flux.
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RACINE = path.join(__dirname, '..');
const adaptateur = require('../adaptateur-flux');
const moteur = require('../moteur-score');
const exemple = require('../donnees-exemple');
const { construireSite } = require('../site/construire-site');
const { preparer } = require('./preparer');
const { mettreAJourHistorique } = require('./historique');
const { creerLecteurCsv, creerSelection } = require('./catalogue-awin');
const { Readable, pipeline } = require('stream');

// Notre propre site : l'historique des prix publié la veille
const URL_HISTORIQUE = 'https://ftrpress.github.io/score-ecrans/historique.json';

// Absent (première fois) : historique vide. Autre problème : on arrête tout, pour ne pas effacer l'historique
// (le site garde alors la version de la veille, et le bot réessaie le lendemain).
async function lireHistorique() {
  const reponse = await fetch(URL_HISTORIQUE, { cache: 'no-store', signal: AbortSignal.timeout(60 * 1000), headers: { 'User-Agent': 'compara-bot' } });
  if (reponse.status === 404) { console.log('Historique des prix : aucun, on commence aujourd\'hui.'); return null; }
  if (!reponse.ok) throw new Error(`historique des prix illisible (réponse ${reponse.status})`);
  return reponse.json();
}

const TAILLE_MAX = 300 * 1024 * 1024; // 300 Mo : au-delà, filtrer le flux (catégories, colonnes) côté Awin
const DELAI_MAX_MS = 5 * 60 * 1000;

const lireJson = (fichier) => JSON.parse(fs.readFileSync(path.join(RACINE, 'donnees', fichier), 'utf8'));

async function telecharger(url) {
  if (!/^https:\/\//.test(url)) throw new Error('adresse non https');
  const reponse = await fetch(url, { signal: AbortSignal.timeout(DELAI_MAX_MS), headers: { 'User-Agent': 'compara-bot' } });
  if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);
  const taille = Number(reponse.headers.get('content-length'));
  if (taille > TAILLE_MAX) throw new Error('fichier trop gros');
  let octets = Buffer.from(await reponse.arrayBuffer());
  if (octets.length > TAILLE_MAX) throw new Error('fichier trop gros');
  if (octets[0] === 0x1f && octets[1] === 0x8b) octets = zlib.gunzipSync(octets, { maxOutputLength: TAILLE_MAX });
  else if (octets[0] === 0x50 && octets[1] === 0x4b) throw new Error('format ZIP : choisir « gzip » ou « aucune compression » dans Awin');
  return octets.toString('utf8').replace(/^﻿/, '');
}

// Catalogue Awin (toutes les boutiques acceptées dans un seul flux, plusieurs centaines de Mo) :
// lu morceau par morceau, sans jamais garder le fichier entier en mémoire.
const TAILLE_MAX_CATALOGUE = 4 * 1024 * 1024 * 1024; // 4 Go une fois décompressé
const DELAI_MAX_CATALOGUE_MS = 25 * 60 * 1000;

async function lireCatalogue(url, source) {
  if (!/^https:\/\//.test(url)) throw new Error('adresse non https');
  const reponse = await fetch(url, { signal: AbortSignal.timeout(DELAI_MAX_CATALOGUE_MS), headers: { 'User-Agent': 'compara-bot' } });
  if (!reponse.ok) throw new Error(`réponse ${reponse.status}`);
  const brut = Readable.fromWeb(reponse.body);
  const iterateur = brut[Symbol.asyncIterator]();
  const premier = await iterateur.next();
  if (premier.done) throw new Error('flux vide');
  if (premier.value[0] === 0x50 && premier.value[1] === 0x4b) throw new Error('format ZIP : choisir « gzip » dans Awin');
  const reste = Readable.from((async function* () {
    yield premier.value;
    for (;;) { const r = await iterateur.next(); if (r.done) return; yield r.value; }
  })());
  const estGzip = premier.value[0] === 0x1f && premier.value[1] === 0x8b;
  const flux = estGzip ? pipeline(reste, zlib.createGunzip(), () => {}) : reste;

  const selection = creerSelection({ maxParRubrique: source.maxParRubrique, boutiquesExclues: source.boutiquesExclues });
  const lecteur = creerLecteurCsv(selection.ligne, source.separateur || ',');
  const decodeur = new TextDecoder('utf-8');
  let total = 0;
  for await (const morceau of flux) {
    total += morceau.length;
    if (total > TAILLE_MAX_CATALOGUE) throw new Error('fichier trop gros');
    lecteur.ecrire(decodeur.decode(morceau, { stream: true }));
  }
  lecteur.ecrire(decodeur.decode());
  lecteur.finir();
  return selection.resultat();
}

async function principal() {
  const sortie = path.resolve(process.argv[2] || path.join(RACINE, '_site'));
  const sources = lireJson('sources.json').programmes;

  // Seuls les flux dont le secret est rempli sont téléchargés. L'adresse (qui contient la clé) n'est jamais affichée.
  const telechargements = {};
  const fichesCatalogue = {};
  const sourcesUtilisees = [];
  for (const s of sources) {
    const url = process.env[s.secret];
    if (!url) { sourcesUtilisees.push(s); continue; }
    if (s.type === 'catalogue-awin') {
      try {
        const r = await lireCatalogue(url.trim(), s);
        const collecteLe = new Date().toISOString();
        const c = r.compte;
        console.log(`${s.boutique} : ${c.lignes} produits lus, ${c.gardees} gardés avant tri (écartés : ${c.horsStock} hors stock, `
          + `${c.sansEan} sans code-barres, ${c.sansRubrique} sans rubrique reconnue, ${c.autres} autres).`);
        console.log(`  Par rubrique : ${Object.entries(r.resume).map(([k, n]) => `${k} ${n}`).join(', ')}.`);
        console.log(`  ${r.boutiques.length} boutique(s) : ${r.boutiques.map((b) => b.boutique).join(', ')}.`);
        for (const b of r.boutiques) {
          sourcesUtilisees.push({ boutique: b.boutique, vendeur: s.vendeur });
          telechargements[b.boutique] = { csv: b.csv, collecteLe };
        }
        Object.assign(fichesCatalogue, r.fiches);
      } catch (e) {
        sourcesUtilisees.push(s);
        telechargements[s.boutique] = { erreur: e.message };
      }
      continue;
    }
    sourcesUtilisees.push(s);
    try {
      telechargements[s.boutique] = { csv: await telecharger(url.trim()), collecteLe: new Date().toISOString() };
      console.log(`${s.boutique} : flux téléchargé.`);
    } catch (e) {
      telechargements[s.boutique] = { erreur: e.message };
    }
  }

  const resultat = preparer({
    sources: sourcesUtilisees, telechargements,
    // Les fiches écrites à la main (donnees/produits.json) passent avant celles tirées du catalogue
    produits: { ...fichesCatalogue, ...lireJson('produits.json').produits },
    avis: lireJson('avis.json').avis,
    revendeurs: lireJson('revendeurs.json').revendeurs,
    moment: lireJson('moment.json'),
    exemple, adaptateur,
  });
  resultat.journal.forEach((l) => console.log(l));
  if (resultat.erreur) { console.error(resultat.erreur); process.exit(1); }

  // Résumé des données écartées (les 30 premières) pour comprendre ce qui manque
  for (const x of [...resultat.rejets, ...resultat.avertissements].slice(0, 30)) {
    console.log(`  - ${x.niveau} ${x.ref}${x.ean ? ` (${x.ean})` : ''} : ${x.raisons.join(', ')}`);
  }

  const maintenant = new Date();
  // Historique des prix : seulement avec de vrais prix (jamais en démonstration)
  const historique = resultat.demo ? null
    : mettreAJourHistorique(await lireHistorique(), resultat.catalogue, resultat.revendeurs, moteur, maintenant);
  const fichiers = construireSite({ catalogue: resultat.catalogue, revendeurs: resultat.revendeurs, moteur,
    articlesMoment: resultat.articlesMoment, historique, maintenant, demo: resultat.demo });
  if (historique) fichiers['historique.json'] = JSON.stringify(historique);
  fichiers['donnees.json'] = JSON.stringify({
    version: 1, genereLe: maintenant.toISOString(), demo: resultat.demo,
    catalogue: resultat.catalogue, revendeurs: resultat.revendeurs,
  });

  fs.rmSync(sortie, { recursive: true, force: true });
  fs.mkdirSync(sortie, { recursive: true });
  for (const [nom, contenu] of Object.entries(fichiers)) fs.writeFileSync(path.join(sortie, nom), contenu);
  for (const nom of ['style.css', 'contact.js', 'favicon.svg']) fs.copyFileSync(path.join(RACINE, 'site', nom), path.join(sortie, nom));
  console.log(`${Object.keys(fichiers).length} fichiers écrits dans ${sortie}${resultat.demo ? ' (démonstration)' : ''}.`);
}

principal().catch((e) => { console.error(e); process.exit(1); });
