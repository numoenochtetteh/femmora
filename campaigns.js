// All offers and releases below are editable examples for the collection preview.
// Use fixed dates: a returning visitor must never see an artificially reset timer.
export const campaign = {
  id: 'little-treat-edit',
  name: 'Selected Styles Sale',
  startsAt: '2026-10-24T00:00:00Z',
  endsAt: '2026-11-15T23:59:59Z',
  percentOff: 20,
  productIds: ['blue-stripe-shirt', 'polka-dot-dress', 'gingham-halter', 'gingham-shorts'],
  preview: true,
};

// Upcoming styles are preview-only and deliberately excluded from the purchasable catalogue.
export const upcomingProducts = [
  {
    "id": "brown-check-mini",
    "name": "The Brown Check Mini",
    "category": "Dresses",
    "price": 320,
    "color": "Brown plaid",
    "description": "A plaid mini with an off-shoulder neckline and button-front detailing.",
    "remoteImage": "https://cdn.shopify.com/s/files/1/0874/8898/7378/files/6e4ff2ee861e_image_20261208-102757.png?v=1796726904",
    "preview": true
  },
  {
    "id": "meadow-bloom-mini",
    "name": "The Meadow Bloom Mini",
    "category": "Dresses",
    "price": 340,
    "color": "Beige floral",
    "description": "A delicate floral mini with a smocked bodice and a flared skirt.",
    "remoteImage": "https://cdn.shopify.com/s/files/1/0874/8898/7378/files/a06f6b8ca08f_image_20261208-102949.png?v=1796726983",
    "preview": true
  },
  {
    "id": "dot-affair-top",
    "name": "The Dot Affair Top",
    "category": "Tops",
    "price": 190,
    "color": "White polka dot",
    "description": "A playful polka dot top with a flattering wrap silhouette.",
    "remoteImage": "https://cdn.shopify.com/s/files/1/0874/8898/7378/files/c66a33f3ee09_image_20261208-103051.png?v=1796727003",
    "preview": true
  },
  {
    "id": "rosette-day-dress",
    "name": "The Rosette Day Dress",
    "category": "Dresses",
    "price": 360,
    "color": "Cream floral",
    "description": "A graceful floral dress with a tie-waist finish.",
    "remoteImage": "https://cdn.shopify.com/s/files/1/0874/8898/7378/files/d132e92c579f_image_20261208-103139.png?v=1796727031",
    "preview": true
  },
  {
    "id": "scarlet-tile-dress",
    "name": "The Scarlet Tile Dress",
    "category": "Dresses",
    "price": 390,
    "color": "Red print",
    "description": "A statement printed dress with a defined waist and flared silhouette.",
    "remoteImage": "https://cdn.shopify.com/s/files/1/0874/8898/7378/files/447b40d69e2c_image_20261208-103206.png?v=1796727052",
    "preview": true
  },
  {
    "id": "pink-whisper-dress",
    "name": "The Pink Whisper Dress",
    "category": "Dresses",
    "price": 420,
    "color": "Pink floral",
    "description": "A romantic floral dress with a flowing asymmetric hem.",
    "remoteImage": "https://cdn.shopify.com/s/files/1/0874/8898/7378/files/80b5250bb982_image_20261208-103259.png?v=1796726399",
    "preview": true
  }
];

export const drops = [
  {
    "id": "soft-romance",
    "number": "01",
    "name": "Soft Romance",
    "tagline": "Soft silhouettes and timeless feminine details.",
    "description": "Discover two feminine mini dresses.",
    "releasesAt": "2026-12-18T18:00:00Z",
    "productIds": [
      "brown-check-mini",
      "meadow-bloom-mini"
    ],
    "closedProductIds": [
      "meadow-bloom-mini"
    ],
    "preview": true
  },
  {
    "id": "print-story",
    "number": "02",
    "name": "Print Story",
    "tagline": "Playful prints for effortlessly styled days.",
    "description": "Discover a polka dot top and a floral day dress.",
    "releasesAt": "2026-12-25T18:00:00Z",
    "productIds": [
      "dot-affair-top",
      "rosette-day-dress"
    ],
    "closedProductIds": [],
    "preview": true
  },
  {
    "id": "bold-bloom",
    "number": "03",
    "name": "Bold Bloom",
    "tagline": "Statement colours and unforgettable silhouettes.",
    "description": "Discover two statement printed dresses.",
    "releasesAt": "2027-01-08T18:00:00Z",
    "productIds": [
      "scarlet-tile-dress",
      "pink-whisper-dress"
    ],
    "closedProductIds": [
      "scarlet-tile-dress"
    ],
    "preview": true
  }
];

export function campaignStatus(now = Date.now()) {
  if (now < Date.parse(campaign.startsAt)) return 'scheduled';
  return now < Date.parse(campaign.endsAt) ? 'active' : 'ended';
}

export function offerFor(id, now = Date.now()) {
  return campaignStatus(now) === 'active' && campaign.productIds.includes(id) ? campaign : null;
}

export function priceFor(product, now = Date.now()) {
  const offer = offerFor(product.id, now);
  return offer ? Math.round(product.price * (100 - offer.percentOff)) / 100 : product.price;
}

export function countdownParts(deadline, now = Date.now()) {
  const remaining = Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000));
  return { days: Math.floor(remaining / 86400), hours: Math.floor(remaining / 3600) % 24, minutes: Math.floor(remaining / 60) % 60, seconds: remaining % 60 };
}

export function dropStatus(drop, now = Date.now()) {
  return now < Date.parse(drop.releasesAt) ? 'upcoming' : 'released';
}

export function isReservable(dropId, productId, now = Date.now()) {
  const drop = drops.find((entry) => entry.id === dropId);
  return Boolean(drop && drop.productIds.includes(productId) && !drop.closedProductIds?.includes(productId) && dropStatus(drop, now) === 'upcoming');
}
