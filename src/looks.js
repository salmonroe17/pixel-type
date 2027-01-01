// Recommended looks: ready-made combinations of font, style, colours, motion
// and sometimes an icon. `mixLook` makes endless new ones from the same parts.
import { readability, FONTS, FONT_LIST, PALETTE_LIST, IN_LIST, LOOP_LIST, SKY_LIST, SCENERY_LIST, FX_LIST, ICON_LIST, PICTURE_LIST } from './engine.js';
// The gallery shows them; `node render.js --preset
// "<name>"` renders one. Anything left out takes the default (engine.js).
const L = (name, text, font, treatment, palette, into, loop, more = {}) =>
  ({ name, text, font, treatment, palette, anim: { in: into, loop, out: more.out || into }, ...more, out: undefined });

const S = (sky, scenery, fx, more = {}) => ({ bg: '#1a1433', sky, ...(scenery ? { scenery } : {}), fx: fx || [], ...more });

export const LOOKS = [
  // Scenes: a sky, scenery, moving effects, scattered icons or pictures, and small lines around the title.
  L('Space cadet', 'Space Cadet', 'lores', 'bevel', 'mint', 'build', 'float', S('arcade', 'planets', ['twinkle', 'shooting'], { backdrop: 'grid', kicker: 'now boarding', sub: 'snacks not included', decor: ['pic-rocket', 'sparkle'] })),
  L('Star melody', 'SPACE\nMELODY', 'melody', 'gradient', 'sunset', 'zoom', 'pulse', S('dusk', 'sunset', ['shooting', 'twinkle'], { depth: 3, dir: 'd', kicker: 'INSERT SNACKS' })),
  L('One more level', 'ONE MORE\nLEVEL', 'brick', 'outline', 'grape', 'drop', 'bob', S('sunny', 'meadow', ['sparkle'], { kicker: 'JUST', sub: 'I PROMISE' })),
  L('Game paused', 'GAME\nPAUSED', 'dash', 'arcade', 'gold', 'slide', 'jitter', S('grape', 'mountains', ['speed'], { backdrop: 'rays', depth: 3, sub: 'DINNER IS READY', decor: ['pic-gamepad'] })),
  L('Side quest', 'SIDE\nQUEST', 'saloon', 'gradient', 'lava', 'stamp', 'none', S('day', 'hills', ['sparkle'], { kicker: 'DISTRACTED BY A', sub: 'MAIN STORY CAN WAIT', decor: ['sword', 'pic-potion', 'pic-gem', 'heart', 'pic-chest'] })),
  L('Blow on the cart', 'BLOW ON\nTHE CART', 'bubble', 'gradient', 'lime', 'pop', 'pulse', S('arcade', '', ['shapes', 'twinkle'], { backdrop: 'dots', sub: 'IT ALWAYS WORKS', decor: ['star', 'pic-cassette', 'heart', 'pic-gamepad', 'pic-cherries'] })),
  L('Insert coin', 'INSERT\nCOIN', 'groovy', 'stack', 'lime', 'drop', 'wave', S('grape', 'sunset', ['twinkle'], { kicker: 'OUT OF LIVES', sub: 'AND POCKET MONEY', decor: ['coin', 'coin'] })),
  L('Take me to level 2', 'TAKE ME TO\nLEVEL 2', 'dash', 'arcade', 'arcade', 'scan', 'bob', S('night', 'hills', ['twinkle'], { kicker: 'GREETINGS, HUMAN', decor: ['pic-ufo', 'pic-ufo'] })),
  L('Night drive', 'Night Drive', 'diner', 'gradient', 'sunset', 'wipe', 'shimmer', S('dusk', 'city', ['rain'], { sub: 'no map, no problem' })),
  L('Save point', 'SAVE POINT', 'wire', 'shadow', 'bubblegum', 'typewriter', 'shimmer', S('night', 'forest', ['twinkle', 'shooting'], { sub: 'FINALLY', decor: ['moon'] })),
  L('Power up', 'POWER UP', 'bubble', 'gradient', 'cherry', 'pop', 'bob', S('day', 'hills', ['sparkle'], { sub: 'DO NOT EAT IN REAL LIFE', decor: ['pic-mushroom', 'star', 'pic-mushroom'] })),
  L('Light speed', 'HYPERDRIVE', 'dash', 'split', 'cyber', 'zoom', 'jitter', S('night', '', ['warp'], { sub: 'ARE WE THERE YET?' })),
  L('Bonus fruit', 'Bonus Fruit', 'diner', 'outline', 'cherry', 'pop', 'wave', S('candy', '', ['shapes'], { backdrop: 'stripes', sub: 'eat it for points', decor: ['pic-cherries', 'heart', 'pic-cherries', 'sparkle'] })),
  L('Treasure', 'Treasure', 'gothic', 'gradient', 'mono', 'dissolve', 'shimmer', S('ember', 'desert', ['embers'], { kicker: 'it was not', sub: 'it was a mimic', decor: ['pic-chest', 'coin', 'crown'] })),
  L('Touch grass', 'touch\nsome grass', 'marker', 'outline', 'mono', 'rise', 'float', S('aurora', 'forest', ['snow'], { kicker: 'side quest:', decor: ['moon'] })),
  L('One up', 'ONE UP!', 'dash', 'split', 'gold', 'glitch', 'none', S('bubblegum', '', ['speed', 'sparkle'], { backdrop: 'stripes', kicker: 'EXTRA LIFE', sub: 'TRY NOT TO WASTE IT', decor: ['heart', 'bolt', 'star', 'arrowUp'] })),
  L('Home sweet save point', 'Home Sweet\nSave Point', 'gummy', 'outline', 'peach', 'pop', 'float', S('day', 'hills', [], { decor: ['pic-house', 'sun', 'pic-tree'] })),
  L('Party up', 'PARTY UP', 'bubble', 'stack', 'gold', 'pop', 'bob', S('bubblegum', '', ['confetti'], { kicker: 'healer needed', sub: 'nobody picks healer' })),
  L('Water level', 'WATER LEVEL', 'gummy', 'outline', 'lava', 'rise', 'wave', S('ocean', '', ['bubbles'], { kicker: 'oh no', sub: 'everyone hates it' })),
  L('Inventory full', 'Inventory Full', 'lores', 'bevel', 'arcade', 'build', 'none', S('grape', '', ['sparkle'], { backdrop: 'checker', sub: 'of stuff i never use', decor: ['pic-potion', 'pic-gem', 'pic-chest', 'sword', 'pic-mushroom', 'coin'] })),
  L('Sunrise', 'Sunrise', 'diner', 'shadow', 'mint', 'wipe', 'float', S('coral', 'ocean', ['sparkle'], { sub: 'played all night' })),
  L('Boss fight', 'BOSS FIGHT', 'melody', 'gradient', 'gold', 'zoom', 'pulse', S('grape', 'stage', ['sparkle', 'confetti'], { kicker: 'TONIGHT ONLY', sub: 'DID YOU SAVE?', depth: 2, dir: 'd' })),
  L('Old kingdom', 'Kingdom', 'gothic', 'bevel', 'arcade', 'dissolve', 'shimmer', S('dawn', 'mountains', ['twinkle'], { kicker: 'tales of the', sub: 'fetch quest edition', decor: ['crown', 'sword'] })),
  L('Mixtape', 'Mixtape', 'diner', 'gradient', 'candy', 'wipe', 'wave', S('bubblegum', '', ['shapes'], { sub: 'boss themes only', decor: ['pic-cassette', 'note', 'pic-cassette'] })),
  L('Jungle run', 'JUNGLE\nRUN', 'groovy', 'outline', 'cherry', 'drop', 'bob', S('jungle', 'hills', ['embers'], { sub: 'mind the bananas', decor: ['pic-tree', 'pic-tree'] })),
  L('Liftoff', 'LIFTOFF', 'melody', 'gradient', 'ice', 'rise', 'float', S('night', 'planets', ['twinkle'], { kicker: 'THREE, TWO, ONE', sub: 'I FORGOT MY KEYS', decor: ['pic-rocket', 'pic-saturn'] })),
  L('Snow day', 'Snow Day', 'gummy', 'outline', 'cherry', 'drop', 'float', S('day', 'alps', ['snow'], { sub: 'ice level, sorry' })),
  L('Good shapes', 'Good Shapes', 'lores', 'block', 'grape', 'build', 'none', S('mint', '', ['shapes'], { sub: 'the long one never comes' })),
  // Towers and isometric text over a scene.
  L('Tower defence', 'TOWER\nDEFENCE', 'brick', 'block', 'gold', 'build', 'none', S('vapor', 'towers', ['twinkle'], { view: 'iso-up', depth: 5, dir: 'd', sub: 'I ONLY BUILD ARCHERS' })),
  L('Top floor', 'TOP FLOOR', 'bubble', 'block', 'candy', 'drop', 'bob', S('blueprint', 'towers', ['drift'], { depth: 8, dir: 'd', sub: 'THE LIFT IS BROKEN' })),
  L('Sky castle', 'SKY\nCASTLE', 'brick', 'block', 'cherry', 'rise', 'float', S('lagoon', 'islands', ['drift'], { view: 'iso-up', depth: 4, dir: 'd', kicker: 'WELCOME TO', sub: 'MIND THE GAP' })),
  L('Lava floor', 'THE FLOOR\nIS LAVA', 'brick', 'block', 'arcade', 'drop', 'jitter', S('lava', 'volcano', ['embers'], { view: 'iso-down', depth: 5, dir: 'd', sub: 'IT ALWAYS IS' })),
  L('Final floor', 'FLOOR 100', 'bubble', 'block', 'royal', 'drop', 'none', S('midnight', 'castle', ['lightning'], { depth: 7, dir: 'd', kicker: 'ONLY 99 TO GO' })),
  L('Block party', 'BLOCK\nPARTY', 'gummy', 'block', 'soda', 'pop', 'bob', S('rainbow', 'floor', ['confetti'], { view: 'iso-up', depth: 4, dir: 'd', sub: 'BRING YOUR OWN CUBES' })),
  L('Pyramid scheme', 'PYRAMID\nSCHEME', 'saloon', 'block', 'grape', 'stamp', 'none', S('sand', 'pyramids', [], { depth: 6, dir: 'd', sub: 'RECRUIT TWO FRIENDS' })),
  L('Stacked', 'STACKED', 'brick', 'long', 'cyber', 'build', 'none', S('vapor', 'floor', ['rings'], { view: 'iso-down', depth: 8, sub: 'LIKE MY BACKLOG' })),
  L('Moon base', 'MOON BASE', 'wire', 'block', 'ice', 'scan', 'float', S('midnight', 'moonrise', ['twinkle'], { view: 'iso-up', depth: 3, dir: 'd', sub: 'NO WIFI UP HERE' })),
  L('Ice level', 'ICE LEVEL', 'bubble', 'block', 'cherry', 'slide', 'none', S('ice', 'icebergs', ['snow'], { view: 'iso-down', depth: 5, dir: 'd', sub: 'SLIPPERY WHEN PLAYED' })),
  L('Dungeon', 'DUNGEON\nFLOOR 3', 'brick', 'bevel', 'royal', 'drop', 'none', S('plum', 'castle', ['fireflies'], { view: 'iso-up', depth: 4, dir: 'd', sub: 'THE CHEST IS A TRAP' })),
  L('Surfs up', 'SURFS UP', 'groovy', 'block', 'cherry', 'rise', 'wave', S('lemonade', 'waves', ['sparkle'], { depth: 6, dir: 'd', sub: 'water level, but fun' })),
  L('Canyon run', 'CANYON\nRUN', 'turbo', 'block', 'cyber', 'slide', 'jitter', S('sand', 'mesas', ['speed'], { view: 'iso-up', depth: 4, dir: 'd', sub: 'DO NOT LOOK DOWN' })),
  L('Access granted', 'ACCESS\nGRANTED', 'wire', 'block', 'toxic', 'typewriter', 'none', S('toxic', '', ['matrix'], { view: 'iso-up', depth: 3, dir: 'd', sub: 'PASSWORD WAS PASSWORD' })),
  L('Doodle', 'HOMEWORK?', 'doodle', 'outline', 'candy', 'pop', 'jitter', S('mint', '', ['shapes'], { kicker: 'I DID MY', sub: 'NO, I PLAYED GAMES', decor: ['pic-gamepad', 'star'] })),
  L('Scribble', 'MADE BY HAND', 'doodle', 'shadow', 'mono', 'typewriter', 'wave', S('dusk', 'hills', ['twinkle'], { sub: '100% WOBBLE' })),
  L('Arcade start', 'PRESS START', 'brick', 'arcade', 'mono', 'drop', 'bob', S('grape', '', ['twinkle'], { backdrop: 'grid', sub: 'OR ANY BUTTON' })),
  L('Game over', 'GAME OVER', 'brick', 'bevel', 'ice', 'stamp', 'none', S('ember', '', ['embers'], { depth: 3, sub: 'SKILL ISSUE' })),
  // Space.
  L('Event horizon', 'EVENT\nHORIZON', 'melody', 'gradient', 'mint', 'zoom', 'pulse', S('midnight', 'blackhole', ['twinkle'], { kicker: 'DO NOT LOOK DOWN' })),
  L('Dogfight', 'DOGFIGHT', 'turbo', 'block', 'cyber', 'slide', 'jitter', S('night', 'battle', ['flyby'], { sub: 'PEW PEW, ALLEGEDLY' })),
  L('Galaxy brain', 'Galaxy Brain', 'lores', 'bevel', 'gold', 'build', 'none', S('midnight', 'galaxy', ['twinkle'], { sub: 'used the door' })),
  L('First contact', 'FIRST\nCONTACT', 'wire', 'shadow', 'cream', 'scan', 'none', S('toxic', 'ufos', ['twinkle'], { sub: 'THEY WANT OUR SNACKS' })),
  L('Ring world', 'Ring World', 'vogue', 'shadow', 'ice', 'rise', 'shimmer', S('midnight', 'ringed', ['twinkle'], { sub: 'nice hat, planet', scale: 2 })),
  L('New planet', 'NEW PLANET', 'brick', 'block', 'mint', 'drop', 'bob', S('grape', 'alien', ['fireflies'], { kicker: 'NOW LOADING', sub: 'DO NOT LICK THE PLANTS' })),
  L('Asteroid belt', 'ASTEROID\nBELT', 'anvil', 'arcade', 'arcade', 'stamp', 'pulse', S('midnight', 'asteroids', ['flyby'], { sub: 'NO BRAKES IN SPACE' })),
  L('Pale blue dot', 'PALE BLUE DOT', 'quill', 'shadow', 'ice', 'dissolve', 'float', S('night', 'earthrise', ['twinkle'], { sub: 'LEFT THE OVEN ON' })),
  L('Wormhole', 'SHORTCUT', 'dash', 'block', 'cyber', 'zoom', 'jitter', S('midnight', 'wormhole', [], { sub: 'FAST TRAVEL UNLOCKED' })),
  L('Make a wish', 'Make a Wish', 'gummy', 'outline', 'peach', 'pop', 'wave', S('night', 'comet', ['twinkle', 'meteors'], { sub: 'wished for more wishes' })),
  L('Nebula', 'STARDUST', 'deco', 'gradient', 'sunset', 'wipe', 'shimmer', S('midnight', 'nebula', ['twinkle'], { sub: 'DO NOT INHALE' })),
  L('Two suns', 'TWO SUNS', 'saloon', 'block', 'mint', 'stamp', 'none', S('plum', 'twinsuns', [], { sub: 'DOUBLE THE SUNBURN' })),
  L('Orbit', 'In Orbit', 'fizz', 'outline', 'ice', 'build', 'wave', S('midnight', 'orrery', ['twinkle'], { sub: 'going in circles' })),
  L('Big bang', 'BIG BANG', 'brick', 'arcade', 'mono', 'pop', 'pulse', S('midnight', 'supernova', ['twinkle'], { sub: 'WHO PRESSED THAT' })),
  L('Docking', 'DOCKING', 'wire', 'shadow', 'peach', 'typewriter', 'none', S('night', 'station', ['twinkle'], { sub: 'PARALLEL PARKING, IN SPACE' })),
  L('Low rent', 'MOON BASE', 'lores', 'bevel', 'slate', 'build', 'none', S('night', 'moonbase', ['twinkle', 'shooting'], { sub: 'rent is low up here' })),
  L('Warp nine', 'WARP NINE', 'turbo', 'split', 'cyber', 'glitch', 'jitter', S('midnight', '', ['flyby', 'warp'], { sub: 'HOLD MY JUICE' })),
  L('Liftoff day', 'T MINUS ONE', 'brick', 'block', 'gold', 'rise', 'none', S('dawn', 'launch', [], { sub: 'WHO PACKED LUNCH' })),
  L('Spacewalk', 'SPACEWALK', 'lores', 'bevel', 'ice', 'build', 'float', S('midnight', 'spacewalk', ['twinkle'], { sub: 'back in five' })),
  L('Eclipse', 'ECLIPSE', 'deco', 'outline', 'peach', 'dissolve', 'shimmer', S('midnight', 'eclipse', ['twinkle'], { sub: 'I LOOKED' })),
  L('Star sign', 'Star Sign', 'scroll', 'shadow', 'gold', 'wipe', 'float', S('night', 'constellations', ['twinkle'], { sub: 'mine is the snack' })),
  L('Pulsar', 'PULSAR', 'dash', 'block', 'gold', 'zoom', 'jitter', S('midnight', 'pulsar', ['twinkle'], { sub: 'SPACE LIGHTHOUSE' })),
  L('Player two', 'PLAYER TWO', 'brick', 'arcade', 'gold', 'pop', 'bob', S('midnight', 'binary', ['twinkle'], { sub: 'STOP TAKING MY LOOT' })),
  L('Big red spot', 'Big Red Spot', 'diner', 'shadow', 'ice', 'slide', 'none', S('midnight', 'gasgiant', ['twinkle'], { sub: 'that is just a bruise' })),
  L('Rover', 'ROVER', 'brick', 'block', 'ice', 'drop', 'none', S('sand', 'mars', [], { sub: 'STILL NO SIGNAL' })),
  L('Mothership', 'THEY ARE HERE', 'turbo', 'block', 'cyber', 'scan', 'jitter', S('night', 'mothership', ['twinkle'], { sub: 'AND THEY PARKED BADLY' })),
  L('Rise and shine', 'Rise and Shine', 'fizz', 'twotone', 'sunset', 'build', 'wave', S('midnight', 'limb', ['twinkle'], { sub: 'sixteen sunrises a day' })),
  L('Oops', 'OOPS', 'bubble', 'block', 'lava', 'pop', 'pulse', S('midnight', 'shattered', ['twinkle'], { sub: 'IT WAS LIKE THAT' })),
  L('Anyone there', 'ANYONE THERE', 'wire', 'shadow', 'peach', 'typewriter', 'none', S('night', 'telescopes', ['twinkle'], { sub: 'LEFT ON READ BY ALIENS' })),
  L('Sleep mode', 'Sleep Mode', 'gummy', 'outline', 'bubblegum', 'rise', 'wave', S('night', 'crescent', ['twinkle'], { sub: 'five more minutes' })),
  L('Hyperspace', 'HYPERSPACE', 'melody', 'gradient', 'peach', 'zoom', 'pulse', S('midnight', 'hypergrid', [], { sub: 'ARE WE THERE YET' })),
  // More nature, water and city.
  L('Leaf pile', 'LEAF PILE', 'brick', 'outline', 'paper', 'drop', 'bob', S('peach', 'autumn', [], { sub: 'JUMP IN, NO REGRETS' })),
  L('Panda mode', 'PANDA MODE', 'anvil', 'block', 'paper', 'stamp', 'none', S('mint', 'bamboo', [], { sub: 'EAT, NAP, REPEAT' })),
  L('Spring break', 'Spring Break', 'gummy', 'outline', 'cherry', 'pop', 'wave', S('day', 'blossom', [], { sub: 'allergies unlocked' })),
  L('Sunny side', 'SUNNY SIDE', 'brick', 'block', 'royal', 'drop', 'bob', S('day', 'sunflowers', [], { sub: 'ALWAYS FACING THE SNACKS' })),
  L('Harvest', 'HARVEST', 'saloon', 'shadow', 'lava', 'wipe', 'none', S('day', 'wheat', [], { sub: 'FARMING SIM, 400 HOURS' })),
  L('Welcome to the jungle', 'JUNGLE', 'anvil', 'block', 'arcade', 'drop', 'none', S('jungle', 'jungle', [], { kicker: 'WELCOME TO THE', sub: 'WE HAVE BUGS' })),
  L('River trip', 'River Trip', 'diner', 'shadow', 'gold', 'wipe', 'float', S('day', 'river', [], { sub: 'follow the river, ignore the plot' })),
  L('Frog life', 'FROG LIFE', 'gummy', 'outline', 'lime', 'pop', 'bob', S('dawn', 'pond', [], { sub: 'ONE PAD, NO RENT' })),
  L('Snowed in', 'SNOWED IN', 'brick', 'block', 'cherry', 'drop', 'none', S('ice', 'winter', [], { sub: 'MORE TIME TO PLAY' })),
  L('Shroom town', 'SHROOM TOWN', 'brick', 'block', 'gold', 'stamp', 'pulse', S('grape', 'mushrooms', [], { sub: 'DO NOT EAT THE BLUE ONE' })),
  L('Northern lights', 'Northern Lights', 'diner', 'shadow', 'gold', 'dissolve', 'shimmer', S('night', 'northern', [], { sub: 'worth the frozen toes' })),
  L('Last light', 'LAST LIGHT', 'anvil', 'block', 'mint', 'wipe', 'none', S('coral', 'pier', [], { sub: 'ONE MORE PHOTO' })),
  L('Reef run', 'REEF RUN', 'gummy', 'outline', 'gold', 'pop', 'wave', S('day', 'reef', [], { sub: 'HOLD YOUR BREATH' })),
  L('Cliff notes', 'CLIFF NOTES', 'anvil', 'block', 'lava', 'drop', 'none', S('day', 'seastacks', [], { sub: 'MIND THE EDGE' })),
  L('Smooth sailing', 'Smooth Sailing', 'diner', 'shadow', 'cherry', 'wipe', 'float', S('day', 'sails', [], { sub: 'famous last words' })),
  L('Wipeout', 'SURFS UP', 'turbo', 'shadow', 'lava', 'slide', 'wave', S('day', 'surf', [], { sub: 'WIPEOUT IN 3, 2, 1' })),
  L('Out of office', 'OUT OF OFFICE', 'brick', 'outline', 'cherry', 'drop', 'bob', S('day', 'huts', [], { sub: 'REPLIES NEVER' })),
  L('Deep dive', 'DEEP DIVE', 'anvil', 'block', 'gold', 'drop', 'float', S('day', 'kelp', [], { sub: 'A 4 HOUR VIDEO ESSAY' })),
  L('Low tide', 'Low Tide', 'diner', 'shadow', 'gold', 'dissolve', 'shimmer', S('night', 'moonbeach', [], { sub: 'shoes full of sand' })),
  L('Whale hello', 'WHALE HELLO', 'gummy', 'outline', 'gold', 'pop', 'float', S('day', 'whale', [], { sub: 'BIG FRIEND INCOMING' })),
  L('Neon nights', 'NEON NIGHTS', 'brick', 'block', 'ice', 'flicker', 'none', S('midnight', 'neon', [], { sub: 'OPEN TILL LATE' })),
  L('Rush hour', 'RUSH HOUR', 'anvil', 'block', 'gold', 'slide', 'none', S('dusk', 'bridge', [], { sub: 'ARRIVING NEVER' })),
  L('Laundry day', 'Laundry Day', 'gummy', 'outline', 'paper', 'pop', 'bob', S('sunrise', 'rooftops', [], { sub: 'one sock is missing' })),
  L('City lights', 'CITY LIGHTS', 'anvil', 'block', 'hot', 'wipe', 'shimmer', S('night', 'waterfront', [], { sub: 'NOBODY IS ASLEEP' })),
  L('Fun fair', 'FUN FAIR', 'brick', 'block', 'gold', 'stamp', 'bob', S('dusk', 'fair', [], { sub: 'THE GAMES ARE RIGGED' })),

  // Mountains, grass and sunsets.
  L('Summit', 'SUMMIT', 'anvil', 'block', 'gold', 'drop', 'none', S('day', 'alps', [], { sub: 'FORGOT THE FLAG' })),
  L('Far away', 'Far Away', 'vogue', 'shadow', 'gold', 'dissolve', 'shimmer', S('dusk', 'ridges', [], { sub: 'the quest marker lied' })),
  L('Picnic', 'Picnic', 'gummy', 'outline', 'cherry', 'pop', 'wave', S('day', 'meadow', ['petals'], { sub: 'ants have joined the party' })),
  L('Camp site', 'Camp Site', 'diner', 'shadow', 'cream', 'wipe', 'none', S('dawn', 'lake', [], { sub: 'rest here to save' })),
  L('Sundown', 'SUNDOWN', 'deco', 'outline', 'cream', 'build', 'shimmer', S('coral', 'sundown', [], { sub: 'ONE LAST LEVEL' })),
  L('Safari', 'SAFARI', 'saloon', 'shadow', 'mint', 'slide', 'none', S('ember', 'savanna', [], { sub: 'PHOTO MODE ONLY' })),
  L('Vacation', 'Vacation', 'fizz', 'twotone', 'sunset', 'drop', 'wave', S('sunrise', 'palms', [], { sub: 'out of office, forever' })),
  // Water.
  L('Beach day', 'Beach Day', 'gummy', 'outline', 'cherry', 'drop', 'wave', S('day', 'beach', [], { sub: 'sand in the controller' })),
  L('Shipwrecked', 'Shipwrecked', 'diner', 'shadow', 'cream', 'slide', 'none', S('day', 'island', [], { sub: 'day 1, named the crab' })),
  L('Lighthouse', 'SAFE HARBOUR', 'quill', 'outline', 'cream', 'wipe', 'float', S('dusk', 'lighthouse', ['twinkle'], { sub: 'LEFT THE LIGHT ON FOR YOU' })),
  L('Hidden cave', 'HIDDEN CAVE', 'brick', 'outline', 'sunset', 'drop', 'bob', S('day', 'waterfall', [], { sub: 'BEHIND THE WATERFALL, AS ALWAYS' })),
  // Castles and old stones.
  L('Storm the keep', 'STORM\nTHE KEEP', 'gothic', 'shadow', 'cream', 'stamp', 'none', S('dusk', 'fortress', ['embers'], { sub: 'WE BROUGHT A LADDER' })),
  L('Far far away', 'Far Far Away', 'scroll', 'shadow', 'cherry', 'wipe', 'float', S('candy', 'spires', ['sparkle'], { sub: 'the princess is in another one' })),
  L('Kings hill', 'KINGS HILL', 'quill', 'shadow', 'gold', 'rise', 'float', S('dawn', 'keep', [], { sub: 'SO MANY STAIRS' })),
  L('Lost city', 'LOST CITY', 'press', 'bevel', 'soda', 'blinds', 'none', S('peach', 'ruins', [], { sub: 'found it' })),
  L('Temple run', 'TEMPLE', 'brick', 'block', 'candy', 'stamp', 'bob', S('jungle', 'ziggurat', ['fireflies'], { sub: 'DO NOT TOUCH THE IDOL' })),
  L('High score', 'HIGH SCORE', 'brick', 'block', 'gold', 'pop', 'pulse', S('grape', '', ['confetti'], { backdrop: 'rays', icon: 'trophy', iconPos: 'above', sub: 'AAA WAS HERE' })),
  L('Storybook', 'ONCE UPON\nA SAVE FILE', 'quill', 'shadow', 'gold', 'dissolve', 'float', S('dawn', 'hills', ['sparkle'])),
  L('Chapter card', 'CHAPTER ONE', 'quill', 'outline', 'sunset', 'wipe', 'none', S('night', 'mountains', ['twinkle'], { sub: 'THE TUTORIAL NEVER ENDS' })),
  L('Lag', 'LAG!', 'wire', 'split', 'cyber', 'glitch', 'jitter', S('night', 'city', ['rain'], { sub: 'IT WAS NOT MY FAULT' })),
  L('Golden hour', 'Golden Hour', 'vogue', 'shadow', 'gold', 'rise', 'shimmer', S('dusk', 'ocean', [], { sub: 'photo mode, again' })),
  L('Headline', 'Breaking News', 'press', 'bevel', 'cream', 'stamp', 'none', S('day', 'city', [], { sub: 'local hero loots house' })),
  L('Level up', 'Level Up', 'press', 'bevel', 'gold', 'stamp', 'shimmer', S('grape', '', ['sparkle'], { icon: 'trophy', iconPos: 'above', out: 'wipe', sub: '+1 to napping' })),
  L('Critical hit', 'Critical Hit', 'anvil', 'block', 'ocean', 'stamp', 'pulse', S('ember', '', [], { backdrop: 'rays', sub: 'it was luck' })),
  L('Subscribe', 'Subscribe', 'anvil', 'arcade', 'cherry', 'slide', 'pulse', S('arcade', '', ['shapes'], { icon: 'bell', iconPos: 'right', sub: 'it is free loot' })),
  L('Cozy game', 'Cozy Game', 'gummy', 'outline', 'cherry', 'pop', 'wave', S('candy', 'spires', [], { icon: 'heart', sub: 'no bosses, just soup' })),
  L('New save', 'new save', 'gummy', 'shadow', 'mint', 'rise', 'wave', S('jungle', 'hills', [], { sub: 'who dis?' })),
  L('Super effective', 'SUPER', 'bubble', 'inline', 'lava', 'pop', 'pulse', S('sunny', '', ['shapes'], { sub: 'EFFECTIVE!' })),
  L('New quest', 'NEW QUEST', 'bubble', 'arcade', 'mono', 'zoom', 'bob', S('dusk', 'mountains', [], { icon: 'crown', iconPos: 'above', sub: 'COLLECT TEN BOAR HIDES' })),
  L('Such loot', 'WOW', 'bubble', 'stack', 'gold', 'drop', 'wave', S('bubblegum', '', ['confetti'], { sub: 'SUCH LOOT' })),
  L('Speedway', 'TURBO', 'turbo', 'hollow', 'mono', 'scan', 'jitter', S('night', '', ['speed'], { sub: 'BRAKES ARE OPTIONAL' })),
  L('Neon race', 'OVERDRIVE', 'turbo', 'split', 'cyber', 'glitch', 'none', S('grape', 'sunset', [], { sub: 'LAST LAP, LAST PLACE' })),
  L('Soda pop', 'Fizzy', 'fizz', 'stack', 'cherry', 'pop', 'wave', S('day', '', ['bubbles'], { sub: 'health potion flavour' })),
  L('Good vibes', 'Good vibes', 'fizz', 'twotone', 'mono', 'build', 'wave', S('dawn', 'palms', [], { icon: 'sparkle', iconPos: 'right', sub: 'no lag today' })),
  L('Open late', 'OPEN LATE', 'deco', 'flat', 'mint', 'flicker', 'shimmer', S('night', 'city', ['twinkle'], { sub: 'SHOPKEEPER NEVER SLEEPS' })),
  L('Gold farm', 'GOLD FARM', 'deco', 'shadow', 'gold', 'build', 'shimmer', S('ember', 'desert', [], { sub: 'GRIND RESPONSIBLY' })),
  L('Thank you', 'thank you', 'brush', 'shadow', 'peach', 'build', 'float', S('grape', '', ['sparkle'], { sub: 'for playing' })),
  L('Good morning', 'Good Morning', 'marker', 'outline', 'lava', 'pop', 'wave', S('dawn', 'hills', [], { sub: 'slept at the inn' })),
  L('Retro diner', 'Happy Days', 'diner', 'block', 'cream', 'wipe', 'shimmer', S('coral', '', [], { backdrop: 'rays', depth: 3, sub: 'free refills of mana' })),
  L('Home run', 'Home Run', 'diner', 'shadow', 'cherry', 'slide', 'none', S('day', 'lawn', [], { sub: 'on easy mode' })),
  L('Speedrun', 'Speedrun', 'scroll', 'block', 'toxic', 'build', 'float', S('night', '', ['speed'], { depth: 3, sub: 'skipped the story' })),
  L('Midnight', 'Gothic Night', 'gothic', 'shadow', 'grape', 'flicker', 'none', S('night', 'forest', ['twinkle'], { sub: 'bring a torch' })),
  L('Old tale', 'The Legend', 'gothic', 'outline', 'mono', 'dissolve', 'none', S('ember', 'mountains', [], { sub: 'of the lost save file' })),
  L('Wanted', 'WANTED', 'saloon', 'bevel', 'ocean', 'stamp', 'none', S('coral', 'desert', [], { sub: 'FOR STEALING A CHICKEN' })),
  L('One night only', 'ONE NIGHT ONLY', 'saloon', 'shadow', 'hot', 'blinds', 'none', S('grape', 'stage', ['sparkle'], { sub: 'THE FINAL BOSS SINGS' })),
  L('Groovy', 'Groovy', 'groovy', 'outline', 'cherry', 'pop', 'wave', S('candy', '', ['shapes'], { sub: 'combo x99' })),
  L('Pacifist run', 'Peace', 'groovy', 'stack', 'lime', 'drop', 'bob', S('jungle', 'hills', [], { sub: 'pacifist run' })),
  L('Warning', 'WARNING', 'turbo', 'flat', 'toxic', 'flicker', 'pulse', S('night', '', ['rain'], { icon: 'warning', sub: 'BOSS MUSIC DETECTED' })),
  L('Coin get', '+100', 'brick', 'arcade', 'gold', 'rise', 'bob', S('day', 'alps', ['sparkle'], { icon: 'coin', sub: 'SPEND IT ALL ON HATS' })),
  L('Now playing', 'Now playing', 'gummy', 'flat', 'arcade', 'slide', 'wave', S('ocean', '', ['shapes'], { icon: 'note', sub: 'menu music, on loop' })),
  L('Hot take', 'HOT TAKE', 'anvil', 'dither', 'mint', 'drop', 'jitter', S('ember', '', ['embers'], { icon: 'flame', sub: 'easy mode is valid' })),
  // Plain looks: text only, for laying over your own footage.
  L('Terminal', 'LOADING...', 'wire', 'flat', 'handheld', 'typewriter', 'none', { sub: 'STILL LOADING' }),
  L('Drip check', 'Drip Check', 'vogue', 'flat', 'paper', 'wipe', 'shimmer', { sub: 'the armour is cosmetic' }),
  L('Patch notes', 'patch notes', 'vogue-italic', 'flat', 'slate', 'slide', 'none', { sub: 'nerfed again' }),
  L('Dear diary', 'Dear diary', 'press', 'flat', 'paper', 'typewriter', 'none', { sub: 'i lost to a chicken' }),
  L('Love note', 'with love', 'ribbon', 'flat', 'paper', 'wipe', 'float', { icon: 'heart', iconPos: 'right', sub: 'from player two' }),
  L('Signature', 'Elysia', 'ribbon', 'flat', 'forest', 'typewriter', 'none'),
  L('Hollow script', 'Outline', 'brush', 'line', 'forest', 'wipe', 'float'),
  L('Isometric', 'ISOMETRIC', 'brick', 'block', 'royal', 'rise', 'none', { view: 'iso-up', depth: 3, dir: 'd' }),
  L('Tower', 'LEVEL 2', 'bubble', 'block', 'ocean', 'drop', 'none', { view: 'iso-down', depth: 4 }),
].map((l) => { const { out, ...rest } = l; return rest; });

// ---------- generated looks ----------
// [small line above, title, small line below]
const SAYINGS = [
  ['', 'one more turn', 'it is 4 am'], ['', 'git gud', 'said the tutorial'], ['', 'loading', 'go make a snack'], ['you died', 'again', 'the tree did it'],
  ['', 'quick save', 'before the bad idea'], ['', 'fast travel', 'still got lost'], ['', 'final boss', 'second phase, of course'], ['', 'no more lives', 'send help and coins'],
  ['', 'bonus round', 'free hats'], ['', 'pause menu', 'my true home'], ['', 'low health', 'ignore the beeping'], ['', 'stealth mode', 'knocked over a vase'],
  ['', 'crafting time', 'need 99 sticks'], ['a wild', 'boss appears', 'i am level 3'], ['', 'combo breaker', 'my thumbs hurt'], ['', 'secret level', 'tell no one'],
  ['', 'player two', 'has entered the chat'], ['', 'cheat code', 'up up down down'], ['', 'tutorial', 'skipped it, regret it'], ['', 'loot goblin', 'it is me'],
  ['', 'respawn', 'pretend that was fine'], ['', 'achievement', 'opened the menu'], ['', 'big brain', 'used the door'], ['', 'rage quit', 'back in 5 minutes'],
  ['', 'new record', 'most deaths in one hour'], ['', 'the end', 'see you in the sequel'], ['', 'continue?', '9 8 7 6'], ['', 'fishing game', 'forgot the main quest'],
  ['now entering', 'world 8', 'bring snacks'], ['', 'max level', 'still lost to a slime'], ['', 'auto save', 'do not turn off'], ['', 'easy mode', 'no shame here'],
  ['', 'mini map', 'held it upside down'], ['', 'pet the dog', 'best game mechanic'], ['', 'double jump', 'science says no'], ['', 'out of mana', 'time to punch'],
];
const SCRIPTS = new Set(['ribbon', 'brush', 'marker', 'diner', 'scroll', 'gothic', 'vogue-italic']);
const SCENE_STYLES = ['outline', 'gradient', 'arcade', 'stack', 'block', 'bevel', 'shadow', 'split', 'long', 'inline'];
const titleCase = (t) => t.replace(/(^|\s)\S/g, (m) => m.toUpperCase());

// A small repeatable random source: the same seed always gives the same looks.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// `minContrast` (0 to 100, see readability in engine.js) keeps the words readable: a look that
// scores under it is recoloured, then outlined, until it passes or the best try is kept.
export function mixLook(rand, minContrast = 0) { return readable(mixOne(rand), minContrast, rand); }
// Returns the look, or a recoloured copy of it when its words score under `min`. The same look
// and `min` always give the same answer unless a `rand` is passed.
export function readable(look, min, rand) {
  if (!min || !look.sky || look.sky === 'none') return look;
  let best = look, score = readability(look);
  if (score >= min) return look;
  const roll = rand || seeded([...look.name].reduce((n, ch) => n * 31 + ch.charCodeAt(0) | 0, 7));
  const order = PALETTE_LIST.map((p) => [roll(), p.id]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  for (const treatment of [look.treatment, 'outline', 'shadow']) {
    for (const palette of order.slice(0, 7)) {
      const tryIt = { ...look, treatment: look.depth ? look.treatment : treatment, palette }, s = readability(tryIt);
      if (s > score) { best = tryIt; score = s; }
      if (score >= min) return best;
    }
  }
  return best;
}
function mixOne(rand) {
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const font = pick(FONT_LIST), lower = !!font.glyphs.a;
  const shape = SCRIPTS.has(font.id) ? titleCase : !lower || rand() < 0.6 ? (t) => t.toUpperCase() : titleCase;
  const has = (ch) => ch === ' ' || ch === '\n' || font.glyphs[ch] || FONTS[font.id].glyphs[ch.toUpperCase()];
  const fit = (t) => [...shape(t)].filter(has).join('');
  const [k, t, sub] = pick(SAYINGS);
  const words = t.split(' ');
  const title = words.length > 1 && t.length > 9 ? `${words.slice(0, Math.ceil(words.length / 2)).join(' ')}\n${words.slice(Math.ceil(words.length / 2)).join(' ')}` : t;
  const fits = font.fits || {};
  const into = fits.in && rand() < 0.7 ? pick(fits.in) : pick(IN_LIST.filter((a) => a.id !== 'none')).id;
  const loop = fits.loop && rand() < 0.7 ? pick(fits.loop) : pick(LOOP_LIST).id;
  const tower = !SCRIPTS.has(font.id) && rand() < 0.28;
  const fx = [pick(FX_LIST).id];
  if (rand() < 0.35) { const more = pick(FX_LIST).id; if (more !== fx[0]) fx.push(more); }
  const decor = [];
  if (rand() < 0.4) for (let n = 1 + Math.floor(rand() * 3); n > 0; n--) decor.push(pick(rand() < 0.5 ? PICTURE_LIST : ICON_LIST).id);
  return {
    name: titleCase(t), text: fit(title), kicker: fit(k), sub: fit(sub), font: font.id,
    treatment: tower ? pick(['block', 'long', 'bevel']) : pick(SCENE_STYLES), palette: pick(PALETTE_LIST).id,
    anim: { in: into, loop, out: into }, bg: '#1a1433', sky: pick(SKY_LIST.filter((x) => x.id !== 'none')).id,
    scenery: rand() < 0.7 ? pick(SCENERY_LIST.filter((x) => x.id !== 'none')).id : 'none', fx, decor,
    backdrop: rand() < 0.15 ? pick(['grid', 'dots', 'rays', 'stripes']) : 'none',
    ...(tower ? { depth: 3 + Math.floor(rand() * 6), dir: 'd', view: pick(['flat', 'iso-up', 'iso-down']) } : {}),
  };
}
