// What each icon is about, for the topic filters in Pixel Icons. Every icon belongs to exactly one
// topic (`npm run check` says so if one is missing or listed twice). New icons go in a list here.
const lists = {
  interface: ['Interface', 'check xmark plus minus home search gear lock lockOpen key mail pin menu grid info question filter sliders trash pencil folder file link hashtag at user users upload download bookmark send share refresh power cursor hand fullscreen calendar tag cart bag bell bellRing chat eye warning target clock timer exclaim dots'],
  shapes: ['Shapes and arrows', 'arrowRight arrowUp arrowLeft arrowDown chevronRight chevronLeft chevronDown chevronUp circle square triangle burst diamond spade club star starEmpty heart heartHalf heartEmpty heartBroken sparkle infinity percent dollar'],
  media: ['Media', 'play pause stop skip rewind camera mic speaker mute record video clapper film headphones note musicNotes playlist broadcast tv image megaphone webcam cd disk guitar ticket thumb thumbDown chart trend'],
  tech: ['Tech', 'phone laptop monitor keyboard mouse wifi battery bulb magnet code terminal bug chip calculator globe robot'],
  games: ['Games', 'gamepad joystick cartridge dice dpad arcade handheld puzzle card crosshair coin coins trophy medal crown levelUp slime spikes portal bricks spring lever stairs ladder door chest crate barrel flag flagRace ribbon'],
  weapons: ['Weapons and armour', 'sword dagger staff wand spear bow bomb shield helmet armour boots axe'],
  medieval: ['Medieval', 'castle tower banner potion flask gem crystal ring amulet scroll book map compass torch lantern candle campfire tent moneybag hourglass egg'],
  space: ['Space', 'rocket planet moon ufo alien comet satellite sun'],
  weather: ['Weather', 'cloud rain storm wind rainbow tornado thermometer sunrise snowflake drop bolt flame umbrella snowman'],
  nature: ['Nature', 'tree leaf flower mushroom mountain wave palm cactus sprout clover rock shell feather'],
  animals: ['Animals', 'cat dog bird fish bone paw butterfly bee snail turtle frog rabbit bear pig chicken penguin owl whale crab octopus'],
  food: ['Food and drink', 'cherry apple pizza cup cake burger fries hotdog cookie icecream popsicle candy lollipop chocolate bread cheese friedEgg drumstick sushi ramen pie mug can bottle teapot carrot banana grapes strawberry watermelon chili onigiri popcorn cupcake'],
  faces: ['Faces and feelings', 'smile sad laugh cry angry shock sleepy cool wink love tongue neutral dizzy zzz angerMark eyes fist'],
  things: ['Tools and things', 'hammer pickaxe wrench shovel bucket scissors brush anchor balloon gift car plane ball dumbbell glasses cap shirt pill gradCap'],
};

export const ICON_TOPICS = Object.entries(lists).map(([id, [name, ids]]) => ({ id, name, icons: ids.split(' ') }));
const byIcon = new Map();
for (const t of ICON_TOPICS) for (const icon of t.icons) byIcon.set(icon, byIcon.has(icon) ? 'twice' : t.id);
export const iconTopic = (id) => byIcon.get(id) || null;
// The mistakes the check script reports: an icon with no topic, in two, or a name that is no icon.
export function topicProblems(iconIds) {
  const known = new Set(iconIds), out = [];
  for (const id of iconIds) { if (!byIcon.has(id)) out.push(`icon ${id} has no topic`); else if (byIcon.get(id) === 'twice') out.push(`icon ${id} is in two topics`); }
  for (const id of byIcon.keys()) if (!known.has(id)) out.push(`topic list names ${id}, which is not an icon`);
  return out;
}
