import JSZip from 'jszip';
import { GameEngine } from '../types/game';

export interface ProcessedBundle {
  entryPoint: string;
  files: string[];
  playableUrl: string;
  htmlContent: string;
  detectedEngine?: GameEngine;
  detectedTitle?: string;
  detectedCoverUrl?: string;
}

/**
 * Resize and compress a cover image file into a lightweight data URL (max 960x540).
 */
export async function processCoverImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|svg)$/i.test(file.name)) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, GIF, or SVG).');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Cover image must be under 10 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read cover image.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 960;
      const maxH = 540;
      const scale = Math.min(1, maxW / img.width, maxH / img.height);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const webp = canvas.toDataURL('image/webp', 0.85);
      resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

// MIME type resolver
function getMimeType(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'html':
    case 'htm':
      return 'text/html';
    case 'js':
    case 'mjs':
      return 'application/javascript';
    case 'css':
      return 'text/css';
    case 'json':
      return 'application/json';
    case 'wasm':
      return 'application/wasm';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'gif':
      return 'image/gif';
    case 'svg':
      return 'image/svg+xml';
    case 'mp3':
      return 'audio/mpeg';
    case 'wav':
      return 'audio/wav';
    case 'ogg':
      return 'audio/ogg';
    case 'pck':
    case 'data':
      return 'application/octet-stream';
    default:
      return 'application/octet-stream';
  }
}

// In-memory active blob URLs map to prevent garbage collection during play session
const activeBlobRegistry: Map<string, string> = new Map();

/**
 * Process any uploaded ZIP game archive (HTML5, Phaser, Three.js, Godot Web, Unity WebGL)
 * Unpacks the bundle into an in-memory virtual filesystem and generates a playable URL.
 */
export async function processZipPackage(file: File): Promise<ProcessedBundle> {
  const zip = new JSZip();
  const zipData = await zip.loadAsync(file);
  const fileNames: string[] = [];

  // 1. Collect all non-directory files
  zipData.forEach((relPath, entry) => {
    if (!entry.dir) fileNames.push(relPath);
  });

  if (fileNames.length === 0) {
    throw new Error('ZIP archive is empty.');
  }

  // 2. Locate entry point HTML file
  const entryCandidate = fileNames.find(
    (f) =>
      f.toLowerCase() === 'index.html' ||
      f.toLowerCase().endsWith('/index.html') ||
      f.toLowerCase().endsWith('.html')
  );

  if (!entryCandidate) {
    throw new Error('Could not find index.html or any HTML entry file in the ZIP archive.');
  }

  const entryDir = entryCandidate.includes('/')
    ? entryCandidate.substring(0, entryCandidate.lastIndexOf('/') + 1)
    : '';

  // Helper to locate any referenced file in the archive
  const findZipEntry = (target: string): { file: JSZip.JSZipObject; path: string } | null => {
    if (!target || typeof target !== 'string') return null;
    const clean = target.split('?')[0].split('#')[0].replace(/^\.\//, '').replace(/^\//, '');

    // 1. Check relative to entry point directory
    if (entryDir && zipData.file(entryDir + clean)) {
      return { file: zipData.file(entryDir + clean)!, path: entryDir + clean };
    }
    // 2. Direct match as written
    if (zipData.file(clean)) {
      return { file: zipData.file(clean)!, path: clean };
    }
    // 3. Search among fileNames by suffix or filename
    const match = fileNames.find(
      (f) => f === clean || f.endsWith('/' + clean) || f.split('/').pop() === clean
    );
    if (match && zipData.file(match)) {
      return { file: zipData.file(match)!, path: match };
    }
    return null;
  };

  // Detect engine hints from file names
  let detectedEngine: GameEngine = 'canvas';
  const namesStr = fileNames.join(' ').toLowerCase();
  if (namesStr.includes('unity') || namesStr.includes('framework.js') || namesStr.includes('.data')) {
    detectedEngine = 'unity';
  } else if (namesStr.includes('godot') || namesStr.includes('.pck')) {
    detectedEngine = 'godot';
  } else if (namesStr.includes('phaser')) {
    detectedEngine = 'phaser';
  } else if (namesStr.includes('three')) {
    detectedEngine = 'threejs';
  } else if (namesStr.includes('babylon')) {
    detectedEngine = 'babylon';
  } else if (namesStr.includes('playcanvas')) {
    detectedEngine = 'playcanvas';
  }

  // 3. Extract each asset into a permanent Data URL (or Blob URL fallback) & register virtual paths
  const virtualMap: Record<string, string> = {};

  for (const f of fileNames) {
    const zipEntry = zipData.file(f);
    if (!zipEntry) continue;
    let url: string;
    try {
      // Use permanent Base64 Data URLs so assets NEVER expire across reloads/sessions
      const base64 = await zipEntry.async('base64');
      url = `data:${getMimeType(f)};base64,${base64}`;
    } catch {
      const blob = await zipEntry.async('blob');
      const typedBlob = new Blob([blob], { type: getMimeType(f) });
      url = URL.createObjectURL(typedBlob);
    }

    const registerKey = (k: string) => {
      virtualMap[k] = url;
      virtualMap['./' + k] = url;
      virtualMap['/' + k] = url;
    };

    registerKey(f);
    if (entryDir && f.startsWith(entryDir)) {
      const rel = f.slice(entryDir.length);
      registerKey(rel);
    }
    const baseName = f.split('/').pop();
    if (baseName && !virtualMap[baseName]) {
      virtualMap[baseName] = url;
    }

    activeBlobRegistry.set(f, url);
  }

  // 4. Read the entry HTML content
  const entryZipFile = zipData.file(entryCandidate);
  if (!entryZipFile) {
    throw new Error('Failed to read entry point: ' + entryCandidate);
  }

  let htmlText = await entryZipFile.async('text');

  // Detect clean game title from <title> if present
  let detectedTitle: string | undefined = undefined;
  const titleMatch = htmlText.match(/<title[^>]*>(.*?)<\/title>/i);
  if (titleMatch && titleMatch[1]) {
    const rawTitle = titleMatch[1].trim();
    // Clean up title suffixes like " | Arcade Game" or " - Play Online"
    detectedTitle = rawTitle.split(/[|•–—\-]/)[0].trim() || rawTitle;
  }

  // 5. INLINE STYLESHEETS: Replace <link rel="stylesheet" href="..."> with inline <style>
  const linkRegex = /<link\b(?=[^>]*\b(?:rel=["']stylesheet["']|href=["'][^"']+\.css["']))[^>]*>/gi;
  const linkMatches = Array.from(htmlText.matchAll(linkRegex));
  for (const match of linkMatches) {
    const fullTag = match[0];
    const hrefMatch = fullTag.match(/href=["']([^"']+)["']/i);
    if (!hrefMatch) continue;
    const href = hrefMatch[1];
    if (/^(https?:)?\/\//i.test(href) || href.startsWith('data:') || href.startsWith('blob:')) continue;

    const found = findZipEntry(href);
    if (found) {
      let cssText = await found.file.async('text');
      // Resolve url(...) in CSS
      cssText = cssText.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (sub, _q, rawUrl) => {
        if (/^(https?:)?\/\//i.test(rawUrl) || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
          return sub;
        }
        const imgFound = findZipEntry(rawUrl);
        if (imgFound && virtualMap[imgFound.path]) {
          return `url("${virtualMap[imgFound.path]}")`;
        }
        return sub;
      });
      htmlText = htmlText.replace(fullTag, `<style data-source="${href}">\n${cssText}\n</style>`);
    }
  }

  // 6. INLINE SCRIPTS: Replace <script src="..."> with inline <script>
  const scriptRegex = /<script\b(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>(?:[\s\S]*?<\/script>|\s*)/gi;
  const scriptMatches = Array.from(htmlText.matchAll(scriptRegex));
  for (const match of scriptMatches) {
    const fullTag = match[0];
    const src = match[1];
    if (/^(https?:)?\/\//i.test(src) || src.startsWith('data:') || src.startsWith('blob:')) continue;

    const found = findZipEntry(src);
    if (found) {
      const jsText = await found.file.async('text');
      htmlText = htmlText.replace(fullTag, `<script data-source="${src}">\n${jsText}\n</script>`);
    }
  }

  // 7. INLINE IMAGES: Replace <img src="..."> with virtual/data URLs
  htmlText = htmlText.replace(/<img\b([^>]*\bsrc=["']([^"']+)["'][^>]*)>/gi, (tag, _attrs, src) => {
    if (/^(https?:)?\/\//i.test(src) || src.startsWith('data:') || src.startsWith('blob:')) return tag;
    const found = findZipEntry(src);
    if (found && virtualMap[found.path]) {
      return tag.replace(`src="${src}"`, `src="${virtualMap[found.path]}"`).replace(`src='${src}'`, `src='${virtualMap[found.path]}'`);
    }
    return tag;
  });

  // 8. Inject Virtual Asset Loader Interceptor and Lifecycle Guarantor into HTML head
  const interceptorScript = `
    <script>
      (function() {
        const fileMap = ${JSON.stringify(virtualMap)};
        const resolveUrl = function(raw) {
          if (!raw || typeof raw !== 'string') return raw;
          if (fileMap[raw]) return fileMap[raw];
          const clean = raw.replace(/^(\\.\\/|\\/)/, '');
          if (fileMap[clean]) return fileMap[clean];
          const base = clean.split('/').pop();
          if (base && fileMap[base]) return fileMap[base];
          return raw;
        };

        const origFetch = window.fetch;
        window.fetch = function(input, init) {
          if (typeof input === 'string') {
            return origFetch(resolveUrl(input), init);
          } else if (input && input.url) {
            const newUrl = resolveUrl(input.url);
            return origFetch(new Request(newUrl, input), init);
          }
          return origFetch(input, init);
        };

        const origOpen = XMLHttpRequest.prototype.open;
        XMLHttpRequest.prototype.open = function(method, url, ...args) {
          return origOpen.call(this, method, resolveUrl(url), ...args);
        };

        // Fix dynamic element creation (scripts, images, audio)
        const origCreate = document.createElement;
        document.createElement = function(tagName, ...args) {
          const el = origCreate.call(document, tagName, ...args);
          if (tagName && /^(script|img|audio|source)$/i.test(tagName)) {
            const origSetAttr = el.setAttribute;
            el.setAttribute = function(name, val) {
              if (name === 'src' || name === 'href') val = resolveUrl(val);
              return origSetAttr.call(this, name, val);
            };
          }
          return el;
        };

        // Intercept addEventListener so DOMContentLoaded & load listeners ALWAYS run even if attached after completion
        const origAddEvent = window.addEventListener;
        window.addEventListener = function(type, listener, options) {
          if ((type === 'DOMContentLoaded' || type === 'load') &&
              (document.readyState === 'complete' || (type === 'DOMContentLoaded' && document.readyState === 'interactive'))) {
            setTimeout(function() {
              try {
                if (typeof listener === 'function') {
                  listener.call(window, new Event(type));
                } else if (listener && typeof listener.handleEvent === 'function') {
                  listener.handleEvent(new Event(type));
                }
              } catch (e) {
                console.warn('[NOVA Bridge] Deferred event execution:', e);
              }
            }, 15);
          }
          return origAddEvent.call(this, type, listener, options);
        };

        // Auto-bridge: Intercept localStorage score writes so any custom or uploaded game automatically posts scores
        try {
          const origSetItem = Storage.prototype.setItem;
          Storage.prototype.setItem = function(key, val) {
            origSetItem.call(this, key, val);
            if (/score|high|points|best|wave|kill/i.test(key)) {
              const num = Number(val);
              if (Number.isFinite(num) && num > 0) {
                try {
                  if (window.parent && window.parent !== window) {
                    window.parent.postMessage({ type: 'nova-score', score: num }, '*');
                    window.parent.postMessage({
                      channel: 'nova:game-bridge',
                      version: '1.0.0',
                      type: 'SCORE_UPDATED',
                      payload: { score: num }
                    }, '*');
                  }
                } catch (err) {}
              }
            }
          };
        } catch (e) {}

        // Guarantee lifecycle triggers
        setTimeout(function() {
          try {
            window.dispatchEvent(new Event('DOMContentLoaded'));
            window.dispatchEvent(new Event('load'));
          } catch(e) {}
        }, 30);
        setTimeout(function() {
          try {
            window.dispatchEvent(new Event('DOMContentLoaded'));
            window.dispatchEvent(new Event('load'));
          } catch(e) {}
        }, 150);
      })();
    </script>
  `;

  if (htmlText.includes('<head>')) {
    htmlText = htmlText.replace('<head>', '<head>' + interceptorScript);
  } else {
    htmlText = interceptorScript + htmlText;
  }

  // 9. Auto-detect cover art inside ZIP (cover.webp / cover.png / cover.jpg / thumbnail.*)
  let detectedCoverUrl: string | undefined;
  const coverCandidate = fileNames.find((f) => {
    const lower = f.toLowerCase();
    const rel = entryDir && lower.startsWith(entryDir.toLowerCase()) ? lower.slice(entryDir.length) : lower;
    return /^(cover|thumbnail|poster|banner)\.(webp|png|jpe?g)$/.test(rel) || /(^|\/)(cover|thumbnail)\.(webp|png|jpe?g)$/.test(lower);
  });
  if (coverCandidate) {
    const coverEntry = zipData.file(coverCandidate);
    if (coverEntry) {
      try {
        const base64 = await coverEntry.async('base64');
        detectedCoverUrl = `data:${getMimeType(coverCandidate)};base64,${base64}`;
      } catch {
        // Non-fatal if cover extraction fails
      }
    }
  }

  // 10. Create the primary playable Blob URL for the entry point
  const finalBlob = new Blob([htmlText], { type: 'text/html' });
  const playableUrl = URL.createObjectURL(finalBlob);

  return {
    entryPoint: entryCandidate,
    files: fileNames,
    playableUrl,
    htmlContent: htmlText,
    detectedEngine,
    detectedTitle,
    detectedCoverUrl,
  };
}

/**
 * Process a standalone HTML game file
 */
export async function processHtmlFile(file: File): Promise<ProcessedBundle> {
  const text = await file.text();
  const blob = new Blob([text], { type: 'text/html' });
  const playableUrl = URL.createObjectURL(blob);

  let detectedEngine: GameEngine = 'canvas';
  const lower = text.toLowerCase();
  if (lower.includes('three.js') || lower.includes('threejs') || lower.includes('webglrenderer')) {
    detectedEngine = 'threejs';
  } else if (lower.includes('phaser')) {
    detectedEngine = 'phaser';
  } else if (lower.includes('babylon')) {
    detectedEngine = 'babylon';
  }

  return {
    entryPoint: file.name,
    files: [file.name],
    playableUrl,
    htmlContent: text,
    detectedEngine,
  };
}

/**
 * Lightweight IndexedDB persistent storage for uploaded game files & bundles
 * Allows storing 100MB+ games offline without exceeding localStorage limits.
 */
const DB_NAME = 'nova_games_storage';
const STORE_NAME = 'game_bundles';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported'));
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'gameId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveGameBundleToStorage(
  gameId: string,
  bundle: { htmlContent?: string; embedUrl?: string; entryPoint?: string; packageZipName?: string }
): Promise<void> {
  const aliases = new Set<string>([gameId]);
  if (gameId.includes('-')) aliases.add(gameId.replace(/-/g, ''));
  if (gameId === 'cyber-surge' || gameId === 'cybersurge' || gameId === 'sample') {
    aliases.add('cyber-surge');
    aliases.add('cybersurge');
    aliases.add('sample');
  }

  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const id of aliases) {
      store.put({ gameId: id, ...bundle, updatedAt: Date.now() });
    }
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = reject;
    });
  } catch {
    // Fallback to localStorage if IndexedDB is unavailable
    try {
      if (bundle.htmlContent && bundle.htmlContent.length < 2000000) {
        for (const id of aliases) {
          localStorage.setItem(`nova.bundle.${id}`, JSON.stringify(bundle));
        }
      }
    } catch {
      /* ignore */
    }
  }
}

export async function loadGameBundleFromStorage(
  gameId: string
): Promise<{ htmlContent?: string; embedUrl?: string; entryPoint?: string } | null> {
  const candidates = [
    gameId,
    gameId.replace(/-/g, ''),
    gameId === 'cybersurge' ? 'cyber-surge' : '',
    gameId === 'cyber-surge' ? 'sample' : '',
    gameId === 'sample' ? 'cyber-surge' : '',
  ].filter(Boolean);

  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);

    for (const id of candidates) {
      const req = store.get(id);
      const result = await new Promise<any>((resolve, reject) => {
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (result) return result;
    }
  } catch {
    // Fallback check localStorage
    try {
      for (const id of candidates) {
        const raw = localStorage.getItem(`nova.bundle.${id}`);
        if (raw) return JSON.parse(raw);
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

/**
 * Built-in ready-to-run Starter Game Templates for all major engines
 */
export function getStarterTemplate(engine: GameEngine, title: string): string {
  const safeTitle = title || 'Nova Game';

  if (engine === 'phaser') {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} (Phaser 3)</title>
  <style>
    body { margin: 0; background: #070814; overflow: hidden; display: flex; justify-content: center; align-items: center; height: 100vh; font-family: sans-serif; }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/phaser@3.60.0/dist/phaser.min.js"></script>
</head>
<body>
  <div id="game-container"></div>
  <script>
    class NovaGameScene extends Phaser.Scene {
      constructor() { super('NovaGame'); }
      create() {
        this.score = 0;
        this.add.text(20, 20, '${safeTitle} (Phaser 3)', { fontSize: '20px', fill: '#c084fc', fontStyle: 'bold' });
        this.scoreText = this.add.text(20, 50, 'Score: 0', { fontSize: '18px', fill: '#38bdf8' });
        this.player = this.add.rectangle(400, 500, 40, 40, 0x7c3aed);
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);
        this.stars = this.physics.add.group();
        for (let i = 0; i < 8; i++) {
          const star = this.add.circle(Phaser.Math.Between(50, 750), Phaser.Math.Between(50, 300), 12, 0xfacc15);
          this.physics.add.existing(star);
          star.body.setVelocity(Phaser.Math.Between(-100, 100), Phaser.Math.Between(60, 120));
          star.body.setBounce(1, 1).setCollideWorldBounds(true);
          this.stars.add(star);
        }
        this.physics.add.overlap(this.player, this.stars, (p, s) => {
          s.destroy();
          this.score += 50;
          this.scoreText.setText('Score: ' + this.score);
          if (this.stars.countActive() === 0) {
            this.add.text(400, 300, 'VICTORY!', { fontSize: '36px', fill: '#10b981' }).setOrigin(0.5);
          }
        });
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.on('pointermove', (p) => { this.player.x = p.x; });
      }
      update() {
        if (this.cursors.left.isDown) this.player.body.setVelocityX(-250);
        else if (this.cursors.right.isDown) this.player.body.setVelocityX(250);
        else this.player.body.setVelocityX(0);
      }
    }
    new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: 800,
      height: 600,
      backgroundColor: '#0c0d24',
      physics: { default: 'arcade', arcade: { gravity: { y: 0 } } },
      scene: NovaGameScene
    });
  </script>
</body>
</html>`;
  }

  if (engine === 'threejs') {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle} (Three.js 3D)</title>
  <style>
    body { margin: 0; background: #050614; overflow: hidden; font-family: sans-serif; }
    #ui { position: absolute; top: 16px; left: 16px; color: #fff; z-index: 10; }
    h1 { margin: 0; font-size: 20px; color: #38bdf8; }
    p { margin: 4px 0 0; font-size: 13px; color: #94a3b8; }
  </style>
  <script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>
</head>
<body>
  <div id="ui">
    <h1>${safeTitle}</h1>
    <p>Move mouse / arrows to steer in 3D WebGL</p>
    <p id="score" style="color: #a78bfa; font-weight: bold; font-size: 16px;">Score: 0</p>
  </div>
  <script>
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050614, 0.03);
    const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 3, 7);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    document.body.appendChild(renderer.domElement);

    const ambLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambLight);
    const dirLight = new THREE.DirectionalLight(0x7c3aed, 2);
    dirLight.position.set(5, 10, 7);
    scene.add(dirLight);

    // Player Cube
    const playerGeo = new THREE.BoxGeometry(1, 1, 1);
    const playerMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.3, metalness: 0.8 });
    const player = new THREE.Mesh(playerGeo, playerMat);
    scene.add(player);

    // Obstacles
    const obstacles = [];
    for (let i = 0; i < 20; i++) {
      const geo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
      const mat = new THREE.MeshStandardMaterial({ color: 0xa855f7 });
      const obs = new THREE.Mesh(geo, mat);
      obs.position.set((Math.random() - 0.5) * 12, 0, -i * 5 - 10);
      scene.add(obs);
      obstacles.push(obs);
    }

    let targetX = 0;
    let score = 0;
    window.addEventListener('mousemove', (e) => {
      targetX = ((e.clientX / window.innerWidth) - 0.5) * 8;
    });

    function animate() {
      requestAnimationFrame(animate);
      player.position.x += (targetX - player.position.x) * 0.1;
      player.rotation.x += 0.02;
      player.rotation.y += 0.03;

      score++;
      document.getElementById('score').innerText = 'Score: ' + Math.floor(score / 5);

      obstacles.forEach(o => {
        o.position.z += 0.18;
        o.rotation.y += 0.02;
        if (o.position.z > 6) {
          o.position.z = -80;
          o.position.x = (Math.random() - 0.5) * 12;
        }
      });

      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  </script>
</body>
</html>`;
  }

  // Default: HTML5 Canvas 2D Retro Cyber Arcade
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: #090915;
      color: #fff;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
    }
    #hud {
      display: flex;
      justify-content: space-between;
      width: 100%;
      max-width: 600px;
      padding: 10px 16px;
      font-weight: 700;
      font-size: 14px;
      color: #a78bfa;
    }
    canvas {
      background: #141530;
      border: 2px solid #242552;
      border-radius: 12px;
      box-shadow: 0 0 30px rgba(124, 58, 237, 0.25);
      touch-action: none;
      max-width: 95vw;
      max-height: 80vh;
    }
  </style>
</head>
<body>
  <div id="hud">
    <span>${safeTitle}</span>
    <span id="score">SCORE: 0</span>
  </div>
  <canvas id="c" width="480" height="640"></canvas>
  <script>
    const canvas = document.getElementById('c');
    const ctx = canvas.getContext('2d');
    const scoreEl = document.getElementById('score');

    let score = 0;
    let gameOver = false;
    let paddle = { x: 200, y: 580, w: 90, h: 14, vx: 0 };
    let ball = { x: 240, y: 300, r: 9, vx: 4, vy: -5 };
    let particles = [];

    function update() {
      if (gameOver) return;
      ball.x += ball.vx;
      ball.y += ball.vy;

      // Wall collisions
      if (ball.x - ball.r < 0 || ball.x + ball.r > canvas.width) {
        ball.vx = -ball.vx;
        addParticles(ball.x, ball.y, '#38bdf8');
      }
      if (ball.y - ball.r < 0) {
        ball.vy = -ball.vy;
        addParticles(ball.x, ball.y, '#c084fc');
      }

      // Paddle collision
      if (
        ball.y + ball.r >= paddle.y &&
        ball.y - ball.r <= paddle.y + paddle.h &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.w
      ) {
        ball.vy = -Math.abs(ball.vy) * 1.02;
        const offset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
        ball.vx = offset * 6;
        score += 10;
        scoreEl.innerText = 'SCORE: ' + score;
        addParticles(ball.x, ball.y, '#10b981');
      }

      // Ball missed floor
      if (ball.y > canvas.height) {
        gameOver = true;
      }

      // Update particles
      particles.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.02;
        if (p.alpha <= 0) particles.splice(idx, 1);
      });
    }

    function addParticles(x, y, color) {
      for (let i = 0; i < 8; i++) {
        particles.push({
          x, y,
          vx: (Math.random() - 0.5) * 5,
          vy: (Math.random() - 0.5) * 5,
          color,
          alpha: 1
        });
      }
    }

    function draw() {
      ctx.fillStyle = '#0f1026';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw grid lines
      ctx.strokeStyle = '#1b1c3d';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }

      // Draw Paddle
      ctx.fillStyle = '#7c3aed';
      ctx.shadowColor = '#a78bfa';
      ctx.shadowBlur = 12;
      ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);

      // Draw Ball
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 15;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Draw Particles
      particles.forEach(p => {
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 3, 3);
      });
      ctx.globalAlpha = 1;

      if (gameOver) {
        ctx.fillStyle = 'rgba(9, 9, 21, 0.85)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 20);
        ctx.fillStyle = '#fff';
        ctx.font = '16px sans-serif';
        ctx.fillText('Tap or Click to Restart', canvas.width / 2, canvas.height / 2 + 20);
      }
    }

    function loop() {
      update();
      draw();
      requestAnimationFrame(loop);
    }
    loop();

    // Mouse & Touch Controls
    function handleMove(clientX) {
      const rect = canvas.getBoundingClientRect();
      const scale = canvas.width / rect.width;
      const x = (clientX - rect.left) * scale;
      paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, x - paddle.w / 2));
    }
    window.addEventListener('mousemove', (e) => handleMove(e.clientX));
    window.addEventListener('touchmove', (e) => {
      if (e.touches[0]) handleMove(e.touches[0].clientX);
    }, { passive: true });

    function restart() {
      if (gameOver) {
        gameOver = false;
        score = 0;
        scoreEl.innerText = 'SCORE: 0';
        ball.x = 240; ball.y = 300;
        ball.vx = 4; ball.vy = -5;
      }
    }
    window.addEventListener('click', restart);
  </script>
</body>
</html>`;
}
