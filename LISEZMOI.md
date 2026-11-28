# Moteur de score — prototype (écrans PC)

Calcule une note sur 10 pour chaque produit, avec 5 critères détaillés : prix, avis, qualité et matériaux, livraison, fiabilité.

## Lancer la démo

Il faut Node.js (https://nodejs.org). Dans le dossier, lance :

```
node demo.js polyvalent
node demo.js jeu
node demo.js bureautique
```

Le classement s'affiche, et les résultats complets sont enregistrés dans `resultats-<usage>.json`.

## Les fichiers

- `moteur-score.js` : le moteur. Il ne dépend de rien et pourra être réutilisé tel quel dans l'extension Chrome.
- `donnees-exemple.js` : 6 écrans, boutiques et avis **inventés** pour tester. À remplacer par de vraies données.
- `demo.js` : affiche le classement.

## Comment chaque note est calculée

- **Prix** : prix total (produit + livraison) de la meilleure offre, comparé aux écrans aux caractéristiques comparables (résolution, dalle, fréquence, taille).
- **Avis** : note moyenne corrigée selon le nombre d'avis (un 5/5 sur 3 avis ne bat pas un 4,6/5 sur 1 000 avis), avec une pénalité si beaucoup d'avis à 1 étoile.
- **Qualité** : matériaux, dalle, réglages, garantie, performances et ce que disent les acheteurs de la fabrication. Pour moitié, la note compare cette qualité à celle attendue au prix du produit.
- **Livraison** : frais (rapportés au prix), délai, et avis qui parlent de la livraison.
- **Fiabilité** : part des avis qui signalent une panne ou un défaut, avis « fonctionne toujours après X mois », et fiabilité du revendeur (note, vente directe ou marketplace, délai de retour).

Quand une donnée manque, le critère est « non disponible » ou « partiel », et l'écran n'a pas de note globale (voir `DONNEES.md`).

La note globale pondère ces 5 critères selon l'usage (`POIDS_PAR_USAGE` dans `moteur-score.js`). Chaque note indique un niveau de confiance selon la quantité de données disponible.

## Prochaines étapes

1. Brancher de vraies données (prix, avis, fiches techniques) des boutiques.
2. Remplacer l'analyse des avis par mots-clés par une IA, plus fine.
3. Vérifier les poids sur des produits déjà sortis depuis longtemps, pour coller au mieux à la réalité.

## Essayer dans Chrome

1. Ouvrir `chrome://extensions`.
2. Activer le « Mode développeur ».
3. Cliquer sur « Charger l’extension non empaquetée » et choisir ce dossier.
4. Cliquer sur l’icône de l’extension (menu en forme de pièce de puzzle).

Après une modification, cliquer sur la flèche de rechargement de l’extension. La démo utilise des données inventées.

## Essayer la reconnaissance d'un écran

Dans un terminal, depuis ce dossier, lancer ce petit serveur visible seulement sur ce Mac (`Ctrl+C` pour l'arrêter) :

```
python3 -m http.server 8000 --bind 127.0.0.1
```

Ouvrir http://127.0.0.1:8000/page-test.html dans Chrome.

Résultat attendu : une bulle « 6,4/10 » en bas à droite de la page (l'extension la montre aussi sur 127.0.0.1 pour ces essais). Un clic sur la bulle, ou sur l'icône de l'extension, ouvre « Sur cette page : Modèle C » avec ses prix par boutique.

La bulle n'apparaît que sur les boutiques listées dans `manifest.json` (`content_scripts`).

Limites : la reconnaissance dépend du code-barres déclaré par la page (JSON-LD ou `itemprop`). Elle ne lit pas les titres. Une page avec plusieurs codes est refusée. Certains sites peuvent ne déclarer aucun code, ou garder celui du produit précédent après un changement sans rechargement. Aucun site marchand n'a été testé : vérifier d'abord que leurs conditions autorisent cette lecture.
