// ROLLING BOIL — config.js
// One job: every tunable number and every content table in the game.
// Nothing here reads input or draws; state.js consumes these tables and
// render.js paints them. All counts below are the real content counts the
// HUD, the cover and the dossier quote: 7 legs, 16 dishes, 20 ingredients,
// 8 stations, 5 rushes, 11 passengers, 18 refits, 20 feats.

export const SEED_DEFAULT = 1740;
export const VIEW_W = 1280;
export const VIEW_H = 800;
export const CREAM = '#f7efdb';
export const INK = '#1d2a4a';
export const NAVY = '#22355e';
export const RED = '#d8402b';
export const GOLD = '#f2a81d';
export const TEAL = '#14586a';
export const ORANGE = '#f2762e';

// The Sunset Line, Hanoi to Saigon. Seven legs; leg 7 is the Golden Hour.
export const LEGS = [
  { n: 1, from: 'HÀ NỘI', to: 'NINH BÌNH', name: 'Departure', minutes: 95, orders: 6, pace: 'WARMING UP' },
  { n: 2, from: 'NINH BÌNH', to: 'HUẾ', name: 'School Trip', minutes: 110, orders: 8, pace: 'BUSY' },
  { n: 3, from: 'HUẾ', to: 'ĐÀ NẴNG', name: 'Tour Group', minutes: 105, orders: 9, pace: 'PACKED' },
  { n: 4, from: 'ĐÀ NẴNG', to: 'QUY NHƠN', name: 'The Tunnel', minutes: 100, orders: 9, pace: 'DARK + BUSY' },
  { n: 5, from: 'QUY NHƠN', to: 'NHA TRANG', name: 'Coast Run', minutes: 115, orders: 10, pace: 'PACKED' },
  { n: 6, from: 'NHA TRANG', to: 'PHAN THIẾT', name: 'The Critic', minutes: 105, orders: 10, pace: 'ON EDGE' },
  { n: 7, from: 'PHAN THIẾT', to: 'SÀI GÒN', name: 'Golden Hour', minutes: 120, orders: 12, pace: 'PACKED' },
];

// 20 ingredients, each with a short code for the bowls row.
export const INGREDIENTS = [
  { id: 'pho', name: 'PHỞ NOODLE', code: '1' }, { id: 'bun', name: 'BÚN', code: '2' },
  { id: 'bread', name: 'BREAD', code: '3' }, { id: 'paper', name: 'RICE PAPER', code: '4' },
  { id: 'beef', name: 'BEEF', code: '5' }, { id: 'pork', name: 'PORK', code: '6' },
  { id: 'shrimp', name: 'SHRIMP', code: '7' }, { id: 'herbs', name: 'HERBS', code: '8' },
  { id: 'pickle', name: 'PICKLE', code: '9' }, { id: 'sprout', name: 'SPROUT', code: '0' },
  { id: 'noodle', name: 'EGG NOODLE', code: 'A' }, { id: 'egg', name: 'EGG', code: 'B' },
  { id: 'chicken', name: 'CHICKEN', code: 'C' }, { id: 'fish', name: 'FISH', code: 'D' },
  { id: 'lime', name: 'LIME', code: 'E' }, { id: 'chilli', name: 'CHILLI', code: 'F' },
  { id: 'peanut', name: 'PEANUT', code: 'G' }, { id: 'coffee', name: 'COFFEE', code: 'H' },
  { id: 'milk', name: 'MILK', code: 'I' }, { id: 'sugar', name: 'SUGAR', code: 'J' },
];

// 16 dishes. station: POT | GRILL | WOK | DRIP. chops: clicks on the board.
// plate: the ingredients, in the exact order the pass expects them.
// cook: seconds on the station. points: base plate value.
export const DISHES = [
  { id: 'pho-bo', name: 'PHỞ BÒ', station: 'POT', chops: 3, cook: 6, points: 320, plate: ['pho', 'beef', 'herbs', 'sprout', 'lime'], spicy: false },
  { id: 'banh-mi', name: 'BÁNH MÌ', station: 'GRILL', chops: 2, cook: 5, points: 260, plate: ['bread', 'pork', 'pickle', 'herbs'], spicy: false },
  { id: 'bun-bo-hue', name: 'BÚN BÒ HUẾ', station: 'POT', chops: 3, cook: 7, points: 340, plate: ['bun', 'beef', 'chilli', 'herbs', 'lime'], spicy: true },
  { id: 'bun-cha', name: 'BÚN CHẢ', station: 'GRILL', chops: 2, cook: 6, points: 300, plate: ['bun', 'pork', 'herbs', 'peanut'], spicy: false },
  { id: 'bun-thit', name: 'BÚN THỊT', station: 'WOK', chops: 2, cook: 5, points: 280, plate: ['bun', 'pork', 'peanut', 'sprout'], spicy: false },
  { id: 'com-tam', name: 'CƠM TẤM', station: 'GRILL', chops: 3, cook: 6, points: 310, plate: ['pork', 'egg', 'pickle', 'herbs'], spicy: false },
  { id: 'goi-cuon', name: 'GỎI CUỐN', station: 'WOK', chops: 2, cook: 4, points: 240, plate: ['paper', 'shrimp', 'herbs', 'sprout'], spicy: false },
  { id: 'cha-gio', name: 'CHẢ GIÒ', station: 'WOK', chops: 3, cook: 6, points: 270, plate: ['paper', 'pork', 'shrimp', 'herbs'], spicy: false },
  { id: 'banh-xeo', name: 'BÁNH XÈO', station: 'WOK', chops: 3, cook: 7, points: 330, plate: ['egg', 'shrimp', 'sprout', 'herbs', 'lime'], spicy: false },
  { id: 'mi-quang', name: 'MÌ QUẢNG', station: 'POT', chops: 2, cook: 5, points: 290, plate: ['noodle', 'chicken', 'peanut', 'herbs'], spicy: false },
  { id: 'ca-phe', name: 'CÀ PHÊ SỮA', station: 'DRIP', chops: 0, cook: 8, points: 200, plate: ['coffee', 'milk', 'sugar'], spicy: false },
  { id: 'tra-da', name: 'TRÀ ĐÁ', station: 'DRIP', chops: 0, cook: 4, points: 140, plate: ['sugar', 'lime', 'herbs'], spicy: false },
  { id: 'che', name: 'CHÈ BA MÀU', station: 'POT', chops: 1, cook: 5, points: 230, plate: ['sugar', 'milk', 'peanut', 'lime'], spicy: false },
  { id: 'banh-flan', name: 'BÁNH FLAN', station: 'DRIP', chops: 1, cook: 6, points: 220, plate: ['egg', 'milk', 'sugar'], spicy: false },
  { id: 'xoi-ga', name: 'XÔI GÀ', station: 'POT', chops: 2, cook: 6, points: 280, plate: ['chicken', 'peanut', 'herbs', 'chilli'], spicy: true },
  { id: 'canh-chua', name: 'CANH CHUA', station: 'POT', chops: 3, cook: 7, points: 310, plate: ['fish', 'sprout', 'herbs', 'lime', 'chilli'], spicy: true },
];

// 8 stations. The first five are the cooking hotspots; the last three are
// the pass, the pantry and the spice rack the chef walks between.
export const STATIONS = [
  { id: 'POT', name: 'STOCK POT', hint: 'LADLE THE BROTH' },
  { id: 'BOARD', name: 'CHOPPING BOARD', hint: 'CLICK TO CHOP' },
  { id: 'GRILL', name: 'GRILL', hint: 'SEAR IT HOT' },
  { id: 'WOK', name: 'WOK', hint: 'TOSS IT FAST' },
  { id: 'DRIP', name: 'COFFEE DRIP', hint: 'SLOW DRIP' },
  { id: 'PASS', name: 'THE PASS', hint: 'SERVE HERE' },
  { id: 'PANTRY', name: 'PANTRY', hint: '20 INGREDIENTS' },
  { id: 'SPICE', name: 'SPICE RACK', hint: 'CHILLI + LIME' },
];

// 5 rushes. Each fires once, on its leg, with a special order burst and a
// conductor line. The critic rush is the one the Golden Ticket answers.
export const RUSHES = [
  { id: 'school', name: 'SCHOOL TRIP', leg: 2, guests: 8, dish: 'banh-mi', line: 'Eight schoolkids, one lunch bell. No pressure, chef!' },
  { id: 'tour', name: 'TOUR GROUP', leg: 3, guests: 12, dish: 'bun-cha', line: 'Twelve tourists, twelve cameras, twelve empty stomachs.' },
  { id: 'tunnel', name: 'TUNNEL', leg: 4, guests: 6, dish: 'pho-bo', line: 'Lights out in the tunnel — cook by the glow of the pot!' },
  { id: 'critic', name: 'CRITIC', leg: 6, guests: 1, dish: 'bun-bo-hue', line: 'The critic is at the VIP table. Use the Golden Ticket. Do not rush this plate.' },
  { id: 'wedding', name: 'WEDDING PARTY', leg: 7, guests: 24, dish: 'pho-bo', line: 'The Main Table, last course: 3 plates of phở bò to go before Sài Gòn!' },
];

// 11 passengers who ride the line and remember what you served them.
export const PASSENGERS = [
  { id: 'commuter', name: 'COMMUTER', likes: 'pho-bo', note: 'Same seat, same phở, every morning.' },
  { id: 'backpacker', name: 'BACKPACKER', likes: 'banh-mi', note: 'Writes the guidebook. Remembers every crumb.' },
  { id: 'official', name: 'OFFICIAL', likes: 'bun-cha', note: 'Signs the railway budget. Tips in exact change.' },
  { id: 'critic', name: 'CRITIC', likes: 'bun-bo-hue', note: 'One star can end a dining car. One perfect plate can save it.' },
  { id: 'bride', name: 'BRIDE', likes: 'che', note: 'Married on the Sunset Line. The sweet course is hers.' },
  { id: 'groom', name: 'GROOM', likes: 'com-tam', note: 'Nervous. Eats twice as fast when the train sways.' },
  { id: 'schoolkid', name: 'SCHOOLKID', likes: 'banh-mi', note: 'Trades stickers for extra pickle.' },
  { id: 'tourist', name: 'TOURIST', likes: 'goi-cuon', note: 'Photographs the food, then forgets to eat it.' },
  { id: 'monk', name: 'MONK', likes: 'tra-da', note: 'Orders tea. Waits patiently. Always on time.' },
  { id: 'chef', name: 'OLD CHEF', likes: 'canh-chua', note: 'Retired from car No. 3. Judges your sour soup silently.' },
  { id: 'conductor', name: 'TRẦN THỊ MAI', likes: 'ca-phe', note: 'Conductor of car No. 7. Knows every passenger by name.' },
];

// 18 refits in 3 sets of 6. effect keys are read by state.js applyRefit.
export const REFITS = [
  { id: 'thermal-pot', name: 'THERMAL POT', set: 'COPPER KITCHEN', rarity: 'COMMON', text: 'Stock pot refills 40% faster.', effect: { potSpeed: 1.4 } },
  { id: 'sharper-knife', name: 'SHARPER KNIFE', set: 'COPPER KITCHEN', rarity: 'COMMON', text: 'Every chop needs one cut fewer.', effect: { chopLess: 1 } },
  { id: 'copper-ladle', name: 'COPPER LADLE', set: 'COPPER KITCHEN', rarity: 'COMMON', text: 'Ladle serves +40 points a plate.', effect: { ladleBonus: 40 } },
  { id: 'brass-bell', name: 'BRASS BELL', set: 'COPPER KITCHEN', rarity: 'RARE', text: 'The pass rings louder: +10% tips.', effect: { tipBonus: 0.10 } },
  { id: 'pot-lid', name: 'HEAVY POT LID', set: 'COPPER KITCHEN', rarity: 'RARE', text: 'Broth stays hot: POT dishes pay +30 points.', effect: { potBonus: 30 } },
  { id: 'copper-kettle', name: 'COPPER KETTLE', set: 'COPPER KITCHEN', rarity: 'RARE', text: 'Coffee drip runs 30% faster.', effect: { dripSpeed: 1.3 } },
  { id: 'enamel-plates', name: 'ENAMEL PLATES', set: 'BLUE ENAMEL SERVICE', rarity: 'COMMON', text: 'Plating is one step shorter on 4-step dishes.', effect: { plateLess: 1 } },
  { id: 'blue-apron', name: 'BLUE APRON', set: 'BLUE ENAMEL SERVICE', rarity: 'COMMON', text: 'Guests wait 10% longer. You look the part.', effect: { waitBonus: 0.10 } },
  { id: 'enamel-mugs', name: 'ENAMEL MUGS', set: 'BLUE ENAMEL SERVICE', rarity: 'COMMON', text: 'Coffee orders pay +25 points.', effect: { dripBonus: 25 } },
  { id: 'serving-tray', name: 'SERVING TRAY', set: 'BLUE ENAMEL SERVICE', rarity: 'RARE', text: 'Serving tray: +50 points on every plate served.', effect: { serveBonus: 50 } },
  { id: 'table-cloth', name: 'TABLE CLOTH', set: 'BLUE ENAMEL SERVICE', rarity: 'RARE', text: 'Mood falls 25% slower.', effect: { moodShield: 0.25 } },
  { id: 'enamel-sign', name: 'ENAMEL SIGN', set: 'BLUE ENAMEL SERVICE', rarity: 'RARE', text: 'Regulars tip +15% on every plate.', effect: { tipBonus: 0.15 } },
  { id: 'map-line', name: 'MAP OF THE LINE', set: 'NIGHT EXPRESS', rarity: 'RARE', text: 'Rush guests wait 15% longer; one free reroll per depot.', effect: { rushWait: 0.15, freeReroll: 1 } },
  { id: 'night-lamp', name: 'NIGHT LAMP', set: 'NIGHT EXPRESS', rarity: 'COMMON', text: 'Tunnel legs: orders wait 20% longer.', effect: { tunnelWait: 0.20 } },
  { id: 'express-whistle', name: 'EXPRESS WHISTLE', set: 'NIGHT EXPRESS', rarity: 'COMMON', text: 'Walking between stations is 10% faster.', effect: { walkSpeed: 1.1 } },
  { id: 'golden-ticket', name: 'GOLDEN TICKET', set: 'NIGHT EXPRESS', rarity: 'RARE', text: 'VIP table: the critic pays x4 with the Golden Ticket.', effect: { vipTriple: true } },
  { id: 'sleeper-berth', name: 'SLEEPER BERTH', set: 'NIGHT EXPRESS', rarity: 'RARE', text: 'Start every leg with mood +15.', effect: { moodStart: 15 } },
  { id: 'moon-timetable', name: 'MOON TIMETABLE', set: 'NIGHT EXPRESS', rarity: 'RARE', text: 'All points +10% after dark legs.', effect: { nightPoints: 0.10 } },
];

export const SET_BONUS = {
  'COPPER KITCHEN': { two: 'GRILL WINDOW +20%', three: 'WOK JOBS 15% FASTER' },
  'BLUE ENAMEL SERVICE': { two: 'TIPS +15%', three: 'EVERYONE WAITS 10% LONGER' },
  'NIGHT EXPRESS': { two: 'WALK 10% FASTER', three: 'ALL POINTS +10%' },
};

// 20 feats. Each is earned by real play and counted on the results screen.
export const FEATS = [
  { id: 'first-plate', name: 'FIRST PLATE', text: 'Serve your first plate.' },
  { id: 'perfect-10', name: 'PERFECT 10', text: 'Serve 10 perfect plates.' },
  { id: 'boil-4', name: 'SIMMER ×4', text: 'Reach a ×4 combo.' },
  { id: 'boil-8', name: 'ROLLING BOIL ×8', text: 'Reach the full ×8 combo.' },
  { id: 'no-walkout-leg', name: 'FULL CAR', text: 'Finish a leg with no walkouts.' },
  { id: 'rush-school', name: 'SCHOOL\'S OUT', text: 'Clear the School Trip rush.' },
  { id: 'rush-tour', name: 'GUIDED', text: 'Clear the Tour Group rush.' },
  { id: 'rush-tunnel', name: 'DARK KITCHEN', text: 'Clear the Tunnel rush.' },
  { id: 'rush-critic', name: 'FIVE STARS', text: 'Serve the critic a perfect plate.' },
  { id: 'rush-wedding', name: 'WEDDING FEAST', text: 'Clear the Wedding Party rush.' },
  { id: 'all-dishes', name: 'FULL MENU', text: 'Serve all 16 dishes.' },
  { id: 'all-stations', name: 'EIGHT STATIONS', text: 'Use all 8 stations.' },
  { id: 'tips-5000', name: 'HEAVY TIN', text: 'Bank 5,000 in tips in one run.' },
  { id: 'streak-50', name: 'FIFTY STREAK', text: 'Reach a 50-plate streak.' },
  { id: 'streak-100', name: 'CENTURY', text: 'Reach a 100-plate streak.' },
  { id: 'golden-hour', name: 'GOLDEN HOUR', text: 'Reach leg 7, the Golden Hour.' },
  { id: 'refit-6', name: 'WELL STOCKED', text: 'Own 6 refits.' },
  { id: 'refit-set', name: 'SET COMPLETE', text: 'Complete any 3-piece set bonus.' },
  { id: 'on-time', name: 'RIGHT ON TIME', text: 'Finish a leg 95% on time.' },
  { id: 'first-class', name: 'FIRST CLASS', text: 'Finish the run with grade S.' },
];

// Conductor dialogue. Mai remembers what happened: lines change after a
// walkout, after a rush, and after the critic is served.
export const DIALOGUE = {
  open: [
    'Welcome aboard car No. 7, chef. Seven legs to Sài Gòn — and a dining car that never stands still.',
    'Tickets on the board, bowls below. Chop, cook, plate, serve. The pass is where the money is.',
  ],
  rush: {
    school: 'Eight schoolkids, one lunch bell. No pressure, chef!',
    tour: 'Twelve tourists, twelve cameras, twelve empty stomachs.',
    tunnel: 'Lights out in the tunnel — cook by the glow of the pot!',
    critic: 'The critic is at the VIP table. Use the Golden Ticket. Do not rush this plate.',
    wedding: 'The Main Table, last course: 3 plates of phở bò to go before Sài Gòn!',
  },
  afterWalkout: 'That guest left hungry, chef. The car felt it. Win them back with a perfect plate.',
  afterPerfect: 'Perfect plate! The whole car is smiling. Keep the pot rolling!',
  criticServed: 'The critic is writing. Slowly. That is a good sign, chef. A very good sign.',
  weddingDone: 'The wedding party is fed, the Main Table is happy — and Sài Gòn is next stop!',
  legEnd: 'Leg done. The depot is ahead — pick a refit, chef, the line only gets busier.',
};

// Tuning: every number the loop uses lives here, with its range.
export const TUNE = {
  legSeconds: { value: 120, min: 60, max: 240, step: 5 },
  orderWaitSeconds: { value: 90, min: 45, max: 150, step: 5 },
  moodStart: { value: 80, min: 50, max: 100, step: 5 },
  moodWalkoutCost: { value: 12, min: 5, max: 25, step: 1 },
  moodPerfectGain: { value: 4, min: 1, max: 10, step: 1 },
  comboMax: { value: 8, min: 4, max: 8, step: 1 },
  perfectWindowSeconds: { value: 20, min: 10, max: 40, step: 1 },
  tipBase: { value: 60, min: 0, max: 200, step: 5 },
  walkoutsToLose: { value: 6, min: 3, max: 10, step: 1 },
  rerollCost: { value: 150, min: 50, max: 500, step: 25 },
};
