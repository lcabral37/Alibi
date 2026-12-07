// Story data for the case files. The generator builds the floor plan, the
// placement and the clues; this file only supplies names and flavour.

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

export const NAMES = [
  'Ada', 'Basil', 'Celeste', 'Dorian', 'Edith', 'Felix', 'Greta', 'Horace', 'Ines', 'Jasper',
  'Kiri', 'Leopold', 'Mabel', 'Nikolai', 'Odette', 'Percy', 'Quentin', 'Rosalind', 'Silas',
  'Tamsin', 'Ulric', 'Vera', 'Wendell', 'Yusuf', 'Zelda', 'Agnes', 'Bruno', 'Cora', 'Dmitri',
  'Elsa', 'Fenwick', 'Gus', 'Hazel', 'Ivo', 'Juno', 'Lionel', 'Margo', 'Nell', 'Otis',
  'Priya', 'Rufus', 'Sol', 'Tobias', 'Wren',
];

// size = board size = number of people; rooms = number of rooms.
export const CASES = [
  // ── 4×4: getting started ────────────────────────────────────────────
  { title: 'The Cold Teacup', setting: 'manor', size: 4, rooms: 3, victim: 'Lady Ashgrove',
    intro: 'Lady Ashgrove never finished her afternoon tea. Three guests were in the house — and only one of them was alone with her.' },
  { title: 'Last Stop Before Dawn', setting: 'train', size: 4, rooms: 3, victim: 'Mr. Pell',
    intro: 'Somewhere between two sleepy towns, the ticket inspector found Mr. Pell slumped over his newspaper.' },
  { title: 'A Missing Brushstroke', setting: 'museum', size: 4, rooms: 3, victim: 'Dr. Okafor',
    intro: 'The museum had just closed when the night guard found Dr. Okafor beside an unfinished restoration.' },
  { title: 'The Unlit Lamp', setting: 'lighthouse', size: 4, rooms: 3, victim: 'Keeper Morrow',
    intro: 'For the first time in forty years, the lighthouse stayed dark. Keeper Morrow was found the next morning.' },

  // ── 5×5 ─────────────────────────────────────────────────────────────
  { title: 'Fondue for Five', setting: 'lodge', size: 5, rooms: 4, victim: 'Coach Brandt',
    intro: 'A blizzard sealed the lodge for the night. By breakfast, Coach Brandt had skied his last run.' },
  { title: 'Opening Night', setting: 'theatre', size: 5, rooms: 4, victim: 'Madame Lysette',
    intro: 'The curtain rose on an empty stage. The leading lady, Madame Lysette, never made her entrance.' },
  { title: 'Corked', setting: 'vineyard', size: 5, rooms: 4, victim: 'Señor Vidal',
    intro: 'The harvest party was in full swing when the winemaker, Señor Vidal, was found among his barrels.' },
  { title: 'Signal Lost', setting: 'station', size: 5, rooms: 4, victim: 'Dr. Halvorsen',
    intro: 'Six weeks from the nearest town, the polar station lost contact with Dr. Halvorsen — who was only two rooms away.' },
  { title: 'The Portrait Watches', setting: 'manor', size: 5, rooms: 4, victim: 'Colonel Fairfax',
    intro: 'The Colonel boasted that his new portrait would outlive them all. He was right.' },

  // ── 6×6 ─────────────────────────────────────────────────────────────
  { title: 'Sleeper Service', setting: 'train', size: 6, rooms: 5, victim: 'Countess Ilyova',
    intro: 'The Countess locked her jewellery box every night. Tonight the box was open — and so were her eyes.' },
  { title: 'Gift Shop Exit', setting: 'museum', size: 6, rooms: 5, victim: 'Mr. Quill',
    intro: 'Mr. Quill, the donor whose name is on the new wing, was found after the gala among the souvenirs.' },
  { title: 'Fog Horn', setting: 'lighthouse', size: 6, rooms: 4, victim: 'Captain Sorensen',
    intro: 'The fog came in thick. When it lifted, Captain Sorensen had not returned from checking the radio.' },
  { title: 'Après-Ski', setting: 'lodge', size: 6, rooms: 5, victim: 'Baroness Holm',
    intro: 'Everyone was warming up after a long day on the slopes. The Baroness was the only one growing colder.' },
  { title: 'Understudy', setting: 'theatre', size: 6, rooms: 5, victim: 'Mr. Garrick',
    intro: 'The understudy had waited years for this chance. Tonight Mr. Garrick, the star, finally stepped aside.' },
  { title: 'A Bad Vintage', setting: 'vineyard', size: 6, rooms: 4, victim: 'Monsieur Delacroix',
    intro: 'The critic Monsieur Delacroix had ruined many reputations. Tonight someone returned the favour.' },

  // ── 7×7 ─────────────────────────────────────────────────────────────
  { title: 'Whiteout', setting: 'station', size: 7, rooms: 5, victim: 'Commander Reyes',
    intro: 'A storm cut the station off from the world. Commander Reyes did not survive the night inside.' },
  { title: 'The Reading of the Will', setting: 'manor', size: 7, rooms: 5, victim: 'Mr. Blackwood',
    intro: 'The family gathered to hear the will. The lawyer, Mr. Blackwood, never got past the first page.' },
  { title: 'Derailed', setting: 'train', size: 7, rooms: 5, victim: 'Professor Lindqvist',
    intro: 'The train stopped on a snowy bridge. The Professor, carrying a briefcase of secrets, stopped too.' },
  { title: 'Forgery', setting: 'museum', size: 7, rooms: 6, victim: 'Ms. Calloway',
    intro: 'The insurance assessor Ms. Calloway had just declared a masterpiece fake. She was found an hour later.' },
  { title: 'Final Bow', setting: 'theatre', size: 7, rooms: 5, victim: 'Director Haas',
    intro: 'Director Haas promised this would be his last production. Somebody made sure of it.' },

  // ── 8×8: master detective ───────────────────────────────────────────
  { title: 'The Keeper\'s Log', setting: 'lighthouse', size: 8, rooms: 6, victim: 'Old Tobin',
    intro: 'The final entry in Old Tobin\'s logbook named a visitor. The page had been torn out.' },
  { title: 'Black Run', setting: 'lodge', size: 8, rooms: 6, victim: 'Mr. Svensson',
    intro: 'The lodge owner, Mr. Svensson, was selling up. Seven guests had reasons to stop him.' },
  { title: 'The Grand Cru', setting: 'vineyard', size: 8, rooms: 6, victim: 'Madame Rousseau',
    intro: 'A single bottle worth a fortune went missing at the auction — and so did Madame Rousseau.' },
  { title: 'The Long Night', setting: 'station', size: 8, rooms: 7, victim: 'Dr. Nakamura',
    intro: 'The sun would not rise for three months. Dr. Nakamura would not see it at all.' },
];

// More settings for the extra cases.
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

// Extra cases. The generator sorts all cases by board size (stable), so
// these slot in after the original cases of the same size.
export const MORE_CASES = [
  { title: 'Sawdust and Sequins', setting: 'circus', size: 4, rooms: 3, victim: 'The Great Zambini',
    intro: 'The Great Zambini’s final trick was disappearing for good — right after the matinee.' },
  { title: 'House Always Wins', setting: 'casino', size: 4, rooms: 3, victim: 'Mr. Lucky',
    intro: 'Mr. Lucky had won every hand all night. His luck ran out at closing time.' },

  { title: 'Above the Clouds', setting: 'airship', size: 5, rooms: 4, victim: 'Captain Ainsley',
    intro: 'The airship drifted on autopilot over the mountains. Its captain was no longer at the wheel.' },
  { title: 'Exam Season', setting: 'academy', size: 5, rooms: 4, victim: 'Professor Wexley',
    intro: 'Professor Wexley had the only copy of the final exam. Both the professor and the exam are gone.' },
  { title: 'Lion’s Share', setting: 'circus', size: 5, rooms: 4, victim: 'Ringmaster Bellweather',
    intro: 'The ringmaster announced he was cutting everyone’s wages. The show did not go on.' },

  { title: 'High Roller', setting: 'casino', size: 6, rooms: 5, victim: 'Baron Kesselring',
    intro: 'The Baron bet his entire fortune on red. It came up black — for him, at least.' },
  { title: 'Turbulence', setting: 'airship', size: 6, rooms: 5, victim: 'Lady Featherstone',
    intro: 'A sudden jolt rocked the gondola. When the lights came back, Lady Featherstone did not get up.' },
  { title: 'Midnight in the Library', setting: 'academy', size: 6, rooms: 4, victim: 'Dean Harrowgate',
    intro: 'Students whisper that the library is haunted. Tonight, Dean Harrowgate joined the ghosts.' },

  { title: 'The Vanishing Act', setting: 'circus', size: 7, rooms: 5, victim: 'Madame Esmeralda',
    intro: 'The fortune teller foresaw a death in the circus. She just didn’t predict whose.' },
  { title: 'Snake Eyes', setting: 'casino', size: 7, rooms: 6, victim: 'Mr. Delgado',
    intro: 'The casino owner, Mr. Delgado, was counting the night’s takings. Someone else finished the count.' },
  { title: 'Engine Trouble', setting: 'airship', size: 7, rooms: 5, victim: 'Chief Engineer Brask',
    intro: 'The engines sputtered at midnight. The chief engineer went to check and never came back up.' },
  { title: 'Thesis Defence', setting: 'academy', size: 7, rooms: 5, victim: 'Doctor Pemberton',
    intro: 'Doctor Pemberton was about to fail a dozen theses. The committee meeting was cancelled.' },

  { title: 'Grand Finale', setting: 'circus', size: 8, rooms: 6, victim: 'Mr. Barnaby',
    intro: 'The circus owner, Mr. Barnaby, promised a finale no one would forget. He was right.' },
  { title: 'All In', setting: 'casino', size: 8, rooms: 7, victim: 'Countess Varga',
    intro: 'The tournament’s final table had eight seats. By dawn, only seven were filled.' },
  { title: 'Maiden Voyage', setting: 'airship', size: 8, rooms: 6, victim: 'Sir Rowntree',
    intro: 'Sir Rowntree built the finest airship in the world. He did not survive its first flight.' },
  { title: 'The Founder’s Secret', setting: 'academy', size: 8, rooms: 7, victim: 'Headmistress Oakes',
    intro: 'The headmistress was about to reveal the academy’s oldest secret. Somebody kept it buried.' },
];

// Added later. Progress is keyed by title, so they slot into their size group
// without disturbing anyone's saved cases.
export const EXTRA_CASES = [
  { title: 'Do Not Disturb', setting: 'hotel', size: 4, rooms: 3, victim: 'Mr. Halloran',
    intro: 'The sign on Mr. Halloran’s door said Do Not Disturb. Somebody ignored it.' },
  { title: 'Deck Chairs', setting: 'liner', size: 4, rooms: 3, victim: 'Mrs. Whitcombe',
    intro: 'Mrs. Whitcombe reserved the best deck chair every morning. This morning she never got up from it.' },
  { title: 'Vow of Silence', setting: 'abbey', size: 4, rooms: 3, victim: 'Brother Anselm',
    intro: 'Brother Anselm had taken a vow of silence. Someone made sure he kept it.' },
  { title: 'Take Two', setting: 'studio', size: 4, rooms: 3, victim: 'Miss Lavalle',
    intro: 'The director called “Action!” twice. Miss Lavalle only heard the first one.' },

  { title: 'Room Service', setting: 'hotel', size: 5, rooms: 4, victim: 'Colonel Pratt',
    intro: 'Colonel Pratt ordered breakfast for one at seven. The tray was found untouched at nine.' },
  { title: 'Man Overboard', setting: 'liner', size: 5, rooms: 4, victim: 'Captain Morrow',
    intro: 'The captain was last seen on the bridge. The ship sailed on without him.' },
  { title: 'The Illuminated Page', setting: 'abbey', size: 5, rooms: 4, victim: 'Abbot Cuthbert',
    intro: 'A priceless page was missing from the abbey’s oldest book. So was the abbot’s pulse.' },
  { title: 'Cut to Black', setting: 'studio', size: 5, rooms: 4, victim: 'Mr. Szabo',
    intro: 'The film editor had the only print of the final reel. The reel is gone, and so is he.' },

  { title: 'Checkout Time', setting: 'hotel', size: 6, rooms: 5, victim: 'Madame Roux',
    intro: 'Madame Roux always checked out at noon. Today she checked out early, and permanently.' },
  { title: 'Captain’s Table', setting: 'liner', size: 6, rooms: 4, victim: 'Lord Abernethy',
    intro: 'Six guests were seated at the captain’s table. Lord Abernethy never reached dessert.' },
  { title: 'Matins', setting: 'abbey', size: 6, rooms: 5, victim: 'Sister Hildegard',
    intro: 'The bell for morning prayer rang on time. Sister Hildegard, who always rang it, did not.' },
  { title: 'Stunt Double', setting: 'studio', size: 6, rooms: 5, victim: 'Rex Calloway',
    intro: 'Rex Calloway did all his own stunts. The last one wasn’t in the script.' },

  { title: 'The Penthouse', setting: 'hotel', size: 7, rooms: 5, victim: 'Mr. Vandermeer',
    intro: 'The penthouse had one lift and one key. Mr. Vandermeer had the key.' },
  { title: 'Fog Horn', setting: 'liner', size: 7, rooms: 6, victim: 'Dr. Lindqvist',
    intro: 'The fog horn sounded every minute through the night. It drowned out everything else.' },
  { title: 'The Relic', setting: 'abbey', size: 7, rooms: 5, victim: 'Father Dominic',
    intro: 'Pilgrims came from far away to see the relic. Father Dominic was the only one who knew it was fake.' },
  { title: 'Box Office Poison', setting: 'studio', size: 7, rooms: 6, victim: 'Mr. Goldfarb',
    intro: 'The studio boss had just cancelled the picture. Everyone on set had a reason to be angry.' },

  { title: 'Grand Reopening', setting: 'hotel', size: 8, rooms: 6, victim: 'Mrs. Kensington',
    intro: 'The hotel’s owner cut the ribbon at eight. By midnight the party was over for her.' },
  { title: 'Crossing the Line', setting: 'liner', size: 8, rooms: 7, victim: 'Purser Bligh',
    intro: 'The purser kept the ship’s strongbox. On the night of the equator party, he kept it too well.' },
  { title: 'Compline', setting: 'abbey', size: 8, rooms: 6, victim: 'Prior Eustace',
    intro: 'Night prayers ended and the abbey went quiet. In the morning the prior’s cell was empty.' },
  { title: 'That’s a Wrap', setting: 'studio', size: 8, rooms: 7, victim: 'Mr. Delacroix',
    intro: 'The last day of shooting. The director’s chair was still warm when they found it empty.' },
];

// A hand-made 3×3 introduction with coach steps. Cells are row-major:
//   0 1 2
//   3 4 5
//   6 7 8
export const TUTORIAL = {
  title: 'Tutorial: The First Clue',
  intro: 'Uncle Wilbur has been found in his country cottage. Two guests were visiting. Let’s find out who did it.',
  setting: 'manor',
  size: 3,
  rooms: ['Kitchen', 'Hall'],
  grid: [0, 0, 1, 0, 0, 1, 1, 1, 1],
  objects: ['table', null, 'bed', null, 'chair', null, null, null, 'plant'],
  people: [
    { name: 'Uncle Wilbur', initial: 'W', victim: true },
    { name: 'Ada', initial: 'A' },
    { name: 'Basil', initial: 'B' },
  ],
  clues: [
    { t: 'on', p: 1, o: 'chair' },
    { t: 'on', p: 0, o: 'bed' },
  ],
  solution: [2, 4, 6],
  steps: [
    { text: 'Welcome, detective! Everything in the statements is true. Your job is to work out where everyone was standing. When you know that, you know who the murderer is.' },
    { text: 'Statement 1 says Ada was sitting on a chair. There is only one chair. Tap Ada below the board, then tap the chair.', expect: { p: 1, cell: 4 } },
    { text: 'Statement 2 says Uncle Wilbur, the victim, was lying on a bed. Place him on the bed.', expect: { p: 0, cell: 2 } },
    { text: 'Rule: every row and every column holds exactly one person, so the shaded squares are ruled out. Nobody can stand on a table or a plant. Only one square is left for Basil. Place him there.', expect: { p: 2, cell: 6 } },
    { text: 'Everyone is placed. Basil is the only one sharing the Hall with Uncle Wilbur. When you are sure, tap Submit solution to close the case.' },
  ],
};
