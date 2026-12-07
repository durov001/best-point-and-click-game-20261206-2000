// CLEAVE — config.js
// A word game of moving spaces. Bright white paper theme (cream paper,
// black letter tiles, one red accent). Nine lines in three acts; every
// line hides 2-3 real readings. The type is set and never moves — only the spaces do.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const SEED_DEFAULT = 1740;

export const POWER_MAX = 5;          // ink per line, refilled each line
export const POINTS_BY_ACT = [100, 150, 200];
export const STRAY_POINTS = 25;      // real reading nobody asked for
export const POWER_POINTS = 40;      // per drop of ink left at line clear
export const CLEAN_POINTS = 50;      // line cleared with no short

export const ACT_NAMES = ['FIRST LINES', 'LONG LINES', 'LAST LINES'];
export const TWIST = 'THE TYPE IS SET — ONLY THE SPACES MOVE.';

// One line per entry. readings[0] is always the whole string with no
// spaces; every other reading is a split whose chunks are all real words.
// Clues are the card's wording for that reading.
export const LINES = [
  { str: 'NOWHERE', readings: [
    { chunks: ['NOWHERE'], clue: 'No place at all' },
    { chunks: ['NOW', 'HERE'], clue: 'Right here, right now' },
    { chunks: ['NO', 'WHERE'], clue: 'Not in any place' },
  ] },
  { str: 'SOMEDAY', readings: [
    { chunks: ['SOMEDAY'], clue: 'One day, maybe' },
    { chunks: ['SOME', 'DAY'], clue: 'A certain day' },
  ] },
  { str: 'TOGETHER', readings: [
    { chunks: ['TOGETHER'], clue: 'All as one' },
    { chunks: ['TO', 'GET', 'HER'], clue: 'To go and fetch her' },
  ] },
  { str: 'ALONGSIDE', readings: [
    { chunks: ['ALONGSIDE'], clue: 'Right beside' },
    { chunks: ['ALONG', 'SIDE'], clue: 'Down the side' },
    { chunks: ['A', 'LONG', 'SIDE'], clue: 'One lengthy edge' },
  ] },
  { str: 'SOMEWHERE', readings: [
    { chunks: ['SOMEWHERE'], clue: 'In some place' },
    { chunks: ['SOME', 'WHERE'], clue: 'In a certain place' },
  ] },
  { str: 'UNDERSTAND', readings: [
    { chunks: ['UNDERSTAND'], clue: 'To get it' },
    { chunks: ['UNDER', 'STAND'], clue: 'Stand below' },
  ] },
  { str: 'MOONLIGHT', readings: [
    { chunks: ['MOONLIGHT'], clue: 'Night glow' },
    { chunks: ['MOON', 'LIGHT'], clue: "The moon's light" },
  ] },
  { str: 'WATERMELON', readings: [
    { chunks: ['WATERMELON'], clue: 'Summer fruit' },
    { chunks: ['WATER', 'MELON'], clue: 'A melon full of water' },
  ] },
  { str: 'EVERYTHING', readings: [
    { chunks: ['EVERYTHING'], clue: 'The whole lot' },
    { chunks: ['EVERY', 'THING'], clue: 'Each single thing' },
  ] },
];

export const READINGS_TOTAL = LINES.reduce((s, l) => s + l.readings.length, 0);

// Best possible night: every reading set, no shorts, no peeks.
export const MAX_SCORE = LINES.reduce((sum, l, i) => {
  const v = POINTS_BY_ACT[Math.floor(i / 3)];
  const n = l.readings.length;
  return sum + n * v + (POWER_MAX - n) * POWER_POINTS + CLEAN_POINTS;
}, 0); // 4,400

// Every chunk that may ever appear, plus the common words that make a
// split a real (if unasked-for) reading. Deliberately NOT a full
// dictionary: only these words count as words in the game, so a split
// like N OWHERE or TO GETHER is a short, not a stray.
export const WORDS = new Set((
  'NOWHERE NOW HERE NO WHERE SOMEDAY SOME DAY SO ME TOGETHER TO GET HER ' +
  'ALONGSIDE ALONG SIDE A LONG SOMEWHERE UNDERSTAND UNDER STAND MOONLIGHT MOON LIGHT ' +
  'WATERMELON WATER MELON EVERYTHING EVERY THING CLEAVE C LEAVE ' +
  'THE OF AND IN ON AT AN AS BE BY DO GO HE IF IS IT MY OR UP US WE I ' +
  'ALL ANY ARE BUT CAN DID FOR HAD HAS HIM HIS HOW MAN MAY NEW OLD ONE OUR OUT OWN ' +
  'SAY SEE SHE TOO TRY TWO USE WAY WHO WHY YET YOU ITS THEY THEM THEN THAN THIS THAT ' +
  'WITH FROM INTO OVER AFTER BEFORE BACK DOWN OFF JUST NOT NOW WELL ' +
  'DAY NIGHT TIME YEAR WORK PLAY HOME TOWN MADE LESS SICK WARD SHOP PLACE ' +
  'WATER FIRE EARTH WIND RAIN SNOW SUN STAR KING QUEEN MAN WOMAN CHILD ' +
  'BOOK CASE BOARD KEY BLACK BLUE LADY BUG BOW FLOWER HAND SHAKE WRITING ' +
  'FALL FRONT PROOF WORKS LINE COLOR LOAD HORSE WEEK FORCE ROOM MATE THING ' +
  'AFTERNOON MIDNIGHT SUNLIGHT DAYLIGHT STARLIGHT HIGHWAY SIDEWALK ' +
  'CROSSWALK BOOKCASE KEYBOARD BLACKBIRD BLUEBIRD SUNFLOWER LADYBUG RAINBOW ' +
  'SNOWMAN FIREWORK FIREFLY WATERFALL WATERFRONT WATERPROOF ' +
  'WATERWORKS WATERLINE WATERCOLOR WORKPLACE WORKSHOP WORKMAN WORKHORSE ' +
  'HOMEWORK HOMETOWN HOMEMADE HOMELESS HOMESICK HOMEWARD BACKYARD COURTYARD ' +
  'BACKROAD RAILROAD CROSSROAD BACKPACK BACKFIRE BACKSEAT BACKTRACK BACKUP ' +
  'BACKWARD BACKWOODS BACKBONE BACKDROP BACKFIELD BACKHAND BACKLIT BACKSTAGE ' +
  'PLAYGROUND PLAYHOUSE PLAYMATE PLAYTHING PLAYTIME PLAYBOOK PLAYROOM ' +
  'OVERCOAT OVERCOME OVERLOOK OVERFLOW OVERHEAD OVERNIGHT OVERPASS OVERSEAS ' +
  'OVERSEER OVERTIME OVERTURN OVERWORK UNDERCOVER UNDERGROUND UNDERWORLD ' +
  'UNDERWEAR UNDERTAKE UNDERGO UNDERLINE UNDERDOG UNDERFOOT UNDERTOW UNDERWAY ' +
  'UNDERWATER UNDERPAID AFTERMATH AFTERGLOW AFTERLIFE AFTERSHOCK ' +
  'AFTERWARD AFTERTHOUGHT AFTERCARE BEFOREHAND OUTSIDE INSIDE OUTCOME OUTLINE ' +
  'OUTFIELD OUTHOUSE OUTPOST OUTCAST OUTBACK OUTBREAK OUTBURST OUTCRY OUTDOOR ' +
  'OUTFIT OUTGOING OUTLAST OUTLAW OUTLET OUTLOOK OUTRANK OUTREACH OUTRUN OUTSET ' +
  'UPSTAIRS DOWNSTAIRS WITHSTAND OUTSTANDING HANDSOME ' +
  'HANDOUT HANDOVER HANDRAIL HANDCUFF HANDBAG ' +
  'HANDBALL HANDBOOK HANDCAR HANDCART HANDCLAP HANDCRAFT HANDGUN HANDHELD ' +
  'HANDIWORK HANDLEBAR HANDPICKED HANDPRINT HANDSET HANDWORK HANDWRITTEN ' +
  'SUNRISE SUNSET SUNSHINE SUNBEAM SUNBURN SUNDAY SUNDOWN SUNSPOT SUNSTROKE ' +
  'SUNROOF MOONRISE MOONBEAM MOONWALK MOONSHINE MOONSTONE MOONSTRUCK MOONSCAPE ' +
  'STARSHIP STARFISH STARBOARD STARGAZER STARBURST STARDUST STARSTRUCK ' +
  'MIDDAY MIDWEEK MIDWAY MIDTOWN MIDFIELD MIDLAND MIDSUMMER MIDWINTER ' +
  'MIDTERM MIDPOINT MIDLINE MIDLIFE MIDAIR MIDSTREAM MIDSHIP MIDBRAIN MIDCOURSE ' +
  'MIDMONTH MIDYEAR MIDWIFE SOMETIME SOMETIMES SOMEWAY SOMEHOW SOMEWHAT ' +
  'SOMEBODY SOMEONE SOMETHING ANYONE ANYTHING ANYTIME ANYWAY ANYHOW ANYWHERE ' +
  'ANYPLACE EVERYONE EVERYDAY EVERYWHERE EVERYBODY NOTHING ' +
  'FOREVER WHATEVER WHENEVER HOWEVER WHEREVER MOREOVER ELSEWHERE ' +
  'TODAY TONIGHT TOMORROW YESTERDAY OVERALL OVERLAP OVERLAY OVERSEE OVERDUE ' +
  'OVERDO OVERJOY OVERKILL OVERLOAD OVERRUN OVERSTEP OVERTAKE OVERTHROW ' +
  'OVERTONE OVERCAST OVERHEAR OVERHEARD OVERHANG OVERHAUL OVERJOYED OVERLORD ' +
  'OVERPAY OVERPLAY OVERPOWER OVERPRICED OVERRATE OVERRULE OVERSHADOW OVERSHARE ' +
  'OVERSHOOT OVERSIGHT OVERSIZED OVERSLEEP OVERSPEND OVERSPILL OVERSPREAD ' +
  'OVERSTATE OVERSTAY OVERSTOCK OVERSTUFFED OVERSUPPLY OVERTAX OVERUSE ' +
  'OVERVALUE OVERVIEW OVERWATCH OVERWATER OVERWEIGHT OVERWHELM OVERWINTER ' +
  'OVERWRITE OVERWROUGHT OVERZEALOUS OVERCONFIDENT OVERCOOKED OVERDONE ' +
  'OVERDRAWN OVERDRESSED OVERDRIVE OVEREAGER OVEREAT OVEREXPOSED OVERFLOWN ' +
  'OVERFULL OVERGROWN OVERHEAT OVERLADEN OVERMIND'
).split(/\s+/).filter(Boolean));

export function rankFor(score) {
  if (score >= 3800) return 'Master Printer';
  if (score >= 3000) return 'Senior Printer';
  if (score >= 2200) return 'Journeyman Printer';
  if (score >= 1400) return 'Apprentice Printer';
  return 'Novice Printer';
}

// Type-case defaults for a fresh profile (deterministic; real play
// persists to localStorage and overwrites these).
export const CASE_DEFAULT = {
  nights: 2,
  best: 4310,
  filed: ['NOWHERE', 'NOW HERE', 'SOME DAY', 'TO GET HER', 'ALONG SIDE',
    'MOON LIGHT', 'EVERY THING', 'WATER MELON', 'UNDER STAND',
    'SOME WHERE', 'A LONG SIDE', 'TOGETHER'],
};
