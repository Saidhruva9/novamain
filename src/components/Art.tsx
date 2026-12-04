import type { Game } from '../data/games';
import { img } from '../assets';
export { img };

// Generate deterministic unique gradient + badge cover for custom/indie uploads lacking cover art
function getIndieSvg(title: string, emoji: string, id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const hue1 = Math.abs(hash) % 360;
  const hue2 = (hue1 + 60) % 360;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" width="960" height="540">
    <defs>
      <linearGradient id="g_${Math.abs(hash)}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="hsl(${hue1}, 70%, 25%)"/>
        <stop offset="50%" stop-color="hsl(${hue2}, 60%, 15%)"/>
        <stop offset="100%" stop-color="#080811"/>
      </linearGradient>
      <pattern id="grid_${Math.abs(hash)}" width="48" height="48" patternUnits="userSpaceOnUse">
        <path d="M 48 0 L 0 0 0 48" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="960" height="540" fill="url(#g_${Math.abs(hash)})"/>
    <rect width="960" height="540" fill="url(#grid_${Math.abs(hash)})"/>
    <circle cx="480" cy="230" r="120" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.15)" stroke-width="2"/>
    <text x="50%" y="45%" font-size="100" text-anchor="middle" dominant-baseline="central">${emoji || '🎮'}</text>
    <text x="50%" y="78%" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="34" fill="#ffffff" text-anchor="middle" letter-spacing="1.5">${title}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export default function Art({ game, big }: { game: Game; big?: boolean }) {
  const customCover = game.thumbnailUrl || (game.screenshots && game.screenshots.length > 0 ? game.screenshots[0] : null);
  const standardImg = img(game.id);
  // If img returns hero fallback because the game is custom/indie or untracked, generate unique procedural art
  const isFallback = standardImg.includes('hero.webp') && game.id !== 'hero';
  const src = customCover || (isFallback ? getIndieSvg(game.title, game.emoji, game.id) : standardImg);

  return (
    <div className={'art' + (big ? ' big' : '')} style={{ background: game.bg }}>
      <img src={src} alt={game.title} draggable={false} />
    </div>
  );
}
