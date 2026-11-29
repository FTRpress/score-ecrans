'use strict';
/**
 * DONNÉES D'EXEMPLE — produits, boutiques et avis inventés pour tester le moteur.
 * À remplacer par de vraies données récupérées sur les sites marchands.
 */

const revendeurs = {
  'Boutique A': { note: 4.5, vendeurDirect: true, retourJours: 30 },
  'Boutique B': { note: 4.2, vendeurDirect: true, retourJours: 14 },
  'Boutique C': { note: 3.9, vendeurDirect: true, retourJours: 14 },
  'Vendeur marketplace Z': { note: 3.1, vendeurDirect: false, retourJours: 14 },
};

const catalogue = [
  {
    id: 'A', ean: '2000000000008', nom: 'Modèle A — 24" FHD IPS 100 Hz',
    specs: { taille: 24, resolution: 'FHD', frequence: 100, dalle: 'IPS', tempsReponseMs: 4, garantieAns: 2,
      materiaux: { chassis: 'plastique', pied: 'plastique' }, reglages: ['inclinaison'] },
    offres: [
      { boutique: 'Boutique A', prix: 129, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 125, livraison: { prix: 9.99, delaiJours: 4 } },
      { boutique: 'Vendeur marketplace Z', prix: 115, livraison: { prix: 0, delaiJours: 8 } },
    ],
    avis: { note: 4.4, nombre: 860, repartition: { 5: 520, 4: 220, 3: 60, 2: 25, 1: 35 }, textes: [
      'Livré en 2 jours, bien emballé. Image très correcte pour le prix.',
      'Pied un peu bancal mais l\'écran fait le job.',
      'Très bon rapport qualité prix, je recommande.',
      'Colis arrivé avec un carton abîmé mais l\'écran était intact.',
      'Après 8 mois toujours parfait, aucun pixel mort.',
      'Plastique un peu cheap, mais rien de grave.',
    ] },
  },
  {
    id: 'B', ean: '2000000000015', nom: 'Modèle B — 27" QHD IPS 165 Hz',
    specs: { taille: 27, resolution: 'QHD', frequence: 165, dalle: 'IPS', tempsReponseMs: 1, garantieAns: 3,
      materiaux: { chassis: 'plastique', pied: 'metal' }, reglages: ['hauteur', 'inclinaison', 'pivot'] },
    offres: [
      { boutique: 'Boutique A', prix: 249, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 239, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Vendeur marketplace Z', prix: 219, livraison: { prix: 6.99, delaiJours: 7 } },
    ],
    avis: { note: 4.6, nombre: 1240, repartition: { 5: 900, 4: 230, 3: 55, 2: 20, 1: 35 }, textes: [
      'Superbe écran pour jouer, très fluide.',
      'Livraison rapide, reçu en avance.',
      'Finition solide, pied en métal très stable.',
      'Un pixel mort à la réception, remplacé par le SAV sans souci.',
      'Depuis 1 an aucun souci, couleurs magnifiques.',
      'Parfait pour le jeu et le travail.',
    ] },
  },
  {
    id: 'C', ean: '2000000000022', nom: 'Modèle C — 27" QHD VA 144 Hz',
    specs: { taille: 27, resolution: 'QHD', frequence: 144, dalle: 'VA', tempsReponseMs: 1, garantieAns: 2,
      materiaux: { chassis: 'plastique', pied: 'plastique' }, reglages: ['inclinaison'] },
    offres: [
      { boutique: 'Boutique B', prix: 199, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 205, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.1, nombre: 430, repartition: { 5: 220, 4: 110, 3: 45, 2: 20, 1: 35 }, textes: [
      'Bon écran mais du flou sur les noirs en jeu.',
      'Livraison en retard de 5 jours, service client injoignable.',
      'Écran tombé en panne au bout de 6 mois, plus d\'image.',
      'Correct pour le prix.',
      'Le pied est fragile et bouge beaucoup.',
      'Bien emballé, rien à dire sur la livraison.',
    ] },
  },
  {
    id: 'D', ean: '2000000000039', nom: 'Modèle D — 32" 4K IPS 60 Hz',
    specs: { taille: 32, resolution: '4K', frequence: 60, dalle: 'IPS', tempsReponseMs: 5, garantieAns: 3,
      materiaux: { chassis: 'aluminium', pied: 'aluminium' }, reglages: ['hauteur', 'inclinaison', 'pivot', 'rotation'] },
    offres: [
      { boutique: 'Boutique A', prix: 349, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 359, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.5, nombre: 310, repartition: { 5: 210, 4: 65, 3: 15, 2: 8, 1: 12 }, textes: [
      'Parfait pour la bureautique et la photo, image très nette.',
      'Finition haut de gamme, pied en alu très solide.',
      'Livré rapidement, emballage soigné.',
      'Pas fait pour le jeu, seulement 60 Hz.',
      'Depuis 2 ans il fonctionne toujours parfaitement.',
      'Un peu cher mais la qualité est là.',
    ] },
  },
  {
    id: 'E', ean: '2000000000046', nom: 'Modèle E — 24" FHD TN 75 Hz',
    specs: { taille: 24, resolution: 'FHD', frequence: 75, dalle: 'TN', tempsReponseMs: 5, garantieAns: 1,
      materiaux: { chassis: 'plastique', pied: 'plastique' }, reglages: ['inclinaison'] },
    offres: [
      { boutique: 'Vendeur marketplace Z', prix: 89, livraison: { prix: 12.99, delaiJours: 10 } },
      { boutique: 'Boutique C', prix: 99, livraison: { prix: 0, delaiJours: 4 } },
    ],
    avis: { note: 3.6, nombre: 95, repartition: { 5: 35, 4: 20, 3: 15, 2: 10, 1: 15 }, textes: [
      'Couleurs ternes, angles de vision mauvais.',
      'Colis jamais reçu, remboursé après trois semaines.',
      'Il clignote depuis le deuxième mois.',
      'Pour le prix ça dépanne.',
      'Livraison très lente.',
      'Écran défectueux, renvoyé.',
    ] },
  },
  {
    id: 'F', ean: '2000000000053', nom: 'Modèle F — 27" QHD OLED 240 Hz',
    specs: { taille: 27, resolution: 'QHD', frequence: 240, dalle: 'OLED', tempsReponseMs: 0.03, garantieAns: 3,
      materiaux: { chassis: 'metal', pied: 'metal' }, reglages: ['hauteur', 'inclinaison', 'pivot', 'rotation'] },
    offres: [
      { boutique: 'Boutique A', prix: 699, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 679, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.8, nombre: 12, repartition: { 5: 11, 4: 0, 3: 0, 2: 0, 1: 1 }, textes: [
      'Incroyable, la meilleure image que j\'ai vue.',
      'Livraison rapide et soignée.',
      'Très cher mais exceptionnel.',
    ] },
  },

  // ----- Autres catégories : notés sur 4 critères (prix, avis, livraison, fiabilité).
  //       Leurs caractéristiques (specs) servent seulement à les comparer sur le site. -----
  {
    id: 'G', ean: '2000000001012', categorie: 'electromenager', nom: 'Aspirateur balai G — sans fil, 60 min',
    specs: { marque: 'Marque fictive', type: 'Aspirateur balai', puissanceW: 230, capaciteL: 0.76, autonomieMin: 60, bruitDb: 80, poidsKg: 2.9, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 299, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 279, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 319, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.5, nombre: 2100, repartition: { 5: 1450, 4: 420, 3: 110, 2: 50, 1: 70 }, textes: [
      'Très puissant, la batterie tient vraiment une heure.',
      'Livré rapidement, bien emballé.',
      'Après un an aucun souci, je recommande.',
      'Un peu lourd pour les escaliers.',
      'La batterie ne fonctionne plus au bout de 14 mois.',
    ] },
  },
  {
    id: 'H', ean: '2000000001029', categorie: 'electromenager', nom: 'Aspirateur balai H — sans fil, 40 min',
    specs: { marque: 'Marque fictive', type: 'Aspirateur balai', puissanceW: 150, capaciteL: 0.5, autonomieMin: 40, bruitDb: 84, poidsKg: 2.4, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 149, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 149, livraison: { prix: 5.99, delaiJours: 4 } },
    ],
    avis: { note: 4.0, nombre: 640, repartition: { 5: 330, 4: 160, 3: 70, 2: 30, 1: 50 }, textes: [
      'Bon rapport qualité prix.',
      'Colis arrivé en retard de trois jours.',
      'Tombe en panne après six mois, renvoyé au SAV.',
      'Léger et pratique.',
    ] },
  },
  {
    id: 'I', ean: '2000000001036', categorie: 'jeu-video', nom: 'Jeu vidéo fictif — édition standard (PS5)',
    offres: [
      { boutique: 'Boutique A', prix: 69.99, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 64.99, livraison: { prix: 4.99, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 71.99, livraison: { prix: 0, delaiJours: 1 } },
    ],
    avis: { note: 4.6, nombre: 320, repartition: { 5: 250, 4: 45, 3: 12, 2: 5, 1: 8 }, textes: [
      'Excellent jeu, des dizaines d\'heures de plaisir.',
      'Reçu le jour de la sortie, parfait.',
      'Histoire un peu courte mais très beau.',
    ] },
  },
  {
    id: 'J', ean: '2000000001043', categorie: 'audio', nom: 'Casque audio J — Bluetooth, réduction de bruit',
    offres: [
      { boutique: 'Boutique A', prix: 249, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 199, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Vendeur marketplace Z', prix: 179, livraison: { prix: 0, delaiJours: 9 } },
    ],
    avis: { note: 4.4, nombre: 1500, repartition: { 5: 950, 4: 340, 3: 110, 2: 40, 1: 60 }, textes: [
      'Réduction de bruit bluffante dans le train.',
      'Confortable même après plusieurs heures.',
      'Livraison rapide.',
      'Toujours parfait après deux ans.',
    ] },
  },
  {
    // Vendu par une seule boutique suivie : le prix ne peut pas être comparé, donc pas de note
    id: 'K', ean: '2000000001050', categorie: 'audio', nom: 'Casque audio K — filaire',
    offres: [
      { boutique: 'Boutique A', prix: 59, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.1, nombre: 210, repartition: { 5: 120, 4: 50, 3: 20, 2: 8, 1: 12 }, textes: [
      'Bon son pour le prix.',
      'Le câble est un peu court.',
    ] },
  },
  {
    id: 'L', ean: '2000000001067', categorie: 'electromenager', nom: 'Aspirateur balai L — sans fil, 50 min',
    specs: { marque: 'Marque fictive', type: 'Aspirateur balai', puissanceW: 180, capaciteL: 0.6, autonomieMin: 50, bruitDb: 78, poidsKg: 2.6, garantieAns: 3 },
    offres: [
      { boutique: 'Boutique A', prix: 219, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 229, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.3, nombre: 870, repartition: { 5: 520, 4: 210, 3: 70, 2: 30, 1: 40 }, textes: [
      'Silencieux et efficace sur les tapis.',
      'Livraison rapide, rien à dire.',
      'Fonctionne toujours parfaitement après un an.',
    ] },
  },

  // Mobilier et literie
  {
    id: 'M', ean: '2000000001074', categorie: 'mobilier', nom: 'Matelas M — 140 × 190, mousse à mémoire de forme',
    specs: { marque: 'Marque fictive', type: 'Matelas', matiere: 'mousse à mémoire de forme', dimensionsCm: '140 × 190', fermete: 'ferme', epaisseurCm: 24, poidsKg: 28, garantieAns: 10 },
    offres: [
      { boutique: 'Boutique A', prix: 449, livraison: { prix: 0, delaiJours: 5 } },
      { boutique: 'Boutique C', prix: 479, livraison: { prix: 0, delaiJours: 4 } },
    ],
    avis: { note: 4.5, nombre: 1320, repartition: { 5: 900, 4: 270, 3: 80, 2: 30, 1: 40 }, textes: [
      'Très confortable, je dors beaucoup mieux.',
      'Livré roulé, bien emballé, il a vite repris sa forme.',
      'Aucun souci après un an, toujours aussi ferme.',
    ] },
  },
  {
    id: 'N', ean: '2000000001081', categorie: 'mobilier', nom: 'Matelas N — 140 × 190, ressorts ensachés',
    specs: { marque: 'Marque fictive', type: 'Matelas', matiere: 'ressorts ensachés', dimensionsCm: '140 × 190', fermete: 'équilibré', epaisseurCm: 22, poidsKg: 32, garantieAns: 5 },
    offres: [
      { boutique: 'Boutique B', prix: 399, livraison: { prix: 29, delaiJours: 8 } },
      { boutique: 'Boutique C', prix: 419, livraison: { prix: 0, delaiJours: 6 } },
    ],
    avis: { note: 3.9, nombre: 410, repartition: { 5: 190, 4: 110, 3: 50, 2: 25, 1: 35 }, textes: [
      'Bon accueil mais un peu chaud.',
      'Livraison en retard d\'une semaine.',
      'Un ressort se fait sentir après quelques mois, défectueux.',
    ] },
  },

  // Bricolage et jardin
  {
    id: 'O', ean: '2000000001098', categorie: 'bricolage', nom: 'Perceuse-visseuse O — 18 V, 2 batteries',
    specs: { marque: 'Marque fictive', type: 'Perceuse-visseuse', alimentation: 'batterie', tensionV: 18, batterieAh: 2, accessoires: ['2 batteries', 'chargeur', 'coffret'], poidsKg: 1.6, garantieAns: 3 },
    offres: [
      { boutique: 'Boutique A', prix: 129, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 139, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 4.6, nombre: 960, repartition: { 5: 700, 4: 180, 3: 40, 2: 15, 1: 25 }, textes: [
      'Puissante, perce le béton sans problème.',
      'Colis reçu rapidement.',
      'Toujours parfait après deux ans de chantier.',
    ] },
  },
  {
    id: 'P', ean: '2000000001104', categorie: 'bricolage', nom: 'Perceuse-visseuse P — 12 V, 1 batterie',
    specs: { marque: 'Marque fictive', type: 'Perceuse-visseuse', alimentation: 'batterie', tensionV: 12, batterieAh: 1.5, accessoires: ['1 batterie', 'chargeur'], poidsKg: 1.1, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 69, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 64, livraison: { prix: 4.99, delaiJours: 4 } },
    ],
    avis: { note: 4.1, nombre: 530, repartition: { 5: 280, 4: 140, 3: 55, 2: 20, 1: 35 }, textes: [
      'Légère, parfaite pour le montage de meubles.',
      'Livraison rapide.',
      'La batterie ne marche plus au bout d\'un an.',
    ] },
  },

  // Équipement sportif
  {
    id: 'Q', ean: '2000000001111', categorie: 'sport', nom: 'Vélo d\'appartement Q — 16 niveaux',
    specs: { marque: 'Marque fictive', type: 'Vélo d\'appartement', niveau: 'tous niveaux', resistance: 'magnétique, 16 niveaux', programmes: 12, poidsMaxKg: 130, dimensionsCm: '95 × 54 × 140', poidsKg: 38, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 349, livraison: { prix: 0, delaiJours: 4 } },
      { boutique: 'Boutique B', prix: 329, livraison: { prix: 19.99, delaiJours: 5 } },
    ],
    avis: { note: 4.4, nombre: 380, repartition: { 5: 240, 4: 85, 3: 25, 2: 10, 1: 20 }, textes: [
      'Silencieux et stable, très bon vélo.',
      'Livré en avance, montage facile.',
      'Fonctionne toujours après un an d\'utilisation quotidienne.',
    ] },
  },
  {
    id: 'R', ean: '2000000001128', categorie: 'sport', nom: 'Vélo d\'appartement R — 8 niveaux',
    specs: { marque: 'Marque fictive', type: 'Vélo d\'appartement', niveau: 'débutant', resistance: 'magnétique, 8 niveaux', poidsMaxKg: 100, dimensionsCm: '85 × 50 × 120', poidsKg: 24, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 189, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 199, livraison: { prix: 0, delaiJours: 3 } },
    ],
    avis: { note: 3.8, nombre: 290, repartition: { 5: 120, 4: 80, 3: 45, 2: 20, 1: 25 }, textes: [
      'Correct pour débuter mais un peu bancal.',
      'Livraison rapide.',
      'Grince après quelques semaines.',
    ] },
  },

  // Informatique
  {
    id: 'S', ean: '2000000001135', categorie: 'informatique', nom: 'Ordinateur portable S — 15,6", 16 Go, 512 Go',
    specs: { marque: 'Marque fictive', type: 'Ordinateur portable', processeur: 'processeur fictif 8 cœurs', memoireGo: 16, stockageGo: 512, ecranPouces: 15.6, autonomieH: 10, systeme: 'Windows', poidsKg: 1.8, garantieAns: 2 },
    offres: [
      { boutique: 'Boutique A', prix: 799, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique B', prix: 779, livraison: { prix: 0, delaiJours: 3 } },
      { boutique: 'Boutique C', prix: 829, livraison: { prix: 0, delaiJours: 2 } },
    ],
    avis: { note: 4.5, nombre: 740, repartition: { 5: 500, 4: 160, 3: 40, 2: 15, 1: 25 }, textes: [
      'Rapide et silencieux, l\'écran est très beau.',
      'Livraison rapide et soignée.',
      'Aucun problème après un an.',
    ] },
  },
  {
    id: 'T', ean: '2000000001142', categorie: 'informatique', nom: 'Ordinateur portable T — 14", 8 Go, 256 Go',
    specs: { marque: 'Marque fictive', type: 'Ordinateur portable', processeur: 'processeur fictif 4 cœurs', memoireGo: 8, stockageGo: 256, ecranPouces: 14, autonomieH: 7, systeme: 'Windows', poidsKg: 1.5, garantieAns: 1 },
    offres: [
      { boutique: 'Boutique A', prix: 499, livraison: { prix: 0, delaiJours: 2 } },
      { boutique: 'Boutique C', prix: 489, livraison: { prix: 9.99, delaiJours: 4 } },
    ],
    avis: { note: 3.9, nombre: 450, repartition: { 5: 210, 4: 120, 3: 55, 2: 25, 1: 40 }, textes: [
      'Correct pour la bureautique, un peu lent.',
      'Colis arrivé en retard.',
      'Écran noir au bout de huit mois, renvoyé au SAV.',
    ] },
  },
];

// Dans l'extension (sans `module`), `catalogue` et `revendeurs` restent lisibles par les scripts suivants.
if (typeof module !== 'undefined') module.exports = { catalogue, revendeurs };
