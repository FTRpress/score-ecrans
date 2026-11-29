# Brancher de vraies données

```
flux CSV des marchands ─┐
fiches techniques ──────┤
avis autorisés ─────────┼─> adaptateur-flux.js ─> catalogue + revendeurs ─> moteur-score.js
notes des revendeurs ───┘                    └─> offres + rejets + avertissements
```

## État actuel

Testé uniquement avec des données inventées. Aucun vrai flux n'a encore été lu.

## Tester

Après avoir installé Node.js (https://nodejs.org), dans ce dossier :

```
node test-adaptateur.js
```

## Utiliser

```js
const { transformer } = require('./adaptateur-flux');
const { classer } = require('./moteur-score');

const r = transformer({
  sources: [{
    boutique: 'Darty',
    csv: texteDuFlux,                    // contenu du fichier, déjà décompressé
    collecteLe: dateDuTelechargement,    // date réelle, ex. '2026-11-26T06:00:00Z'
    vendeur: { colonne: 'nom_de_la_colonne_vendeur', directs: ['Darty'] },
    // vendeur: 'direct'  seulement si TOUT le flux est vendu par la boutique
    // colonnes: { prix: 'search_price' }  si les noms réels diffèrent (nom ici à vérifier)
    // etatSiVide: 'neuf'  seulement si le marchand confirme que « vide » veut dire neuf
  }],
  fiches, avis, revendeurs,
});

console.log(r.rejets);                    // données écartées, avec la raison
console.log(r.avertissements);            // données manquantes pour une note complète
const classement = classer(r.catalogue, r.revendeurs, 'polyvalent');
```

Les formats de `fiches`, `avis` et `revendeurs` sont ceux de `donnees-exemple.js`, avec en plus :
- `fiches` et `avis` sont rangés par code-barres (EAN) ;
- chaque avis et chaque revendeur a un champ `source` : d'où vient la donnée. Le module vérifie que le champ est rempli, **pas** que vous avez le droit de l'utiliser.

## Données manquantes

**Écartées par l'adaptateur** (`rejets`) : offre au prix, à la devise, au stock, à l'état, au lien, au vendeur ou au code-barres douteux ; flux trop ancien ; produit sans nom ou sans offre.

**Gardées comme « inconnues »** (`avertissements`) : frais ou délai de livraison, fiche incomplète, avis, informations sur le revendeur. Les avis et notes de revendeur sans `source` ne sont pas transmis.

| Donnée absente | Effet dans le moteur |
|---|---|
| Frais de livraison | L'offre ne peut pas être la meilleure. Si aucune offre n'a de frais connus : prix, livraison et fiabilité non disponibles, qualité partielle |
| Délai de livraison de la meilleure offre | Livraison non disponible |
| Note, nombre ou répartition des avis | Critère avis non disponible |
| Textes d'avis | Fiabilité non disponible ; qualité et livraison partielles |
| Informations sur le revendeur | Fiabilité non disponible |
| Fiche pour la qualité (matériaux, garantie…) | Qualité non disponible |
| Moins de 2 écrans comparables | Prix non disponible ; qualité partielle |

Un critère non disponible a `note: null`. Un critère partiel a `partiel: true` et la liste `manquants`.

Résultat de chaque écran :
- `complete` : les 5 critères sont calculés sans partie manquante ;
- `noteGlobale` : seulement si `complete`, sinon `null` ;
- `notePartielle` : moyenne pondérée des critères disponibles (au moins 2), seulement si incomplet ;
- `couverture` : % du poids total couvert par ces critères (un critère partiel compte en entier).

`classer()` place les notes complètes en premier. Les autres suivent dans l'ordre du catalogue, **sans classement**.

**Dans l'interface :** ne pas afficher `notePartielle` comme une note sur 10 ordinaire. Retirer des informations peut la faire monter. Montrer qu'elle est partielle et lister ce qui manque.

**Avec seulement des flux, aucun écran n'aura de note globale** : il faut aussi des avis autorisés et des informations sur les revendeurs.

## Choix à confirmer

- Un prix collecté il y a plus de 24 h est refusé (`ageMaxHeures`). Vérifier les règles de chaque programme.
- « 2-4 jours » compte pour 4 ; les jours ouvrés sont comptés comme des jours, ce qui peut sous-estimer le délai.
- Seuls les produits neufs et en stock sont gardés.
- Seuls les produits présents dans `fiches` sont lus : cela limite le flux aux écrans suivis.
- Un matériau, une dalle, une résolution ou une garantie hors des listes du moteur rend les critères concernés « non disponibles » (ex. résolution « UWQHD » : pas de note de prix).
- Un écran incomplet mais comparable sur le prix ou la qualité compte dans la référence : il peut modifier les notes des écrans complets.
- Le moteur compare chaque écran aux autres : il lui faut le catalogue de comparaison, pas un seul produit. Avec très peu d'écrans, les notes de prix et de qualité ont peu de sens. Sa « confiance » ne mesure pas tout cela.

## Extension Chrome

`moteur-score.js` se charge comme un script classique et expose `MoteurScore.classer(...)`. Ce chargement a été simulé hors de Chrome. Avec `import` (module ES), il faudrait encore l'adapter.

## Bot quotidien (GitHub)

`.github/workflows/bot.yml` lance chaque jour, gratuitement sur GitHub :
1. les tests (`test-adaptateur.js`, `bot/test-bot.js`) : rien n'est publié si un test échoue ;
2. `node bot/collecter.js _site` : téléchargement des flux, notes, site et `donnees.json` ;
3. la publication sur GitHub Pages.

Réglages dans le dossier `donnees/` :
- `sources.json` : un programme par boutique. L'adresse du flux (qui contient la clé Awin) va dans un **Secret GitHub** du nom indiqué, jamais dans ce fichier. `vendeur` reste `null` tant qu'un vrai flux n'a pas été vérifié : le flux est alors ignoré.
- `produits.json` : les produits suivis (nom, catégorie) et leurs caractéristiques vérifiées (`specs`). Pour les écrans, elles servent à la note ; pour les autres catégories (électroménager, mobilier et literie, bricolage et jardin, équipement sportif, informatique…), elles servent seulement au tableau « Comparaison avec les produits similaires » et ne changent pas la note. La liste des clés reconnues par catégorie est dans le champ `_aide` du fichier et dans `CARACTERISTIQUES` de `moteur-score.js`.
- `avis.json`, `revendeurs.json` : uniquement des sources autorisées, avec `source`.
- `moment.json` : les articles du moment, affichés en premier sur l'accueil (nom, phrase courte, et le code-barres de chaque version). Sans code-barres ou sans offre en stock, l'article s'affiche avec « prix bientôt comparés ».

Comportement :
- aucun secret rempli → site et extension en démonstration (bandeau, Google ne l'indexe pas) ;
- flux configurés mais tous en échec → le bot s'arrête en erreur et **l'ancien site reste en ligne** ;
- sinon → uniquement les vraies données, même incomplètes (écrans « non classés » tant que les avis manquent).

L'extension lit `donnees.json` à l'adresse `URL_DONNEES` de `popup.js` (à remplir après la mise en ligne).

Sur le Mac, sans Node.js : `sh site/generer.sh` crée un aperçu de démonstration dans `~/Desktop/score-ecrans-site`.

Attention : GitHub met en pause les tâches quotidiennes d'un dépôt public sans activité pendant 60 jours. Il prévient par e-mail ; un clic sur « Enable workflow » (onglet Actions) les relance.
