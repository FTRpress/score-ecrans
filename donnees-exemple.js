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

  // ----- Autres catégories : notés sur 4 critères (prix, avis, livraison, fiabilité), sans fiche technique -----
  {
    id: 'G', ean: '2000000001012', categorie: 'electromenager', nom: 'Aspirateur balai G — sans fil, 60 min',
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
];

// Produit de la semaine (site) : n'importe quel produit, seulement comparé sur le prix.
const produitSemaine = {
  nom: 'Jeu vidéo fictif — édition standard (PS5)',
  offres: [
    { boutique: 'Boutique A', prix: 69.99, livraison: { prix: 0, delaiJours: 2 } },
    { boutique: 'Boutique B', prix: 64.99, livraison: { prix: 4.99, delaiJours: 3 } },
    { boutique: 'Boutique C', prix: 71.99, livraison: { prix: 0, delaiJours: 1 } },
  ],
};

// Dans l'extension (sans `module`), `catalogue` et `revendeurs` restent lisibles par les scripts suivants.
if (typeof module !== 'undefined') module.exports = { catalogue, revendeurs, produitSemaine };
