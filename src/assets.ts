// Images are imported so Vite bundles/serves them cleanly
const imgs = import.meta.glob('./assets/images/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

export const img = (name: string): string => {
  if (imgs[`./assets/images/${name}.webp`]) {
    return imgs[`./assets/images/${name}.webp`];
  }
  // Fallback to base name if 3d suffix (e.g. ledge-runner-3d -> ledge-runner)
  const baseName = name.replace('-3d', '');
  if (imgs[`./assets/images/${baseName}.webp`]) {
    return imgs[`./assets/images/${baseName}.webp`];
  }
  return imgs['./assets/images/hero.webp'] ?? '';
};

// Fallback HTML cache for legacy or inlined draft games
const games = import.meta.glob('./games/*/index.html', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>;
export const GAME_HTML: Record<string, string> = Object.fromEntries(
  Object.entries(games).map(([k, v]) => [k.split('/').slice(-2, -1)[0], v])
);
