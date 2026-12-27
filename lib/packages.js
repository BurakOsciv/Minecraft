'use strict';

/**
 * Server-authoritative gold shop catalog.
 * The client sends only `packageId`; gold amounts are ALWAYS resolved here
 * to prevent tampering or command injection.
 */
const GOLD_PACKAGES = [
  {
    id: 'nugget-pouch',
    name: 'Nugget Pouch',
    subtitle: 'A shiny handful to kickstart your adventure!',
    category: 'starter',
    art: 'pouch',
    baseGold: 64,
    bonusGold: 0,
    displayPrice: '$1.99',
    badge: 'STARTER',
    badgeColor: 'sky',
    accent: '#38BDF8',
    featured: false,
    perks: ['Instant delivery', 'Great for first test', 'Zero cooldown fees']
  },
  {
    id: 'ingot-stack',
    name: 'Ingot Stack',
    subtitle: 'Crisp freshly-smelted bars straight from the forge.',
    category: 'starter',
    art: 'stack',
    baseGold: 250,
    bonusGold: 50,
    displayPrice: '$4.99',
    badge: '+50 FREE',
    badgeColor: 'emerald',
    accent: '#22C55E',
    featured: false,
    perks: ['300 Total Gold', 'Bonus forge bars', 'Instant delivery']
  },
  {
    id: 'miners-chest',
    name: "Miner's Chest",
    subtitle: 'Overflowing treasure chest loved by top players!',
    category: 'popular',
    art: 'chest',
    baseGold: 500,
    bonusGold: 150,
    displayPrice: '$9.99',
    badge: 'MOST POPULAR',
    badgeColor: 'coral',
    accent: '#FB7185',
    featured: true,
    perks: ['650 Total Gold', '30% bonus gold', 'Server-wide shine']
  },
  {
    id: 'vault-crate',
    name: 'Gold Vault Crate',
    subtitle: 'Heavy reinforced crate packed with gleaming wealth.',
    category: 'popular',
    art: 'crate',
    baseGold: 1000,
    bonusGold: 350,
    displayPrice: '$19.99',
    badge: 'HOT DEAL',
    badgeColor: 'amber',
    accent: '#F59E0B',
    featured: false,
    perks: ['1,350 Total Gold', '35% bonus gold', 'Priority queue']
  },
  {
    id: 'royal-barrel',
    name: 'Royal Gold Barrel',
    subtitle: 'Enough solid gold to gear up your entire guild.',
    category: 'mega',
    art: 'barrel',
    baseGold: 2500,
    bonusGold: 1000,
    displayPrice: '$39.99',
    badge: 'EPIC PACK',
    badgeColor: 'violet',
    accent: '#A855F7',
    featured: false,
    perks: ['3,500 Total Gold', '40% bonus gold', 'Guild-sized loot']
  },
  {
    id: 'dragons-hoard',
    name: "Dragon's Hoard",
    subtitle: 'A legendary mountain of pure radiant Minecraft gold!',
    category: 'mega',
    art: 'hoard',
    baseGold: 5000,
    bonusGold: 2500,
    displayPrice: '$69.99',
    badge: 'BEST VALUE',
    badgeColor: 'gold',
    accent: '#EAB308',
    featured: true,
    perks: ['7,500 Total Gold', '50% HUGE bonus', 'Legendary crown drop']
  }
];

const PACKAGE_MAP = new Map(
  GOLD_PACKAGES.map((pkg) => [
    pkg.id,
    Object.freeze({
      ...pkg,
      totalGold: pkg.baseGold + pkg.bonusGold
    })
  ])
);

function getPublicPackages() {
  return GOLD_PACKAGES.map((pkg) => ({
    ...pkg,
    totalGold: pkg.baseGold + pkg.bonusGold
  }));
}

function getPackageById(id) {
  if (typeof id !== 'string') return null;
  return PACKAGE_MAP.get(id) || null;
}

module.exports = { getPublicPackages, getPackageById };
