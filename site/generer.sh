#!/bin/sh
# Génère le site dans ~/Desktop/score-ecrans-site à partir du moteur et des données.
# Sur Mac, sans rien installer : JavaScriptCore (inclus dans macOS) + Python 3.
set -e
ICI="$(cd "$(dirname "$0")" && pwd)"
EXT="$(dirname "$ICI")"
SORTIE="${1:-$HOME/Desktop/score-ecrans-site}"
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc

cd "$EXT"
"$JSC" -e '
  load("moteur-score.js"); load("donnees-exemple.js"); load("site/construire-site.js");
  // Articles du moment : sans flux en démonstration, donc sans prix
  const moment = JSON.parse(readFile("donnees/moment.json")).articles || [];
  const articlesMoment = moment.map((a) => ({ nom: a.nom, detail: a.detail || null,
    versions: (a.versions || [{}]).map((v) => ({ plateforme: v.plateforme || null, offres: [] })) }));
  const f = ConstruireSite.construireSite({ catalogue, revendeurs, moteur: MoteurScore, articlesMoment, demo: true });
  f["donnees.json"] = JSON.stringify({ version: 1, genereLe: new Date().toISOString(), demo: true, catalogue, revendeurs });
  print(JSON.stringify(f));
' | python3 -I -c '
import json, os, shutil, sys
sortie, source = sys.argv[1], sys.argv[2]
fichiers = json.load(sys.stdin)
os.makedirs(sortie, exist_ok=True)
# Les anciennes pages qui n existent plus sont retirées
for nom in os.listdir(sortie):
    if (nom.endswith(".html") or nom.endswith(".json")) and nom not in fichiers:
        os.remove(os.path.join(sortie, nom))
for nom, contenu in fichiers.items():
    with open(os.path.join(sortie, nom), "w", encoding="utf-8") as f:
        f.write(contenu)
for nom in ("style.css", "contact.js", "favicon.svg"):
    shutil.copy(os.path.join(source, nom), os.path.join(sortie, nom))
print(len(fichiers), "pages generees dans", sortie)
' "$SORTIE" "$ICI"
