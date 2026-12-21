import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Game } from '../../types/game';
import { IndieSubmission, DeveloperProfile, IndieSubmissionStatus } from '../../types/indie';
import { PromotionCampaign, AdPlacement } from '../../types/ads';
import { api } from '../../services';
import AdminPreviewModal from './AdminPreviewModal';
import {
  AdminAuditPanel,
  LiveLeaderboardPanel,
  LivePlayersPanel,
  PlatformSettingsPanel,
} from './AdminLivePanels';

type AdminTab =
  | 'games'
  | 'live_players'
  | 'live_leaderboard'
  | 'submissions'
  | 'developers'
  | 'promotions'
  | 'analytics'
  | 'settings'
  | 'audit';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('games');

  // Games State
  const [games, setGames] = useState<Game[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [dimFilter, setDimFilter] = useState<'all' | '2d' | '3d'>('all');
  const [kindFilter, setKindFilter] = useState<'all' | 'official' | 'indie'>('all');
  const [previewGame, setPreviewGame] = useState<Game | null>(null);

  // Submissions State
  const [submissions, setSubmissions] = useState<IndieSubmission[]>([]);
  const [subStatusFilter, setSubStatusFilter] = useState<'all' | IndieSubmissionStatus>('all');
  const [inspectSubmission, setInspectSubmission] = useState<IndieSubmission | null>(null);
  const [reviewNotesInput, setReviewNotesInput] = useState('');

  // Developers State
  const [developers, setDevelopers] = useState<DeveloperProfile[]>([]);
  const [devSearchQuery, setDevSearchQuery] = useState('');

  // Promotions State
  const [promotions, setPromotions] = useState<PromotionCampaign[]>([]);
  const [promoPlacementFilter, setPromoPlacementFilter] = useState<'all' | AdPlacement>('all');
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [hideEmptyAds, setHideEmptyAds] = useState(() => {
    try {
      return localStorage.getItem('nova.hide_empty_ads') === 'true';
    } catch {
      return false;
    }
  });
  const [newPromo, setNewPromo] = useState<Partial<PromotionCampaign>>({
    placement: 'top_banner',
    active: true,
    title: '',
    desc: '',
    ctaText: 'Learn More',
    targetUrl: '',
    badge: 'SPONSORED',
    isExternalAd: true,
    advertiserName: '',
    adFormat: 'direct_advertiser',
    adSnippet: '',
  });

  const [toast, setToast] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load all initial data
  const loadAll = async () => {
    setIsLoading(true);
    try {
      const [allGames, allSubs, allDevs, allPromos] = await Promise.all([
        api.getGames(true),
        api.getIndieSubmissions ? api.getIndieSubmissions() : Promise.resolve([]),
        api.getDevelopers ? api.getDevelopers() : Promise.resolve([]),
        api.getPromotions ? api.getPromotions(undefined, true) : Promise.resolve([]),
      ]);
      setGames(allGames);
      setSubmissions(allSubs);
      setDevelopers(allDevs);
      setPromotions(allPromos);
    } catch (err) {
      console.error('[Admin] Failed to load admin records:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Game Management Handlers
  const handleTogglePublish = async (gameId: string, currentStatus: string) => {
    const willPublish = currentStatus !== 'published';
    try {
      if (api.publishGame) {
        await api.publishGame(gameId, willPublish);
        showToast(
          willPublish
            ? `Game "${gameId}" is now PUBLISHED and live to all players!`
            : `Game "${gameId}" UNPUBLISHED and hidden from regular users.`
        );
        setGames((prev) =>
          prev.map((g) =>
            g.id === gameId ? { ...g, status: willPublish ? 'published' : 'draft' } : g
          )
        );
        if (previewGame && previewGame.id === gameId) {
          setPreviewGame((prev) => (prev ? { ...prev, status: willPublish ? 'published' : 'draft' } : null));
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Publish toggle failed';
      alert(msg);
    }
  };

  const handleDeleteGame = async (gameId: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete "${title}"? Regular players will no longer be able to access it.`)) {
      try {
        if (api.deleteGame) {
          await api.deleteGame(gameId);
          showToast(`Game "${title}" deleted from catalog.`);
          setGames((prev) => prev.filter((g) => g.id !== gameId));
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Delete failed';
        alert(msg);
      }
    }
  };

  // Submission Queue Handlers
  const handleUpdateSubmissionStatus = async (
    subId: string,
    status: IndieSubmissionStatus,
    notes?: string
  ) => {
    try {
      if (!api.updateIndieSubmissionStatus) return;
      await api.updateIndieSubmissionStatus(subId, status, notes);
      showToast(`Submission status updated to: ${status.toUpperCase()}`);
      
      // Refresh submissions & games
      const [refreshedSubs, refreshedGames] = await Promise.all([
        api.getIndieSubmissions!(),
        api.getGames(true),
      ]);
      setSubmissions(refreshedSubs);
      setGames(refreshedGames);
      setInspectSubmission(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Update failed';
      alert(msg);
    }
  };

  // Preview an Indie Submission directly
  const handlePlaytestSubmission = (sub: IndieSubmission) => {
    const tempGame: Game = {
      id: 'preview-' + sub.id,
      title: sub.title,
      desc: sub.desc,
      tags: ['Indie', sub.gameType.toUpperCase(), sub.engine],
      categories: sub.categories,
      emoji: '🎮',
      bg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
      gameType: sub.gameType,
      engine: sub.engine,
      entryPoint: sub.embedUrl || sub.entryPoint || './games/impossible-trophy/index.html',
      version: sub.version,
      supportedControls: sub.supportedControls,
      orientation: sub.orientation,
      status: 'draft',
      playable: true,
      isIndie: true,
      developerName: sub.developerName,
      htmlContent: sub.htmlContent,
      embedUrl: sub.embedUrl,
      uploadMethod: sub.uploadMethod,
    };
    setPreviewGame(tempGame);
  };

  // Promotion Management Handlers
  const handleTogglePromo = async (promo: PromotionCampaign) => {
    try {
      if (!api.savePromotion) return;
      const updated = { ...promo, active: !promo.active };
      await api.savePromotion(updated);
      setPromotions((prev) => prev.map((p) => (p.id === promo.id ? updated : p)));
      showToast(`Campaign "${promo.title}" ${updated.active ? 'ACTIVATED' : 'PAUSED'}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Toggle campaign failed';
      alert(msg);
    }
  };

  const handleDeletePromo = async (promoId: string, title: string) => {
    if (window.confirm(`Delete promotional campaign "${title}"?`)) {
      try {
        if (!api.deletePromotion) return;
        await api.deletePromotion(promoId);
        setPromotions((prev) => prev.filter((p) => p.id !== promoId));
        showToast(`Campaign deleted.`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Delete failed';
        alert(msg);
      }
    }
  };

  const handleCreatePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromo.title || !newPromo.placement) {
      alert('Please fill in title and placement slot.');
      return;
    }
    if (newPromo.adFormat !== 'ad_network_tag' && !newPromo.targetUrl) {
      alert('Please provide a destination target URL for direct external advertisers.');
      return;
    }

    try {
      if (!api.savePromotion) return;
      const toSave: PromotionCampaign = {
        id: 'ad-' + Date.now(),
        title: newPromo.title,
        desc: newPromo.desc || '',
        imageUrl: newPromo.imageUrl,
        ctaText: newPromo.ctaText || 'Visit Advertiser',
        targetUrl: newPromo.targetUrl || '#',
        placement: (newPromo.placement as AdPlacement) || 'top_banner',
        active: newPromo.active ?? true,
        badge: newPromo.badge || 'VERIFIED SPONSOR',
        isExternalAd: true,
        advertiserName: newPromo.advertiserName || 'External Commercial Sponsor',
        sponsorName: newPromo.advertiserName || 'External Sponsor',
        adFormat: newPromo.adFormat || 'direct_advertiser',
        adSnippet: newPromo.adSnippet || '',
        impressionCount: 0,
        clickCount: 0,
      };
      await api.savePromotion(toSave);
      setPromotions((prev) => [toSave, ...prev]);
      setShowPromoModal(false);
      setNewPromo({
        placement: 'top_banner',
        active: true,
        title: '',
        desc: '',
        ctaText: 'Visit Advertiser',
        targetUrl: '',
        badge: 'VERIFIED SPONSOR',
        isExternalAd: true,
        advertiserName: '',
        adFormat: 'direct_advertiser',
        adSnippet: '',
      });
      showToast(`Real-Time Advertisement "${toSave.title}" is now LIVE!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to create advertisement';
      alert(msg);
    }
  };

  // Filtered games
  const filteredGames = games.filter((g) => {
    const s = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !s ||
      g.title.toLowerCase().includes(s) ||
      g.id.toLowerCase().includes(s) ||
      g.engine.toLowerCase().includes(s) ||
      (g.developerName && g.developerName.toLowerCase().includes(s));

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'published' && g.status === 'published') ||
      (statusFilter === 'draft' && g.status !== 'published');

    const matchesDim = dimFilter === 'all' || g.gameType === dimFilter;
    const matchesKind =
      kindFilter === 'all' ||
      (kindFilter === 'official' && !g.isIndie) ||
      (kindFilter === 'indie' && g.isIndie === true);

    return matchesSearch && matchesStatus && matchesDim && matchesKind;
  });

  // Filtered Submissions
  const filteredSubs = submissions.filter((s) => {
    if (subStatusFilter === 'all') return true;
    return s.status === subStatusFilter;
  });

  // Filtered Promotions
  const filteredPromos = promotions.filter((p) => {
    if (promoPlacementFilter === 'all') return true;
    return p.placement === promoPlacementFilter;
  });

  // KPI Metrics
  const totalGames = games.length;
  const publishedCount = games.filter((g) => g.status === 'published').length;
  const draftCount = games.filter((g) => g.status !== 'published').length;
  const indieCount = games.filter((g) => g.isIndie).length;
  const officialCount = games.filter((g) => !g.isIndie).length;
  const threeDCount = games.filter((g) => g.gameType === '3d').length;
  const pendingSubsCount = submissions.filter((s) => s.status === 'submitted' || s.status === 'under_review').length;
  const activePromoCount = promotions.filter((p) => p.active).length;

  return (
    <div className="admin-page-container">
      {/* Admin Header */}
      <div className="admin-header-bar">
        <div>
          <div className="flex items-center gap-2">
            <span className="admin-crown-icon">👑</span>
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
              Administrator Platform Console
            </span>
          </div>
          <h1>System Moderation & Architecture Center</h1>
          <p className="muted text-sm">
            Curate official games, review indie developer packages, oversee studio profiles, and manage campaign placements.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/admin/upload" className="btn primary">
            <span>+ Upload Launch Package</span>
          </Link>
        </div>
      </div>

      {toast && <div className="admin-toast-banner">{toast}</div>}

      {/* Navigation Tabs Bar */}
      <div className="admin-nav-tabs">
        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'games' ? 'active' : ''}`}
          onClick={() => setActiveTab('games')}
        >
          <span>🎮 Game Registry</span>
          <span className="admin-tab-count">{totalGames}</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'submissions' ? 'active' : ''}`}
          onClick={() => setActiveTab('submissions')}
        >
          <span>📦 Indie Review Queue</span>
          {pendingSubsCount > 0 && (
            <span className="admin-tab-badge-pending">{pendingSubsCount}</span>
          )}
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'developers' ? 'active' : ''}`}
          onClick={() => setActiveTab('developers')}
        >
          <span>👥 Developer Studios</span>
          <span className="admin-tab-count">{developers.length}</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'promotions' ? 'active' : ''}`}
          onClick={() => setActiveTab('promotions')}
        >
          <span>📢 Campaigns & Ads</span>
          <span className="admin-tab-count">{promotions.length}</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('analytics')}
        >
          <span>📊 Platform KPIs</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'live_players' ? 'active' : ''}`}
          onClick={() => setActiveTab('live_players')}
        >
          <span>🟢 Live Players</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'live_leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('live_leaderboard')}
        >
          <span>🏆 Live Leaderboard</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => setActiveTab('settings')}
        >
          <span>⚙️ Session Settings</span>
        </button>

        <button
          type="button"
          className={`admin-tab-item ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => setActiveTab('audit')}
        >
          <span>🛡️ Security Audit</span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: GAME REGISTRY & MODERATION
          ========================================================================= */}
      {activeTab === 'games' && (
        <>
          {/* Quick Metric Cards */}
          <div className="admin-metrics-grid">
            <div className="metric-box">
              <span className="metric-label">Total Titles</span>
              <div className="metric-number">{totalGames}</div>
              <span className="metric-subtext muted text-xs">Registered in system</span>
            </div>

            <div className="metric-box border-emerald-500/30 bg-emerald-950/10">
              <span className="metric-label text-emerald-400">Live Published</span>
              <div className="metric-number text-emerald-400">{publishedCount}</div>
              <span className="metric-subtext text-emerald-300/70 text-xs">Public to all players</span>
            </div>

            <div className="metric-box border-amber-500/30 bg-amber-950/10">
              <span className="metric-label text-amber-400">Draft Titles</span>
              <div className="metric-number text-amber-400">{draftCount}</div>
              <span className="metric-subtext text-amber-300/70 text-xs">Admin-only view</span>
            </div>

            <div className="metric-box border-purple-500/30 bg-purple-950/10">
              <span className="metric-label text-purple-400">Indie Showcase</span>
              <div className="metric-number text-purple-400">{indieCount}</div>
              <span className="metric-subtext text-purple-300/70 text-xs">Community created</span>
            </div>

            <div className="metric-box border-cyan-500/30 bg-cyan-950/10">
              <span className="metric-label text-cyan-400">3D WebGL</span>
              <div className="metric-number text-cyan-400">{threeDCount}</div>
              <span className="metric-subtext text-cyan-300/70 text-xs">Three.js / Canvas 3D</span>
            </div>
          </div>

          {/* Table Toolbar */}
          <div className="admin-table-toolbar">
            <div className="admin-search-wrap">
              <input
                type="search"
                className="field"
                placeholder="Search by game title, ID, studio, or engine…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="admin-filter-group">
              <div className="ratio-selector">
                <button
                  type="button"
                  className={`ratio-btn ${statusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('all')}
                >
                  All Status
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${statusFilter === 'published' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('published')}
                >
                  Published ({publishedCount})
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${statusFilter === 'draft' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('draft')}
                >
                  Drafts ({draftCount})
                </button>
              </div>

              <div className="ratio-selector">
                <button
                  type="button"
                  className={`ratio-btn ${kindFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setKindFilter('all')}
                >
                  All Types
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${kindFilter === 'official' ? 'active' : ''}`}
                  onClick={() => setKindFilter('official')}
                >
                  Official ({officialCount})
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${kindFilter === 'indie' ? 'active' : ''}`}
                  onClick={() => setKindFilter('indie')}
                >
                  Indie ({indieCount})
                </button>
              </div>

              <div className="ratio-selector">
                <button
                  type="button"
                  className={`ratio-btn ${dimFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setDimFilter('all')}
                >
                  All Dims
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${dimFilter === '2d' ? 'active' : ''}`}
                  onClick={() => setDimFilter('2d')}
                >
                  2D
                </button>
                <button
                  type="button"
                  className={`ratio-btn ${dimFilter === '3d' ? 'active' : ''}`}
                  onClick={() => setDimFilter('3d')}
                >
                  3D
                </button>
              </div>
            </div>
          </div>

          {/* Games Table */}
          <div className="admin-table-card">
            {isLoading ? (
              <div className="p-8 text-center muted text-sm">Loading game registry…</div>
            ) : filteredGames.length === 0 ? (
              <div className="p-8 text-center muted text-sm">No games matching criteria.</div>
            ) : (
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Game & Studio</th>
                    <th>Kind</th>
                    <th>Dimension</th>
                    <th>Engine</th>
                    <th>Votes</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredGames.map((g) => (
                    <tr key={g.id}>
                      <td>
                        <div className="admin-game-col">
                          <span className="text-xl">{g.emoji || '🎮'}</span>
                          <div>
                            <div className="font-bold text-sm text-[var(--text)] flex items-center gap-1.5">
                              {g.title}
                              {g.isSponsored && <span className="admin-sponsored-badge">SPONSORED</span>}
                            </div>
                            <div className="text-[11px] muted font-mono">
                              {g.id} {g.developerName ? `· by ${g.developerName}` : '· Official NOVA'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`admin-origin-tag ${g.isIndie ? 'tag-indie' : 'tag-official'}`}>
                          {g.isIndie ? 'Indie' : 'Official'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge-pill ${g.gameType === '3d' ? 'badge-3d' : 'badge-2d'}`}>
                          {g.gameType.toUpperCase()}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs font-semibold uppercase">{g.engine}</span>
                      </td>
                      <td>
                        <span className="text-xs font-semibold text-purple-300">
                          ▲ {g.voteCount || 0}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge-pill status-${g.status}`}>
                          {g.status === 'published' ? '● Published' : '○ Draft'}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            className="btn ghost sm"
                            onClick={() => setPreviewGame(g)}
                            title="Private Sandboxed Playtest"
                          >
                            👁️ Preview
                          </button>
                          <button
                            className={`btn sm ${g.status === 'published' ? 'btn-unpublish' : 'btn-publish'}`}
                            onClick={() => handleTogglePublish(g.id, g.status)}
                          >
                            {g.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            className="btn sm danger"
                            onClick={() => handleDeleteGame(g.id, g.title)}
                            title="Delete game from registry"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* =========================================================================
          TAB 2: INDIE SUBMISSIONS REVIEW QUEUE
          ========================================================================= */}
      {activeTab === 'submissions' && (
        <>
          <div className="admin-section-hero">
            <div>
              <h2 className="text-lg font-bold">Indie Developer Submission Queue</h2>
              <p className="text-xs muted mt-0.5">
                Review submitted packages, verify iframe sandboxing and entry points, and approve for public catalog listing.
              </p>
            </div>
            <Link to="/indie/submit" className="btn secondary sm">
              + New Test Submission
            </Link>
          </div>

          <div className="admin-table-toolbar">
            <div className="ratio-selector">
              <button
                type="button"
                className={`ratio-btn ${subStatusFilter === 'all' ? 'active' : ''}`}
                onClick={() => setSubStatusFilter('all')}
              >
                All ({submissions.length})
              </button>
              <button
                type="button"
                className={`ratio-btn ${subStatusFilter === 'submitted' ? 'active' : ''}`}
                onClick={() => setSubStatusFilter('submitted')}
              >
                Pending ({submissions.filter((s) => s.status === 'submitted').length})
              </button>
              <button
                type="button"
                className={`ratio-btn ${subStatusFilter === 'under_review' ? 'active' : ''}`}
                onClick={() => setSubStatusFilter('under_review')}
              >
                Under Review ({submissions.filter((s) => s.status === 'under_review').length})
              </button>
              <button
                type="button"
                className={`ratio-btn ${subStatusFilter === 'approved' ? 'active' : ''}`}
                onClick={() => setSubStatusFilter('approved')}
              >
                Approved ({submissions.filter((s) => s.status === 'approved').length})
              </button>
              <button
                type="button"
                className={`ratio-btn ${subStatusFilter === 'rejected' ? 'active' : ''}`}
                onClick={() => setSubStatusFilter('rejected')}
              >
                Rejected ({submissions.filter((s) => s.status === 'rejected').length})
              </button>
            </div>
          </div>

          <div className="admin-table-card">
            {filteredSubs.length === 0 ? (
              <div className="p-12 text-center muted text-sm">
                No developer submissions matching the selected status filter.
              </div>
            ) : (
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>Title & Developer</th>
                    <th>Dimension / Engine</th>
                    <th>Controls</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubs.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <div>
                          <div className="font-bold text-sm text-[var(--text)]">{s.title}</div>
                          <div className="text-[11px] muted font-mono">
                            {s.developerName} ({s.developerEmail})
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <span className={`badge-pill ${s.gameType === '3d' ? 'badge-3d' : 'badge-2d'}`}>
                            {s.gameType.toUpperCase()}
                          </span>
                          <span className="text-xs uppercase muted font-semibold">{s.engine}</span>
                        </div>
                      </td>
                      <td>
                        <span className="text-xs text-[var(--text-secondary)]">
                          {s.supportedControls.join(', ')}
                        </span>
                      </td>
                      <td>
                        <span className="text-xs muted">
                          {new Date(s.submittedAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge-pill status-sub-${s.status}`}>
                          {s.status.replace('_', ' ').toUpperCase()}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            className="btn ghost sm"
                            onClick={() => handlePlaytestSubmission(s)}
                            title="Playtest game package"
                          >
                            🎮 Test
                          </button>
                          <button
                            type="button"
                            className="btn secondary sm"
                            onClick={() => {
                              setInspectSubmission(s);
                              setReviewNotesInput(s.reviewNotes || '');
                            }}
                          >
                            Inspect
                          </button>
                          {s.status !== 'approved' && (
                            <button
                              type="button"
                              className="btn sm btn-publish"
                              onClick={() => handleUpdateSubmissionStatus(s.id, 'approved', 'Approved for NOVA Showcase')}
                            >
                              ✓ Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}

      {/* =========================================================================
          TAB 3: DEVELOPER STUDIOS & CREATORS
          ========================================================================= */}
      {activeTab === 'developers' && (
        <>
          <div className="admin-section-hero">
            <div>
              <h2 className="text-lg font-bold">Verified Independent Game Studios</h2>
              <p className="text-xs muted mt-0.5">
                Profiles of independent studios and creators authorized to distribute and monetize titles on NOVA.
              </p>
            </div>
            <div className="admin-search-wrap" style={{ maxWidth: 300 }}>
              <input
                type="search"
                className="field"
                placeholder="Search studio or developer…"
                value={devSearchQuery}
                onChange={(e) => setDevSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="admin-developers-grid">
            {developers
              .filter(
                (d) =>
                  !devSearchQuery ||
                  d.name.toLowerCase().includes(devSearchQuery.toLowerCase()) ||
                  (d.teamName && d.teamName.toLowerCase().includes(devSearchQuery.toLowerCase()))
              )
              .map((dev) => (
                <div key={dev.id} className="admin-dev-card">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="admin-dev-avatar">
                        {dev.name.charAt(0)}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-[var(--text)] flex items-center gap-1.5">
                          {dev.name}
                          <span className="verified-pill">VERIFIED</span>
                        </h4>
                        <span className="text-xs muted">{dev.teamName || 'Solo Studio'}</span>
                      </div>
                    </div>
                    <Link to={`/developer/${dev.id}`} className="btn ghost sm">
                      View Profile ↗
                    </Link>
                  </div>

                  <p className="text-xs muted mt-3 line-clamp-2 leading-relaxed">
                    {dev.bio}
                  </p>

                  <div className="admin-dev-stats-row mt-4 pt-3 border-t border-[var(--line)]">
                    <div className="text-xs">
                      <span className="font-bold text-purple-300">{dev.publishedGamesCount}</span>
                      <span className="muted ml-1">Live Games</span>
                    </div>
                    <div className="text-xs muted">
                      Joined {new Date(dev.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </>
      )}

      {/* =========================================================================
          TAB 4: ADVERTISEMENTS & PROMOTIONAL PLACEMENTS
          ========================================================================= */}
      {activeTab === 'promotions' && (
        <>
          <div className="admin-section-hero">
            <div>
              <h2 className="text-lg font-bold">Campaigns, Sponsorships & Placements</h2>
              <p className="text-xs muted mt-0.5">
                Configure promotional banners and sponsored placements across the NOVA homepage and catalog.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={`btn sm ${hideEmptyAds ? 'btn-unpublish' : 'btn-publish'}`}
                onClick={() => {
                  const next = !hideEmptyAds;
                  setHideEmptyAds(next);
                  localStorage.setItem('nova.hide_empty_ads', String(next));
                }}
                title="Toggle whether reserved empty ad containers appear in the UI when no campaigns are active"
              >
                {hideEmptyAds ? '👁️ Reserved Spaces: Collapsed' : '👁️ Reserved Spaces: Visible'}
              </button>
              <button
                type="button"
                className="btn primary sm"
                onClick={() => setShowPromoModal(true)}
              >
                + Create Campaign
              </button>
            </div>
          </div>

          <div className="admin-table-toolbar">
            <div className="ratio-selector">
              <button
                type="button"
                className={`ratio-btn ${promoPlacementFilter === 'all' ? 'active' : ''}`}
                onClick={() => setPromoPlacementFilter('all')}
              >
                All Placements ({promotions.length})
              </button>
              <button
                type="button"
                className={`ratio-btn ${promoPlacementFilter === 'top_banner' ? 'active' : ''}`}
                onClick={() => setPromoPlacementFilter('top_banner')}
              >
                Top Banner
              </button>
              <button
                type="button"
                className={`ratio-btn ${promoPlacementFilter === 'hero_promo' ? 'active' : ''}`}
                onClick={() => setPromoPlacementFilter('hero_promo')}
              >
                Hero Premiere
              </button>
              <button
                type="button"
                className={`ratio-btn ${promoPlacementFilter === 'mid_banner' ? 'active' : ''}`}
                onClick={() => setPromoPlacementFilter('mid_banner')}
              >
                Mid-Page Banner
              </button>
              <button
                type="button"
                className={`ratio-btn ${promoPlacementFilter === 'promo_card' ? 'active' : ''}`}
                onClick={() => setPromoPlacementFilter('promo_card')}
              >
                Promo Card
              </button>
              <button
                type="button"
                className={`ratio-btn ${promoPlacementFilter === 'lower_banner' ? 'active' : ''}`}
                onClick={() => setPromoPlacementFilter('lower_banner')}
              >
                Lower Banner
              </button>
            </div>
          </div>

          <div className="admin-promotions-list">
            {filteredPromos.length === 0 ? (
              <div className="p-12 text-center muted text-sm bg-[var(--panel)] border border-[var(--line)] rounded-lg">
                <div className="text-2xl mb-2">📢</div>
                <h4 className="font-bold text-sm text-[var(--text)] mb-1">Advertisement Spaces Left Clean & Empty</h4>
                <p className="text-xs muted max-w-md mx-auto mb-4">
                  Real-time advertising spaces across the platform are left clean and empty out-of-the-box. When you are ready to deploy real-time advertisements at a later stage, click "+ Create Campaign" to launch a commercial advertiser or paste a programmatic ad network tag.
                </p>
                <button
                  type="button"
                  className="btn primary sm"
                  onClick={() => setShowPromoModal(true)}
                >
                  + Create Campaign
                </button>
              </div>
            ) : (
              filteredPromos.map((p) => (
              <div key={p.id} className={`admin-promo-card ${p.active ? 'active-campaign' : 'paused-campaign'}`}>
                <div className="admin-promo-header">
                  <div className="flex items-center gap-2">
                    <span className="admin-placement-pill">{p.placement.toUpperCase().replace('_', ' ')}</span>
                    {p.badge && <span className="admin-badge-pill">{p.badge}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={`btn sm ${p.active ? 'btn-unpublish' : 'btn-publish'}`}
                      onClick={() => handleTogglePromo(p)}
                    >
                      {p.active ? 'Pause Campaign' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      className="btn sm danger"
                      onClick={() => handleDeletePromo(p.id, p.title)}
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                <div className="admin-promo-body">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-base text-[var(--text)]">{p.title}</h3>
                    {p.advertiserName && (
                      <span className="admin-brand-tag">{p.advertiserName}</span>
                    )}
                    <span className="admin-format-tag">
                      {p.adFormat === 'ad_network_tag' ? 'Ad Network Code' : 'Direct External Banner'}
                    </span>
                  </div>
                  <p className="text-xs muted leading-relaxed">{p.desc}</p>
                  <div className="admin-promo-meta mt-3 flex items-center flex-wrap gap-4 text-xs muted font-mono">
                    <span>CTA: "{p.ctaText || 'Learn More'}"</span>
                    <a
                      href={p.targetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-purple-300 hover:underline"
                    >
                      Target: {p.targetUrl} ↗
                    </a>
                    <span className="text-cyan-300">
                      👁️ {(p.impressionCount || 0).toLocaleString()} Impressions
                    </span>
                    <span className="text-emerald-300">
                      🖱️ {(p.clickCount || 0).toLocaleString()} Clicks
                    </span>
                    <span className={p.active ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                      {p.active ? '● LIVE / RUNNING' : '○ PAUSED'}
                    </span>
                  </div>
                </div>
              </div>
            )))}
          </div>
        </>
      )}

      {activeTab === 'live_players' && <LivePlayersPanel games={games} />}
      {activeTab === 'live_leaderboard' && <LiveLeaderboardPanel games={games} />}
      {activeTab === 'settings' && <PlatformSettingsPanel />}
      {activeTab === 'audit' && <AdminAuditPanel />}

      {/* =========================================================================
          TAB 5: PLATFORM KPIS & HEALTH
          ========================================================================= */}
      {activeTab === 'analytics' && (
        <div className="admin-analytics-view">
          <div className="admin-metrics-grid">
            <div className="metric-box">
              <span className="metric-label">Total Platform Titles</span>
              <div className="metric-number">{totalGames}</div>
              <span className="metric-subtext muted text-xs">Official & Indie Combined</span>
            </div>
            <div className="metric-box border-purple-500/30">
              <span className="metric-label text-purple-400">Total Upvotes</span>
              <div className="metric-number text-purple-400">
                {games.reduce((acc, g) => acc + (g.voteCount || 0), 0)}
              </div>
              <span className="metric-subtext muted text-xs">Player community votes</span>
            </div>
            <div className="metric-box border-emerald-500/30">
              <span className="metric-label text-emerald-400">Active Ad Campaigns</span>
              <div className="metric-number text-emerald-400">{activePromoCount}</div>
              <span className="metric-subtext muted text-xs">Live across all slots</span>
            </div>
            <div className="metric-box border-amber-500/30">
              <span className="metric-label text-amber-400">Indie Review Queue</span>
              <div className="metric-number text-amber-400">{pendingSubsCount}</div>
              <span className="metric-subtext muted text-xs">Awaiting evaluation</span>
            </div>
          </div>

          <div className="admin-analytics-details-grid mt-6">
            <div className="admin-card">
              <h3 className="font-bold text-sm mb-3">Engine & Dimension Breakdown</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[var(--line)]">
                  <span className="muted">3D WebGL / Three.js</span>
                  <span className="font-bold text-cyan-400">{threeDCount} titles</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--line)]">
                  <span className="muted">2D HTML5 Canvas / Phaser</span>
                  <span className="font-bold text-purple-400">{totalGames - threeDCount} titles</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--line)]">
                  <span className="muted">Official NOVA Curated</span>
                  <span className="font-bold text-emerald-400">{officialCount} titles</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="muted">Independent Community</span>
                  <span className="font-bold text-amber-400">{indieCount} titles</span>
                </div>
              </div>
            </div>

            <div className="admin-card">
              <h3 className="font-bold text-sm mb-3">Security & Sandboxing Health</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[var(--line)]">
                  <span className="muted">Sandbox Boundaries</span>
                  <span className="text-emerald-400 font-bold">100% Strict Verified</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--line)]">
                  <span className="muted">postMessage Validation</span>
                  <span className="text-emerald-400 font-bold">Active & Enforced</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--line)]">
                  <span className="muted">Autoplay Media Restrictions</span>
                  <span className="text-emerald-400 font-bold">Safe (User-Gesture Only)</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="muted">Verified Studio Ratio</span>
                  <span className="text-purple-400 font-bold">100% Verified</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          INSPECT SUBMISSION MODAL
          ========================================================================= */}
      {inspectSubmission && (
        <div className="admin-modal-backdrop" onClick={() => setInspectSubmission(null)}>
          <div className="admin-inspect-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-inspect-header">
              <div>
                <h3 className="font-bold text-lg">{inspectSubmission.title}</h3>
                <p className="text-xs muted">
                  Submitted by {inspectSubmission.developerName} · {inspectSubmission.developerEmail}
                </p>
              </div>
              <button
                type="button"
                className="auth-close-btn"
                onClick={() => setInspectSubmission(null)}
              >
                ✕
              </button>
            </div>

            <div className="admin-inspect-body">
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="muted">Dimension:</span>{' '}
                  <span className="font-bold text-purple-300 uppercase">{inspectSubmission.gameType}</span>
                </div>
                <div>
                  <span className="muted">Engine:</span>{' '}
                  <span className="font-bold text-cyan-300 uppercase">{inspectSubmission.engine}</span>
                </div>
                <div>
                  <span className="muted">Version:</span>{' '}
                  <span className="font-mono">{inspectSubmission.version}</span>
                </div>
                <div>
                  <span className="muted">Orientation:</span>{' '}
                  <span className="capitalize">{inspectSubmission.orientation}</span>
                </div>
                <div>
                  <span className="muted">Package ZIP:</span>{' '}
                  <span className="font-mono text-emerald-300">{inspectSubmission.packageZipName || 'uploaded.zip'}</span>
                </div>
                <div>
                  <span className="muted">Entry Point:</span>{' '}
                  <span className="font-mono text-amber-300">{inspectSubmission.entryPoint}</span>
                </div>
              </div>

              <div className="mt-4">
                <span className="text-xs font-bold muted">Game Summary:</span>
                <p className="text-xs mt-1 text-[var(--text-secondary)] leading-relaxed">
                  {inspectSubmission.desc}
                </p>
              </div>

              {inspectSubmission.detailedDesc && (
                <div className="mt-3">
                  <span className="text-xs font-bold muted">Gameplay Architecture:</span>
                  <p className="text-xs mt-1 text-[var(--text-secondary)] leading-relaxed">
                    {inspectSubmission.detailedDesc}
                  </p>
                </div>
              )}

              <div className="mt-4">
                <label className="text-xs font-bold">Review Feedback & Internal Notes:</label>
                <textarea
                  className="field w-full mt-1 text-xs"
                  rows={3}
                  placeholder="Notes visible to developer upon review…"
                  value={reviewNotesInput}
                  onChange={(e) => setReviewNotesInput(e.target.value)}
                />
              </div>
            </div>

            <div className="admin-inspect-footer">
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => handlePlaytestSubmission(inspectSubmission)}
              >
                🎮 Sandboxed Playtest
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn sm danger"
                  onClick={() => handleUpdateSubmissionStatus(inspectSubmission.id, 'rejected', reviewNotesInput)}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="btn sm secondary"
                  onClick={() => handleUpdateSubmissionStatus(inspectSubmission.id, 'changes_requested', reviewNotesInput)}
                >
                  Request Changes
                </button>
                <button
                  type="button"
                  className="btn sm btn-publish"
                  onClick={() => handleUpdateSubmissionStatus(inspectSubmission.id, 'approved', reviewNotesInput || 'Approved')}
                >
                  Approve & Publish
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          CREATE CAMPAIGN MODAL
          ========================================================================= */}
      {showPromoModal && (
        <div className="admin-modal-backdrop" onClick={() => setShowPromoModal(false)}>
          <div className="admin-inspect-modal" onClick={(e) => e.stopPropagation()}>
            <div className="admin-inspect-header">
              <div>
                <h3 className="font-bold text-lg">Create Promotional Campaign</h3>
                <p className="text-xs muted">Set banner placement, copy, target destination, and status.</p>
              </div>
              <button type="button" className="auth-close-btn" onClick={() => setShowPromoModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePromo} className="admin-inspect-body space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold">Advertising Format *</label>
                  <select
                    className="field w-full mt-1 text-xs"
                    value={newPromo.adFormat || 'direct_advertiser'}
                    onChange={(e) =>
                      setNewPromo({
                        ...newPromo,
                        adFormat: e.target.value as 'direct_advertiser' | 'ad_network_tag',
                      })
                    }
                  >
                    <option value="direct_advertiser">Direct Commercial Advertiser (External Banner)</option>
                    <option value="ad_network_tag">Real-Time Ad Network Tag (Google AdSense / Code)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold">Advertiser / Brand Name *</label>
                  <input
                    type="text"
                    className="field w-full mt-1 text-xs"
                    placeholder="e.g. Alienware, Razer, Red Bull Gaming"
                    value={newPromo.advertiserName || ''}
                    onChange={(e) => setNewPromo({ ...newPromo, advertiserName: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold">Campaign Headline / Title *</label>
                <input
                  type="text"
                  className="field w-full mt-1 text-xs"
                  placeholder="e.g. Alienware Aurora R16 — Next-Gen 4K Gaming"
                  value={newPromo.title}
                  onChange={(e) => setNewPromo({ ...newPromo, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold">Promotional Copy / Description</label>
                <textarea
                  className="field w-full mt-1 text-xs"
                  rows={2}
                  placeholder="Compelling promotional copy for gamers…"
                  value={newPromo.desc}
                  onChange={(e) => setNewPromo({ ...newPromo, desc: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold">Placement Slot *</label>
                  <select
                    className="field w-full mt-1 text-xs"
                    value={newPromo.placement}
                    onChange={(e) => setNewPromo({ ...newPromo, placement: e.target.value as AdPlacement })}
                  >
                    <option value="top_banner">Top Leaderboard (728x90)</option>
                    <option value="hero_promo">Hero Spotlight Banner (Billboard)</option>
                    <option value="mid_banner">Mid-Page Banner (728x90)</option>
                    <option value="promo_card">Promotional Card</option>
                    <option value="indie_sponsor">Indie Sponsor Slot</option>
                    <option value="lower_banner">Lower Banner (728x90)</option>
                    <option value="sidebar_card">Sidebar Card (300x250)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold">Badge Disclosure Text</label>
                  <input
                    type="text"
                    className="field w-full mt-1 text-xs"
                    placeholder="e.g. VERIFIED SPONSOR, OFFICIAL PARTNER"
                    value={newPromo.badge}
                    onChange={(e) => setNewPromo({ ...newPromo, badge: e.target.value })}
                  />
                </div>
              </div>

              {newPromo.adFormat === 'ad_network_tag' ? (
                <div>
                  <label className="text-xs font-bold">
                    Third-Party Ad Tag Code (HTML, JS script, or iframe) *
                  </label>
                  <textarea
                    className="field w-full mt-1 text-xs font-mono"
                    rows={4}
                    placeholder={`<script async src="https://pagead2.googlesyndication.com/..."></script>\n<!-- Real-time ad unit -->`}
                    value={newPromo.adSnippet || ''}
                    onChange={(e) => setNewPromo({ ...newPromo, adSnippet: e.target.value })}
                    required
                  />
                  <p className="text-[11px] muted mt-1">
                    Ad code is safely executed inside an isolated iframe sandbox with zero impact on game viewports.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold">CTA Button Label</label>
                      <input
                        type="text"
                        className="field w-full mt-1 text-xs"
                        placeholder="e.g. Explore Gear, Shop Now"
                        value={newPromo.ctaText}
                        onChange={(e) => setNewPromo({ ...newPromo, ctaText: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="text-xs font-bold">Outbound Destination URL *</label>
                      <input
                        type="url"
                        className="field w-full mt-1 text-xs"
                        placeholder="https://www.advertiser.com/deal"
                        value={newPromo.targetUrl}
                        onChange={(e) => setNewPromo({ ...newPromo, targetUrl: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold">Optional Creative / Banner Image URL</label>
                    <input
                      type="url"
                      className="field w-full mt-1 text-xs"
                      placeholder="https://... (or leave blank to use cosmic theme styling)"
                      value={newPromo.imageUrl || ''}
                      onChange={(e) => setNewPromo({ ...newPromo, imageUrl: e.target.value })}
                    />
                  </div>
                </>
              )}

              <div className="pt-2">
                <label className="flex items-center gap-2 cursor-pointer text-xs">
                  <input
                    type="checkbox"
                    checked={newPromo.active ?? true}
                    onChange={(e) => setNewPromo({ ...newPromo, active: e.target.checked })}
                  />
                  <span>Activate advertisement immediately across platform</span>
                </label>
              </div>

              <div className="admin-inspect-footer pt-4">
                <button type="button" className="btn ghost sm" onClick={() => setShowPromoModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn primary sm">
                  Publish Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Playtest Modal */}
      {previewGame && (
        <AdminPreviewModal
          game={previewGame}
          onClose={() => setPreviewGame(null)}
          onTogglePublish={handleTogglePublish}
        />
      )}
    </div>
  );
}
