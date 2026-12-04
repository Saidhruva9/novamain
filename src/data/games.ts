import { Category, Game, GameDimension, GameEngine, GameControl, GameStatus, GameOrientation } from '../types/game';

export type { Category, Game, GameDimension, GameEngine, GameControl, GameStatus, GameOrientation };

export const CATEGORIES: Category[] = [
  { id: 'action', name: 'Action', icon: '🔥', color: '#5a1d24' },
  { id: 'puzzle', name: 'Puzzle', icon: '🧩', color: '#1d2f5a' },
  { id: 'racing', name: 'Racing', icon: '🏁', color: '#5a3d12' },
  { id: 'skill', name: 'Skill', icon: '🎯', color: '#3a1d6a' },
  { id: 'funny', name: 'Funny', icon: '😄', color: '#5a1d48' },
  { id: 'rage', name: 'Rage', icon: '👾', color: '#1e4a22' },
  { id: '3d', name: '3D Games', icon: '🌐', color: '#0d4a5e' },
  { id: 'multiplayer', name: 'Multiplayer', icon: '👥', color: '#311b92' },
  { id: 'experimental', name: 'Experimental', icon: '⚗️', color: '#2a2f45' },
];

const makeGame = (
  id: string,
  title: string,
  tags: string[],
  categories: string[],
  emoji: string,
  bg: string,
  desc: string,
  extra: Partial<Game> = {}
): Game => ({
  id,
  title,
  tags,
  categories,
  emoji,
  bg,
  desc,
  gameType: extra.gameType ?? '2d',
  engine: extra.engine ?? 'canvas',
  entryPoint: extra.entryPoint ?? `./games/${id}/index.html`,
  version: extra.version ?? '1.0.0',
  supportedControls: extra.supportedControls ?? ['keyboard', 'touch', 'mouse'],
  status: extra.status ?? 'published',
  orientation: extra.orientation ?? 'portrait',
  assetLocation: extra.assetLocation ?? `/games/${id}`,
  playable: extra.playable ?? true,
  ...extra,
});

export const GAMES: Game[] = [
  // --- 2D Games ---
  makeGame(
    'impossible-trophy',
    'The Impossible Trophy',
    ['Skill', 'Rage', '2D'],
    ['skill', 'rage', 'funny'],
    '🏆',
    'linear-gradient(160deg,#3a6fd8 0%,#8fb8ff 45%,#2a3d7a 100%)',
    'A collection of mini-challenges that push your skills to the limit. One flawless run. Can you do it?',
    { trending: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'rabbit-vs-turtle',
    'Rabbit vs Turtle',
    ['Strategy', 'Versus', '3D', 'Multiplayer'],
    ['action', 'strategy', 'funny', 'multiplayer', '3d'],
    '🐇🐢',
    'linear-gradient(160deg,#6cc3ff 0%,#9be15d 55%,#3c8d2f 100%)',
    'The Reverse Fable in full 3D! Rabbit plays the frantic mastermind placing traps, fake bridges & convincing finish lines, while Tortoise dodges, shields & races to the real goal in 2-Player or Solo mode.',
    { trending: true, gameType: '3d', engine: 'threejs', orientation: 'landscape', version: '2.0.0' }
  ),

  makeGame(
    'pixel-pancake',
    'Pixel Pancake Panic',
    ['Arcade', 'Funny', '2D'],
    ['funny', 'action'],
    '🥞',
    'linear-gradient(160deg,#ff9a3c 0%,#ffd86b 50%,#4fc3a1 100%)',
    'Catch falling pancakes in your pan, dodge the burnt ones and stack 10 to serve an order.',
    { trending: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'gravity-still-works',
    'Gravity Still Works',
    ['Runner', 'Physics', '2D'],
    ['action', 'experimental'],
    '◆',
    'linear-gradient(160deg,#7a0f1a 0%,#e0303f 50%,#3b0910 100%)',
    'An endless runner where you flip gravity to dodge spikes on the floor and ceiling.',
    { trending: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'color-chaos',
    'Color Chaos',
    ['Arcade', 'Reaction', '2D'],
    ['action', 'skill'],
    '🌀',
    'radial-gradient(circle at 50% 55%,#111 0 18%,#ff2fd0 30%,#7b2fff 55%,#ff8a00 85%)',
    'Tap the ink colour, not the word, before the timer runs out. The rules keep changing.',
    { trending: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'escape-roomish',
    'Escape the Room(ish)',
    ['Puzzle', 'Escape', '2D'],
    ['puzzle'],
    '❓',
    'linear-gradient(160deg,#2b2b2b 0%,#5a4a32 55%,#1a1712 100%)',
    'Search the room for clues, crack the 4-digit code and get out. It is never that simple.',
    { trending: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'checker-roll',
    'Checker Roll',
    ['Skill', 'Ball', '2D'],
    ['skill', 'rage'],
    '⚫',
    'linear-gradient(160deg,#2a0f6a 0%,#b04bff 50%,#140838 100%)',
    'Steer a checkered ball down a neon highway, dodge the gaps and grab gems.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'ufo-abduct',
    'Close Encounters',
    ['Arcade', 'Funny', '2D'],
    ['funny', 'experimental'],
    '🛸',
    'linear-gradient(160deg,#0b2a3a 0%,#1f6b52 55%,#071a14 100%)',
    'Fly a UFO and beam up cows. Not the farmers, and dodge their pitchforks.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'block-blast',
    'Block Blast',
    ['Puzzle', 'Match', '2D'],
    ['puzzle'],
    '🟪',
    'conic-gradient(from 45deg,#ff4f8b,#ffb84f,#5bff8f,#4fb3ff,#b44fff,#ff4f8b)',
    'Swap jelly gems to match 3 or more. Chain combos and earn extra moves.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'night-walk',
    'Night Walk',
    ['Adventure', 'Calm', '2D'],
    ['experimental'],
    '🌙',
    'linear-gradient(160deg,#0f1838 0%,#3a4f8a 55%,#0a0f22 100%)',
    'Walk through the forest but freeze whenever the owl opens its eyes.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'ledge-runner',
    'Ledge Runner',
    ['Action', 'Rage', '2D'],
    ['action', 'rage'],
    '🏃',
    'linear-gradient(160deg,#89c4ff 0%,#cfe6ff 45%,#6b5a4a 100%)',
    'Hold to charge, release to leap between ledges. Land in the centre for a perfect.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'blob-buddies',
    'Blob Buddies',
    ['Arcade', 'Funny', '2D', 'Multiplayer'],
    ['funny', 'action', 'multiplayer'],
    '🟠',
    'linear-gradient(160deg,#7fd3ff 0%,#a8e06b 55%,#d28a3c 100%)',
    'Guide Pumpkin to catch candy, dodge rocks and grab your bird buddy for a shield.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  makeGame(
    'mob-rush',
    'Mob Rush 2D',
    ['Action', 'Arcade', '2D'],
    ['action', 'skill'],
    '👥',
    'linear-gradient(160deg,#2a1646 0%,#4a1c6d 50%,#12203f 100%)',
    'Lead your mob through multiplying multiplier gates and take down the fortress tower.',
    { isNew: true, gameType: '2d', engine: 'canvas' }
  ),

  // --- 3D WebGL / Three.js Games ---
  makeGame(
    'mob-rush-3d',
    'Mob Rush 3D',
    ['Action', '3D', 'WebGL'],
    ['action', '3d', 'skill'],
    '🌐',
    'linear-gradient(160deg,#1c1033 0%,#5a1f8c 50%,#091b33 100%)',
    'Full 3D WebGL runner: steer hundreds of 3D animated units through math multiplier gates in dynamic lighting.',
    { trending: true, isNew: true, gameType: '3d', engine: 'threejs', version: '2.0.0' }
  ),

  makeGame(
    'ledge-runner-3d',
    'Ledge Runner 3D',
    ['Action', 'Rage', '3D'],
    ['action', 'rage', '3d'],
    '🏔️',
    'linear-gradient(160deg,#2a4a7f 0%,#7aa2d6 50%,#3d5636 100%)',
    'Leap across 3D toon-shaded mossy pillars suspended high in the atmosphere.',
    { isNew: true, gameType: '3d', engine: 'threejs', version: '2.0.0' }
  ),

  makeGame(
    'night-walk-3d',
    'Night Walk 3D',
    ['Adventure', 'Calm', '3D'],
    ['experimental', '3d'],
    '🌲',
    'linear-gradient(160deg,#0a0f29 0%,#1a2a5e 50%,#080c1e 100%)',
    'Walk through an immersive 3D nighttime forest. Freeze before the glowing owl sees you.',
    { isNew: true, gameType: '3d', engine: 'threejs', version: '2.0.0' }
  ),

  makeGame(
    'ufo-abduct-3d',
    'Close Encounters 3D',
    ['Arcade', 'Funny', '3D'],
    ['funny', 'experimental', '3d'],
    '🛸',
    'linear-gradient(160deg,#071e28 0%,#1b5444 50%,#071410 100%)',
    'Pilot a 3D flying saucer, project tractor beams, and beam up farm animals in full 3D space.',
    { isNew: true, gameType: '3d', engine: 'threejs', version: '2.0.0' }
  ),

  makeGame(
    'ward-13',
    'Ward 13: The Echo in the Mirror',
    ['3D', 'Horror', 'Escape Room', 'Three.js'],
    ['3d', 'action', 'puzzle', 'experimental'],
    '🏥',
    'linear-gradient(160deg,#1c2d24 0%,#2e493b 50%,#0f1713 100%)',
    'A first-person 3D psychological horror & escape room adventure in an abandoned psychiatric hospital. Investigate Ward 13, restore facility power, and breach the reflected mirror realm.',
    {
      trending: true,
      isNew: true,
      gameType: '3d',
      engine: 'threejs',
      version: '1.0.0',
      orientation: 'landscape',
      supportedControls: ['keyboard', 'mouse'],
      entryPoint: './games/ward-13/index.html',
      assetLocation: '/games/ward-13',
      rankingStrategy: 'lower_time_is_better',
      scoreUnit: 'pts',
    }
  ),

  makeGame(
    'cart-chaos',
    'Parallel Parking: Cart Chaos',
    ['3D', 'Physics', 'Drift', 'Arcade', 'Racing'],
    ['3d', 'action', 'skill', 'funny'],
    '🛒',
    'linear-gradient(160deg,#7c2d12 0%,#ea580c 50%,#431407 100%)',
    'A hilarious 3D physics-based browser game where you battle runaway caster wheels and supermarket traffic to parallel park a shopping cart.',
    {
      trending: true,
      isNew: true,
      gameType: '3d',
      engine: 'threejs',
      version: '1.0.0',
      orientation: 'landscape',
      supportedControls: ['keyboard', 'touch', 'mouse'],
      entryPoint: './games/cart-chaos/index.html',
      assetLocation: '/games/cart-chaos',
      rankingStrategy: 'higher_is_better',
      scoreUnit: 'pts',
    }
  ),

  makeGame(
    'mosi',
    'Long-Distance Mosquito',
    ['Stealth', 'Arcade', 'Survival', 'Indie'],
    ['action', 'skill', 'funny', 'experimental'],
    '🦟',
    'linear-gradient(160deg,#0e1222 0%,#1e293b 50%,#090d16 100%)',
    'One tiny mosquito. One very light sleeper. A quirky 2D stealth-arcade game of midnight sipping, daring swats, and near-miss escapes.',
    {
      trending: true,
      isNew: true,
      gameType: '2d',
      engine: 'canvas',
      version: '1.0.0',
      orientation: 'landscape',
      supportedControls: ['keyboard', 'mouse', 'touch'],
      entryPoint: './games/mosi/index.html',
      assetLocation: '/games/mosi',
      rankingStrategy: 'higher_is_better',
      scoreUnit: 'pts',
    }
  ),

  makeGame(
    'dont-look-at-the-duck',
    "Don't Look At The Duck",
    ['3D', 'Horror', 'Psychological', 'Three.js', 'Mystery'],
    ['3d', 'action', 'puzzle', 'experimental'],
    '🦆🔦',
    'linear-gradient(160deg,#0a0c0e 0%,#181f26 50%,#9b2226 100%)',
    'A first-person 3D psychological horror investigation set in an abandoned playground at night. Search for clues, examine evidence, manage your paranoia, and whatever you do... don’t look at the duck.',
    {
      trending: true,
      isNew: true,
      gameType: '3d',
      engine: 'threejs',
      version: '1.0.0',
      orientation: 'landscape',
      supportedControls: ['keyboard', 'mouse', 'touch'],
      entryPoint: './games/dont-look-at-the-duck/index.html',
      assetLocation: '/games/dont-look-at-the-duck',
      rankingStrategy: 'higher_is_better',
      scoreUnit: 'pts',
    }
  ),
  makeGame(
    'cyber-surge',
    'Cyber Surge',
    ['Action', 'Arcade', 'Shooter', 'Roguelite'],
    ['action'],
    '⚡',
    'linear-gradient(160deg,#050a14 0%,#00f0ff 45%,#ff0055 100%)',
    'Cyber Surge: Neon Protocol • Roguelite Arena Survivor with 60FPS neon space combat, upgrades and bosses.',
    {
      trending: true,
      isNew: true,
      gameType: '2d',
      engine: 'canvas',
      version: '1.0.0',
      orientation: 'landscape',
      supportedControls: ['keyboard', 'mouse', 'touch'],
      entryPoint: './games/sample/index.html',
      assetLocation: '/games/sample',
      rankingStrategy: 'higher_is_better',
      scoreUnit: 'pts',
    }
  ),
];

export const getGame = (id?: string): Game | undefined => {
  if (!id) return undefined;
  const cleanId = id.trim().toLowerCase();
  const normalized = cleanId === 'sample' || cleanId === 'cybersurge' ? 'cyber-surge' : cleanId;

  // 1. Direct match on normalized ID
  const direct = GAMES.find((x) => x.id === normalized || x.id === cleanId);
  if (direct) return direct;

  // 2. Candidate variations (with / without hyphens)
  const candidates = [
    cleanId,
    normalized,
    cleanId.replace(/-/g, ''),
    normalized.replace(/-/g, ''),
  ];

  for (const cid of candidates) {
    const builtIn = GAMES.find((x) => x.id === cid || x.id.replace(/-/g, '') === cid.replace(/-/g, ''));
    if (builtIn) return builtIn;
  }

  // 3. Check custom/uploaded and approved indie games in client storage
  try {
    const raw = localStorage.getItem('nova.custom_games');
    if (raw) {
      const custom: Game[] = JSON.parse(raw);
      if (Array.isArray(custom)) {
        for (const cid of candidates) {
          const found = custom.find((x) => x.id === cid || x.id.replace(/-/g, '') === cid.replace(/-/g, ''));
          if (found) return found;
        }
      }
    }
  } catch {
    // Ignore storage read error
  }
  return undefined;
};

export const countIn = (cat: string) => GAMES.filter((x) => x.categories.includes(cat)).length;
