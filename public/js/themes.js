// Settings: room names, the look of each setting and its own version of the
// furniture. Shared by the app, the in-browser daily generator and
// tools/generate.mjs.
//
// Never edit the existing room lists: the generator shuffles them, so a change
// would rebuild every case in that setting. Add new settings instead.

export const SETTINGS = {
  manor: ['Library', 'Study', 'Parlour', 'Kitchen', 'Conservatory', 'Ballroom', 'Pantry', 'Gallery', 'Billiard Room'],
  train: ['Dining Car', 'Sleeper', 'Lounge Car', 'Baggage Car', 'Observation Deck', 'Galley', 'Cabin', 'Smoking Car'],
  museum: ['Atrium', 'East Wing', 'Archive', 'Gift Shop', 'Curator\'s Office', 'Restoration Lab', 'Sculpture Hall', 'Café'],
  lighthouse: ['Lantern Room', 'Keeper\'s Quarters', 'Boathouse', 'Storeroom', 'Radio Room', 'Galley', 'Watch Room', 'Pier Shed'],
  lodge: ['Lounge', 'Sauna', 'Ski Room', 'Bar', 'Bunkroom', 'Kitchen', 'Fireside Nook', 'Boot Room'],
  theatre: ['Stage', 'Wings', 'Dressing Room', 'Lobby', 'Box Office', 'Orchestra Pit', 'Prop Room', 'Balcony'],
  vineyard: ['Cellar', 'Tasting Room', 'Press House', 'Terrace', 'Barrel Room', 'Office', 'Herb Garden', 'Kitchen'],
  station: ['Lab', 'Mess Hall', 'Bunks', 'Comms Room', 'Garage', 'Greenhouse', 'Gym', 'Store'],
};

// Settings added later.
Object.assign(SETTINGS, {
  circus: ['Big Top', 'Ring', 'Menagerie', 'Clown Alley', 'Ticket Booth', 'Trapeze Rig', 'Wagon', 'Costume Tent'],
  casino: ['Card Room', 'Roulette Hall', 'Vault', 'Cocktail Bar', 'Cashier', 'VIP Lounge', 'Kitchen', 'Rooftop'],
  airship: ['Bridge', 'Gondola', 'Engine Room', 'Promenade', 'Cabin', 'Galley', 'Map Room', 'Cargo Hold'],
  hotel: ['Lobby', 'Suite', 'Ballroom', 'Laundry', 'Kitchen', 'Bar', 'Roof Garden', 'Concierge Desk'],
  liner: ['Promenade Deck', 'Grand Salon', 'Engine Room', 'Purser\'s Office', 'Stateroom', 'Galley', 'Pool Deck', 'Chart Room'],
  abbey: ['Chapel', 'Cloister', 'Scriptorium', 'Refectory', 'Cellar', 'Herb Garden', 'Bell Tower', 'Dormitory'],
  studio: ['Sound Stage', 'Dressing Room', 'Editing Suite', 'Canteen', 'Props Store', 'Producer\'s Office', 'Backlot', 'Makeup Room'],
  academy: ['Lecture Hall', 'Laboratory', 'Library', 'Dormitory', 'Refectory', 'Chapel', 'Observatory', 'Greenhouse'],
});

export const NAMES = [
  'Ada', 'Basil', 'Celeste', 'Dorian', 'Edith', 'Felix', 'Greta', 'Horace', 'Ines', 'Jasper',
  'Kiri', 'Leopold', 'Mabel', 'Nikolai', 'Odette', 'Percy', 'Quentin', 'Rosalind', 'Silas',
  'Tamsin', 'Ulric', 'Vera', 'Wendell', 'Yusuf', 'Zelda', 'Agnes', 'Bruno', 'Cora', 'Dmitri',
  'Elsa', 'Fenwick', 'Gus', 'Hazel', 'Ivo', 'Juno', 'Lionel', 'Margo', 'Nell', 'Otis',
  'Priya', 'Rufus', 'Sol', 'Tobias', 'Wren',
];

Object.assign(SETTINGS, {
  beach: ['Boardwalk', 'Beach Bar', 'Lifeguard Tower', 'Changing Huts', 'Dunes', 'Pier', 'Rock Pools', 'Ice Cream Stand'],
  zoo: ['Reptile House', 'Aviary', 'Penguin Pool', 'Monkey Island', 'Keeper’s Hut', 'Elephant Yard', 'Café', 'Gift Shop'],
  desert: ['Dig Site', 'Main Tent', 'Oasis', 'Camel Pen', 'Mess Tent', 'Supply Tent', 'Dune Ridge', 'Old Well'],
  yacht: ['Sun Deck', 'Bridge', 'Galley', 'Master Cabin', 'Saloon', 'Engine Room', 'Swim Platform', 'Crew Quarters'],
  jungle: ['Base Camp', 'Temple Steps', 'River Bank', 'Supply Tent', 'Rope Bridge', 'Clearing', 'Waterfall', 'Ruins'],
});

// Themed versions of the furniture. `base` is the rules object it stands in
// for (blocking or not); label/on/near are what the statements say.
export const SKINS = {
  palm: { base: 'plant', label: 'Palm tree', near: 'a palm tree' },
  cactus: { base: 'plant', label: 'Cactus', near: 'a cactus' },
  bush: { base: 'plant', label: 'Bush', near: 'a bush' },
  rock: { base: 'shelf', label: 'Rock', near: 'a rock' },
  crates: { base: 'shelf', label: 'Crates', near: 'a stack of crates' },
  barrels: { base: 'shelf', label: 'Barrels', near: 'the barrels' },
  towel: { base: 'rug', label: 'Beach towel', on: 'lying on a beach towel' },
  hammock: { base: 'bed', label: 'Hammock', on: 'lying in a hammock' },
  hay: { base: 'bed', label: 'Hay bale', on: 'sitting on a hay bale' },
  deckchair: { base: 'chair', label: 'Deck chair', on: 'sitting in a deck chair' },
};

// floor: texture of the rooms. around: what surrounds the floor plan.
// hues: room colours (HSL hue); sat: their saturation. skins: object -> skin.
export const THEMES = {
  manor: { floor: 'wood', hues: [28, 95, 205, 330, 48, 255, 165, 12], sat: 45 },
  train: { floor: 'carpet', hues: [350, 30, 210, 140, 45, 270, 190, 15], sat: 42, skins: { shelf: 'crates' } },
  museum: { floor: 'tiles', hues: [40, 210, 0, 170, 55, 260, 190, 20], sat: 28 },
  lighthouse: { floor: 'stone', around: 'water', hues: [200, 30, 180, 350, 50, 220, 160, 25], sat: 35, skins: { shelf: 'crates' } },
  lodge: { floor: 'wood', around: 'snow', hues: [25, 10, 200, 140, 40, 0, 170, 30], sat: 40 },
  theatre: { floor: 'carpet', hues: [350, 280, 30, 200, 45, 320, 10, 260], sat: 48 },
  vineyard: { floor: 'stone', around: 'grass', hues: [20, 90, 280, 45, 350, 120, 30, 60], sat: 42, skins: { shelf: 'barrels' } },
  station: { floor: 'metal', around: 'snow', hues: [200, 180, 220, 160, 190, 210, 170, 230], sat: 30, skins: { shelf: 'crates' } },
  circus: { floor: 'sand', around: 'grass', hues: [0, 45, 200, 120, 280, 30, 180, 330], sat: 55, skins: { shelf: 'crates', bed: 'hay' } },
  casino: { floor: 'carpet', hues: [140, 350, 45, 270, 160, 0, 30, 200], sat: 45 },
  airship: { floor: 'metal', around: 'sky', hues: [30, 200, 45, 180, 15, 220, 60, 190], sat: 40, skins: { shelf: 'crates', chair: 'deckchair' } },
  academy: { floor: 'wood', hues: [210, 25, 120, 0, 45, 260, 170, 30], sat: 40 },
  hotel: { floor: 'carpet', hues: [35, 0, 210, 160, 50, 280, 190, 20], sat: 42 },
  liner: { floor: 'deck', around: 'water', hues: [200, 30, 190, 45, 210, 15, 180, 60], sat: 40, skins: { chair: 'deckchair', shelf: 'crates' } },
  abbey: { floor: 'stone', around: 'grass', hues: [40, 30, 200, 90, 25, 60, 180, 0], sat: 24 },
  studio: { floor: 'tiles', hues: [270, 0, 200, 45, 320, 180, 30, 220], sat: 40, skins: { shelf: 'crates' } },
  beach: { floor: 'sand', around: 'water', hues: [44, 36, 190, 50, 28, 200, 40, 18], sat: 52, skins: { plant: 'palm', shelf: 'rock', rug: 'towel', chair: 'deckchair', bed: 'hammock' } },
  zoo: { floor: 'grass', around: 'grass', hues: [95, 40, 130, 30, 70, 170, 20, 110], sat: 42, skins: { plant: 'bush', shelf: 'rock', bed: 'hay' } },
  desert: { floor: 'sand', around: 'dunes', hues: [38, 25, 15, 45, 30, 20, 50, 10], sat: 50, skins: { plant: 'cactus', shelf: 'rock', chair: 'deckchair' } },
  yacht: { floor: 'deck', around: 'water', hues: [200, 30, 190, 0, 210, 45, 180, 350], sat: 42, skins: { chair: 'deckchair', shelf: 'barrels' } },
  jungle: { floor: 'grass', around: 'jungle', hues: [110, 90, 140, 40, 160, 70, 30, 120], sat: 40, skins: { plant: 'bush', shelf: 'rock', bed: 'hammock' } },
};

export const SETTING_ICON = {
  manor: '🏰', train: '🚂', museum: '🏛️', lighthouse: '🌊', lodge: '🏔️', theatre: '🎭',
  vineyard: '🍷', station: '🧊', circus: '🎪', casino: '🎰', airship: '🎈', academy: '🎓',
  hotel: '🛎️', liner: '🚢', abbey: '⛪', studio: '🎬',
  beach: '🏖️', zoo: '🦒', desert: '🏜️', yacht: '⛵', jungle: '🌴',
};

export const hashStr = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

// Room colour for a case. The title turns the palette and nudges the hues, so
// two cases in the same setting don't look identical.
export function roomColor(puz, room) {
  const t = THEMES[puz.setting] || THEMES.manor;
  const h = hashStr(puz.title);
  const hue = t.hues[(room + h) % t.hues.length] + ((h >>> 8) % 21) - 10;
  return `hsl(${hue} ${t.sat}% var(--room-l))`;
}
