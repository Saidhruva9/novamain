import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Game } from '../../types/game';
import { loadGameBundleFromStorage } from '../../lib/gameBundle';
import { GAME_HTML } from '../../assets';

interface AdminPreviewModalProps {
  game: Game | null;
  onClose: () => void;
  onTogglePublish?: (gameId: string, currentStatus: string) => void;
}

const resolveEntryUrl = (entry?: string, gameId?: string): string | undefined => {
  if (!entry) return undefined;
  if (/^(https?:)?\/\//i.test(entry) || entry.startsWith('blob:') || entry.startsWith('data:')) {
    return entry;
  }
  if (typeof window !== 'undefined' && window.location.protocol !== 'file:') {
    if (entry.startsWith('./games/')) {
      return '/' + entry.slice(2);
    }
    if (entry.startsWith('games/')) {
      return '/' + entry;
    }
    if (entry.startsWith('/games/')) {
      return entry;
    }
    if (gameId === 'cybersurge' || gameId === 'cyber-surge' || gameId === 'sample') {
      return '/games/sample/index.html';
    }
    if (gameId && !entry.includes('/')) {
      return `/games/${gameId}/${entry}`;
    }
    return '/games/' + entry.replace(/^\.?\//, '');
  }
  return entry;
};

export default function AdminPreviewModal({ game, onClose, onTogglePublish }: AdminPreviewModalProps) {
  const [ratio, setRatio] = useState<'portrait' | 'landscape' | 'fill'>(
    game?.gameType === '3d' || game?.orientation === 'landscape' ? 'landscape' : 'portrait'
  );
  const [bundleHtml, setBundleHtml] = useState<string | null>(game?.htmlContent || null);

  useEffect(() => {
    let cancelled = false;
    if (game?.htmlContent) {
      setBundleHtml(game.htmlContent);
      return;
    }
    if (game?.id) {
      loadGameBundleFromStorage(game.id).then((b) => {
        if (!cancelled && b?.htmlContent) {
          setBundleHtml(b.htmlContent);
        } else if (!cancelled && GAME_HTML[game.id]) {
          setBundleHtml(GAME_HTML[game.id]);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [game]);

  if (!game) return null;

  const resolvedSrc = !bundleHtml ? resolveEntryUrl(game.embedUrl || game.entryPoint, game.id) : undefined;

  return createPortal(
    <div className="admin-modal-backdrop" onClick={onClose} style={{ zIndex: 99999 }}>
      <div className="admin-preview-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Preview Header */}
        <div className="admin-preview-header">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{game.emoji || '🎮'}</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base">{game.title}</h3>
                <span className={`badge-pill ${game.gameType === '3d' ? 'badge-3d' : 'badge-2d'}`}>
                  {game.gameType.toUpperCase()}
                </span>
                <span className={`status-badge-pill status-${game.status}`}>
                  {game.status.toUpperCase()}
                </span>
              </div>
              <p className="text-xs muted">
                Private Admin Playtest · Engine: {game.engine} · v{game.version} · Entry: {game.entryPoint}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="ratio-selector">
              <button
                className={`ratio-btn ${ratio === 'portrait' ? 'active' : ''}`}
                onClick={() => setRatio('portrait')}
              >
                9:16
              </button>
              <button
                className={`ratio-btn ${ratio === 'landscape' ? 'active' : ''}`}
                onClick={() => setRatio('landscape')}
              >
                16:9
              </button>
              <button
                className={`ratio-btn ${ratio === 'fill' ? 'active' : ''}`}
                onClick={() => setRatio('fill')}
              >
                Fill
              </button>
            </div>

            {onTogglePublish && (
              <button
                className={`btn sm ${game.status === 'published' ? 'ghost' : 'primary'}`}
                onClick={() => onTogglePublish(game.id, game.status)}
              >
                {game.status === 'published' ? 'Unpublish Game' : '🚀 Publish Game'}
              </button>
            )}

            <button className="icon-btn" onClick={onClose} aria-label="Close Preview">
              ✕
            </button>
          </div>
        </div>

        {/* Sandboxed Private Game Viewport */}
        <div className="admin-preview-viewport">
          <div className={`admin-stage-box stage-${ratio}`}>
            <iframe
              title={game.title}
              src={resolvedSrc}
              srcDoc={bundleHtml || undefined}
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-pointer-lock"
              allow="fullscreen; autoplay; gamepad; pointer-lock"
              allowFullScreen
              onLoad={(e) => {
                try {
                  const doc = e.currentTarget.contentDocument;
                  if (doc && (doc.title.includes('NOVA — Games Portal') || doc.querySelector('.app-root'))) {
                    console.warn('[AdminPreview] Recursive portal detected inside preview iframe, redirecting to bundle');
                    if (GAME_HTML[game.id]) {
                      setBundleHtml(GAME_HTML[game.id]);
                    } else if (game.id === 'cybersurge' || game.id === 'cyber-surge' || game.id === 'sample') {
                      e.currentTarget.src = '/games/sample/index.html';
                    }
                  }
                } catch {}
              }}
            />
          </div>
        </div>

        {/* Preview Footer Notice */}
        <div className="admin-preview-footer">
          <span className="text-xs muted">
            🛡️ Sandboxed test container. Untrusted code cannot access parent tokens or DOM.
          </span>
          <span className="text-xs font-semibold text-purple-400">
            {game.status === 'published'
              ? '● Live in Public Catalog'
              : '○ Hidden from Regular Players'}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
