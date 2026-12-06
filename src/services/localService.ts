import type {
  DataService,
  PlayRecord,
  UserProfile,
  UserRole,
  LeaderboardEntry,
  DeveloperProfile,
  IndieSubmission,
  IndieSubmissionStatus,
  PromotionCampaign,
  AdPlacement,
  GameSocialMetrics,
} from './types';
import { GAMES, Game } from '../data/games';
import { validateScoreSubmission } from '../lib/scoreValidator';
import { realtime } from '../lib/realtime';

const K = {
  user: 'nova.user',
  fav: 'nova.favourites',
  recent: 'nova.recent',
  best: 'nova.bests',
  customGames: 'nova.custom_games',
  deletedGames: 'nova.deleted_games',
  leaderboard: 'nova.leaderboard',
  votes: 'nova.game_votes',
  ratings: 'nova.game_ratings',
  developers: 'nova.developers',
  submissions: 'nova.indie_submissions',
  promotions: 'nova.promotions',
};

// Verified developers list (starts empty until creators register or submit titles via /indie/submit)
const INITIAL_DEVELOPERS: DeveloperProfile[] = [];

// Real-time external advertisements will be integrated dynamically at a later stage.
// Out of the box, ad spaces are left empty with zero static/built-in fake ads.
const INITIAL_PROMOTIONS: PromotionCampaign[] = [];

// Out of the box, indie submissions queue starts completely empty with zero static/fake games.
// Submissions only arrive when a developer submits via /indie/submit, and only go live after admin approval.
const INITIAL_SUBMISSIONS: IndieSubmission[] = [];

// Normalize game identifiers across variants and legacy aliases
export const normalizeGameId = (id?: string): string => {
  if (!id) return '';
  const clean = id.toLowerCase().trim();
  if (clean === 'sample' || clean === 'cybersurge' || clean === 'cyber-surge') {
    return 'cyber-surge';
  }
  return clean;
};

// Helper to strictly ensure only real player scores are displayed (filters out legacy mock, test, or duplicate seed entries)
const isRealScore = (entry: Omit<LeaderboardEntry, 'rank'>) => {
  if (!entry || !entry.id || !(Number(entry.score) > 0)) return false;
  if (/^sc-([1-9]|10)$/.test(entry.id)) return false;
  if (entry.id.includes('mock') || entry.id.includes('demo') || entry.id.includes('test-seed')) return false;
  if (
    entry.username?.toLowerCase().includes('novagamer') ||
    entry.displayName?.toLowerCase().includes('novagamer') ||
    entry.username === 'GuestPlayer' ||
    entry.userId === 'user-novagamer'
  ) {
    return false;
  }
  return true;
};

const getGuestProfile = (): { id: string; username: string; displayName: string } => {
  let guest = read<{ id: string; username: string; displayName: string } | null>('nova.guest_profile', null);
  if (!guest || !guest.id) {
    const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
    guest = {
      id: `guest_${randomHex.toLowerCase()}`,
      username: `Guest_${randomHex}`,
      displayName: `Guest Player #${randomHex}`,
    };
    write('nova.guest_profile', guest);
  }
  return guest;
};

const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : d;
  } catch {
    return d;
  }
};

const write = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

// Scrub any legacy mock, demo, or test-seed records from localStorage automatically on boot
try {
  const rawLb = localStorage.getItem(K.leaderboard);
  if (rawLb) {
    const list = JSON.parse(rawLb);
    if (Array.isArray(list)) {
      const clean = list.filter((e) => isRealScore(e) && !(e.username === 'GuestPlayer' && (!e.userId || e.userId.startsWith('guest-1'))));
      localStorage.setItem(K.leaderboard, JSON.stringify(clean));
    }
  }
  const rawDevs = localStorage.getItem(K.developers);
  if (rawDevs) {
    const devs = JSON.parse(rawDevs);
    if (Array.isArray(devs)) {
      const cleanDevs = devs.filter((d: { id?: string }) => d.id && !d.id.includes('mock') && !d.id.includes('cosmic-lab') && !d.id.includes('voxel-forge'));
      localStorage.setItem(K.developers, JSON.stringify(cleanDevs));
    }
  }
  const rawPromos = localStorage.getItem(K.promotions);
  if (rawPromos) {
    const promos = JSON.parse(rawPromos);
    if (Array.isArray(promos)) {
      const cleanPromos = promos.filter((p: { id?: string }) => p.id && !p.id.includes('mock') && !p.id.includes('demo') && !p.id.includes('test'));
      localStorage.setItem(K.promotions, JSON.stringify(cleanPromos));
    }
  }
} catch {
  // Fail silently
}

export const localService: DataService = {
  async getUser(): Promise<UserProfile | null> {
    return read<UserProfile | null>(K.user, null);
  },

  async signIn(name: string, role: UserRole = 'player'): Promise<UserProfile> {
    const u: UserProfile = {
      id: 'local-' + Date.now(),
      username: name.toLowerCase().replace(/\s+/g, '_'),
      displayName: name,
      role: role,
      createdAt: new Date().toISOString(),
    };
    write(K.user, u);
    return u;
  },

  async signInWithEmail(email: string, _password: string): Promise<UserProfile> {
    const isAdmin = email.toLowerCase().includes('admin');
    const u: UserProfile = {
      id: 'usr-' + Math.abs(email.split('').reduce((a, b) => (a << 5) - a + b.charCodeAt(0), 0)),
      email,
      username: email.split('@')[0],
      displayName: email.split('@')[0],
      role: isAdmin ? 'admin' : 'player',
      createdAt: new Date().toISOString(),
    };
    write(K.user, u);
    return u;
  },

  async signUpWithEmail(
    email: string,
    _password: string,
    username: string,
    _role: UserRole = 'player'
  ): Promise<UserProfile> {
    const u: UserProfile = {
      id: 'usr-' + Date.now(),
      email,
      username,
      displayName: username,
      role: 'player', // Public registration is strictly player
      createdAt: new Date().toISOString(),
    };
    return u;
  },

  async signOut(): Promise<void> {
    localStorage.removeItem(K.user);
  },

  async getFavourites(): Promise<string[]> {
    return read<string[]>(K.fav, []);
  },

  async toggleFavourite(id: string): Promise<string[]> {
    const cleanId = normalizeGameId(id);
    const f = read<string[]>(K.fav, []);
    const n = f.includes(cleanId) ? f.filter((x) => normalizeGameId(x) !== cleanId) : [...f, cleanId];
    write(K.fav, n);
    return n;
  },

  async getRecent(): Promise<PlayRecord[]> {
    return read<PlayRecord[]>(K.recent, []);
  },

  async recordPlay(gameId: string): Promise<void> {
    const cleanId = normalizeGameId(gameId);
    const r = read<PlayRecord[]>(K.recent, []).filter((x) => normalizeGameId(x.gameId) !== cleanId);
    write(K.recent, [{ gameId: cleanId, at: Date.now() }, ...r].slice(0, 30));
  },

  async getBests(): Promise<Record<string, number>> {
    const raw = read<Record<string, number>>(K.best, {});
    const normalized: Record<string, number> = {};
    for (const [k, v] of Object.entries(raw)) {
      const nk = normalizeGameId(k);
      normalized[nk] = Math.max(normalized[nk] || 0, Number(v) || 0);
    }
    return normalized;
  },

  async saveScore(
    gameId: string,
    score: number,
    sessionToken?: string,
    sessionDurationSec?: number
  ): Promise<void> {
    const cleanGameId = normalizeGameId(gameId);

    // 1. Anti-Cheat & Validation
    const validation = validateScoreSubmission({
      gameId: cleanGameId,
      score,
      sessionToken,
      sessionDurationSec,
    });

    if (!validation.valid) {
      console.warn('[Anti-Cheat] Score submission rejected:', validation.reason);
      return;
    }

    const cleanScore = validation.sanitizedScore;

    // 2. Personal Best Update
    const b = read<Record<string, number>>(K.best, {});
    if (!(cleanGameId in b) || cleanScore > b[cleanGameId]) {
      b[cleanGameId] = cleanScore;
      write(K.best, b);
    }

    // 3. Leaderboard Entry
    const currentUser = read<UserProfile | null>(K.user, null);
    const guestUser = !currentUser ? getGuestProfile() : null;
    const customGames = read<Game[]>(K.customGames, []);
    const game = GAMES.find((g) => normalizeGameId(g.id) === cleanGameId) || customGames.find((g) => normalizeGameId(g.id) === cleanGameId);
    const existing = read<Omit<LeaderboardEntry, 'rank'>[]>(K.leaderboard, []).filter(isRealScore);

    const playerId = currentUser?.id || guestUser!.id;
    const playerKey = `${cleanGameId}_${playerId}`;

    const newEntry: Omit<LeaderboardEntry, 'rank'> = {
      id: 'sc-' + Date.now(),
      gameId: cleanGameId,
      gameTitle: game ? game.title : cleanGameId.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      userId: playerId,
      username: currentUser?.username || guestUser!.username,
      displayName: currentUser?.displayName || guestUser!.displayName,
      score: cleanScore,
      sessionDurationSec: sessionDurationSec || 60,
      verified: true,
      createdAt: new Date().toISOString(),
    };

    // Keep highest score per player and game in local storage
    const existingIdx = existing.findIndex(
      (e) => `${normalizeGameId(e.gameId)}_${e.userId || e.username}` === playerKey
    );
    if (existingIdx !== -1) {
      if (cleanScore >= existing[existingIdx].score) {
        existing[existingIdx] = newEntry;
      }
    } else {
      existing.push(newEntry);
    }
    write(K.leaderboard, existing);

    // Broadcast live score to leaderboards and connected tabs
    realtime.emitScore(newEntry);
  },

  async getLeaderboard(gameId?: string, limit = 50): Promise<LeaderboardEntry[]> {
    const rawScores = read<Omit<LeaderboardEntry, 'rank'>[]>(K.leaderboard, []);
    const cleanScores = rawScores.filter(isRealScore).map((s) => ({
      ...s,
      gameId: normalizeGameId(s.gameId),
    }));

    // If legacy mock or test artifact scores were detected in storage, rewrite clean array
    if (cleanScores.length !== rawScores.length) {
      write(K.leaderboard, cleanScores);
    }

    let filtered = cleanScores;
    if (gameId && gameId !== 'all') {
      const targetClean = normalizeGameId(gameId);
      filtered = cleanScores.filter((s) => normalizeGameId(s.gameId) === targetClean);
    }

    // Deduplicate: Keep each player's highest score per game
    const bestByPlayer = new Map<string, Omit<LeaderboardEntry, 'rank'>>();
    for (const entry of filtered) {
      const playerKey = `${normalizeGameId(entry.gameId)}_${entry.userId || entry.username}`;
      const existing = bestByPlayer.get(playerKey);
      if (!existing || entry.score > existing.score) {
        bestByPlayer.set(playerKey, entry);
      }
    }
    const deduplicated = Array.from(bestByPlayer.values());

    // Sort descending by score
    deduplicated.sort((a, b) => b.score - a.score);

    // Assign rank
    const ranked: LeaderboardEntry[] = deduplicated.slice(0, limit).map((s, idx) => ({
      ...s,
      rank: idx + 1,
    }));

    return ranked;
  },

  async getGames(includeDrafts = false): Promise<Game[]> {
    const custom = read<Game[]>(K.customGames, []);
    const deleted = new Set(read<string[]>(K.deletedGames, []).map(normalizeGameId));
    const mergedMap = new Map<string, Game>();
    for (const g of [...GAMES, ...custom]) {
      const nid = normalizeGameId(g.id);
      if (deleted.has(nid) || g.status === 'archived') continue;
      mergedMap.set(nid, g);
    }
    const all = Array.from(mergedMap.values());

    if (includeDrafts) {
      return all;
    }
    // Only return published games to normal players!
    return all.filter((g) => g.status === 'published');
  },

  async getGame(id: string): Promise<Game | null> {
    if (!id) return null;
    const clean = normalizeGameId(id);
    const noHyphen = clean.replace(/-/g, '');
    const all = await this.getGames(true);
    return (
      all.find((g) => normalizeGameId(g.id) === clean || g.id.toLowerCase().replace(/-/g, '') === noHyphen) ||
      null
    );
  },

  async publishGame(gameId: string, publish: boolean): Promise<boolean> {
    const currentUser = read<UserProfile | null>(K.user, null);
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error('Unauthorized: Only administrators can publish or unpublish games.');
    }

    const custom = read<Game[]>(K.customGames, []);
    const idx = custom.findIndex((g) => g.id === gameId);

    if (idx !== -1) {
      custom[idx].status = publish ? 'published' : 'draft';
      write(K.customGames, custom);
      realtime.emitGameUpdate({ gameId, status: publish ? 'published' : 'draft' });
      return true;
    }

    // Check built-in games
    const builtIn = GAMES.find((g) => g.id === gameId);
    if (builtIn) {
      builtIn.status = publish ? 'published' : 'draft';
      realtime.emitGameUpdate({ gameId, status: publish ? 'published' : 'draft' });
      return true;
    }

    return false;
  },

  async saveGame(game: Game): Promise<Game> {
    const custom = read<Game[]>(K.customGames, []);
    const idx = custom.findIndex((g) => g.id === game.id);

    // Retain lightweight metadata in localStorage so ~5MB quota is never exceeded.
    // Heavy bundles are stored in IndexedDB via saveGameBundleToStorage.
    const lightGame: Game = {
      ...game,
      htmlContent: undefined,
      codeBundle: undefined,
    };

    if (idx !== -1) {
      custom[idx] = { ...custom[idx], ...lightGame };
    } else {
      custom.push(lightGame);
    }

    try {
      write(K.customGames, custom);
      const deleted = read<string[]>(K.deletedGames, []).filter((id) => normalizeGameId(id) !== normalizeGameId(game.id));
      write(K.deletedGames, deleted);
    } catch (e) {
      console.warn('[NOVA LocalService] Failed to write customGames to localStorage:', e);
    }
    realtime.emitGameUpdate(game);
    return game;
  },

  async deleteGame(gameId: string): Promise<boolean> {
    const nid = normalizeGameId(gameId);
    const custom = read<Game[]>(K.customGames, []);
    const filtered = custom.filter((g) => normalizeGameId(g.id) !== nid);
    write(K.customGames, filtered);

    const deleted = read<string[]>(K.deletedGames, []);
    if (!deleted.includes(nid)) {
      deleted.push(nid);
      write(K.deletedGames, deleted);
    }

    const builtIn = GAMES.find((g) => normalizeGameId(g.id) === nid);
    if (builtIn) {
      builtIn.status = 'archived';
    }

    realtime.emitGameUpdate({ gameId, status: 'deleted' });
    return true;
  },

  // Arcade (Official NOVA Launch Titles)
  async getArcadeGames(): Promise<Game[]> {
    const all = await this.getGames(false);
    return all.filter((g) => !g.isIndie);
  },

  // Indie Hub (Approved Community & Independent Titles)
  async getIndieGames(): Promise<Game[]> {
    const all = await this.getGames(false);
    return all.filter((g) => g.isIndie === true);
  },

  // Developers
  async getDevelopers(): Promise<DeveloperProfile[]> {
    const stored = read<DeveloperProfile[]>(K.developers, []);
    const games = await this.getGames(false);
    return stored.map((d) => ({
      ...d,
      publishedGamesCount: games.filter((g) => g.developerId === d.id && g.isIndie).length,
    }));
  },

  async getDeveloper(id: string): Promise<DeveloperProfile | null> {
    const devs = await this.getDevelopers!();
    return devs.find((d) => d.id === id) || null;
  },

  // Indie Submissions
  async getIndieSubmissions(): Promise<IndieSubmission[]> {
    const stored = read<IndieSubmission[]>(K.submissions, []);
    if (stored.length === 0) {
      write(K.submissions, INITIAL_SUBMISSIONS);
      return INITIAL_SUBMISSIONS;
    }
    return stored;
  },

  async submitIndieGame(
    submissionData: Omit<IndieSubmission, 'id' | 'status' | 'submittedAt'>
  ): Promise<IndieSubmission> {
    const stored = read<IndieSubmission[]>(K.submissions, []);
    const submissions = stored.length > 0 ? stored : [...INITIAL_SUBMISSIONS];
    const newSubmission: IndieSubmission = {
      ...submissionData,
      id: 'sub-' + Date.now(),
      status: 'submitted',
      submittedAt: new Date().toISOString(),
    };
    submissions.unshift(newSubmission);
    write(K.submissions, submissions);

    // Register or update developer profile in verified roster
    const devs = read<DeveloperProfile[]>(K.developers, []);
    if (!devs.some((d) => d.id === submissionData.developerId)) {
      devs.push({
        id: submissionData.developerId,
        name: submissionData.developerName,
        teamName: submissionData.developerName,
        bio: `Independent game developer creating browser experiences.`,
        createdAt: new Date().toISOString(),
        publishedGamesCount: 0,
        verified: true,
      });
      write(K.developers, devs);
    }

    return newSubmission;
  },

  async updateIndieSubmissionStatus(
    id: string,
    status: IndieSubmissionStatus,
    reviewNotes?: string
  ): Promise<boolean> {
    const currentUser = read<UserProfile | null>(K.user, null);
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error('Unauthorized: Only administrators can review and approve submissions.');
    }

    const stored = read<IndieSubmission[]>(K.submissions, []);
    const submissions = stored.length > 0 ? stored : [...INITIAL_SUBMISSIONS];
    const idx = submissions.findIndex((s) => s.id === id);
    if (idx === -1) return false;

    submissions[idx].status = status;
    submissions[idx].reviewedAt = new Date().toISOString();
    if (reviewNotes !== undefined) {
      submissions[idx].reviewNotes = reviewNotes;
    }
    write(K.submissions, submissions);

    // If approved, create/publish the game automatically into custom_games with isIndie=true
    if (status === 'approved') {
      const sub = submissions[idx];
      const custom = read<Game[]>(K.customGames, []);
      const gameId = 'indie-' + sub.id;
      const existingGameIdx = custom.findIndex((g) => g.id === gameId);

      const gameObj: Game = {
        id: gameId,
        title: sub.title,
        desc: sub.desc,
        tags: ['Indie', sub.gameType.toUpperCase(), sub.engine],
        categories: sub.categories,
        emoji: '🎮',
        bg: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
        gameType: sub.gameType,
        engine: sub.engine,
        entryPoint: sub.embedUrl || sub.entryPoint || `./games/impossible-trophy/index.html`,
        version: sub.version || '1.0.0',
        supportedControls: sub.supportedControls,
        orientation: sub.orientation,
        status: 'published',
        playable: true,
        isNew: true,
        isIndie: true,
        developerId: sub.developerId,
        developerName: sub.developerName,
        screenshots: sub.screenshots || [],
        htmlContent: sub.htmlContent,
        embedUrl: sub.embedUrl,
        uploadMethod: sub.uploadMethod,
        packageZipName: sub.packageZipName,
      };

      if (existingGameIdx !== -1) {
        custom[existingGameIdx] = gameObj;
      } else {
        custom.push(gameObj);
      }
      write(K.customGames, custom);
      realtime.emitGameUpdate(gameObj);
    }

    return true;
  },

  // Voting & Social Ratings
  async voteGame(gameId: string): Promise<{ voteCount: number; hasVoted: boolean }> {
    const cleanId = normalizeGameId(gameId);
    const user = read<UserProfile | null>(K.user, null) || getGuestProfile();

    interface StoredVote {
      gameId: string;
      userId: string;
      createdAt: string;
    }

    const votes = read<StoredVote[]>(K.votes, []);
    const existingIdx = votes.findIndex(
      (v) => normalizeGameId(v.gameId) === cleanId && v.userId === user.id
    );

    let hasVoted = false;
    if (existingIdx !== -1) {
      // Toggle off / remove vote
      votes.splice(existingIdx, 1);
      hasVoted = false;
    } else {
      // Add vote (1 per user per game strictly enforced)
      votes.push({ gameId: cleanId, userId: user.id, createdAt: new Date().toISOString() });
      hasVoted = true;
    }

    write(K.votes, votes);
    const count = votes.filter((v) => normalizeGameId(v.gameId) === cleanId).length;
    return { voteCount: count, hasVoted };
  },

  async rateGame(
    gameId: string,
    rating: number
  ): Promise<{ averageRating: number; ratingCount: number }> {
    const cleanId = normalizeGameId(gameId);
    const user = read<UserProfile | null>(K.user, null) || getGuestProfile();

    if (rating < 1 || rating > 5) {
      throw new Error('Rating must be between 1 and 5 stars.');
    }

    interface StoredRating {
      gameId: string;
      userId: string;
      rating: number;
      createdAt: string;
    }

    const ratings = read<StoredRating[]>(K.ratings, []);
    const existingIdx = ratings.findIndex(
      (r) => normalizeGameId(r.gameId) === cleanId && r.userId === user.id
    );

    if (existingIdx !== -1) {
      ratings[existingIdx].rating = rating;
      ratings[existingIdx].gameId = cleanId;
      ratings[existingIdx].createdAt = new Date().toISOString();
    } else {
      ratings.push({ gameId: cleanId, userId: user.id, rating, createdAt: new Date().toISOString() });
    }

    write(K.ratings, ratings);
    const gameRatings = ratings.filter((r) => normalizeGameId(r.gameId) === cleanId);
    const avg =
      gameRatings.reduce((sum, r) => sum + r.rating, 0) / (gameRatings.length || 1);

    return {
      averageRating: Math.round(avg * 10) / 10,
      ratingCount: gameRatings.length,
    };
  },

  async getGameSocialMetrics(gameId: string): Promise<GameSocialMetrics> {
    const cleanId = normalizeGameId(gameId);
    const user = read<UserProfile | null>(K.user, null) || getGuestProfile();
    const votes = read<{ gameId: string; userId: string }[]>(K.votes, []);
    const ratings = read<{ gameId: string; userId: string; rating: number }[]>(K.ratings, []);

    const gameVotes = votes.filter((v) => normalizeGameId(v.gameId) === cleanId);
    const gameRatings = ratings.filter((r) => normalizeGameId(r.gameId) === cleanId);

    const hasVoted = user ? gameVotes.some((v) => v.userId === user.id) : false;
    const userRating = user ? gameRatings.find((r) => r.userId === user.id)?.rating : undefined;

    const avg =
      gameRatings.length > 0
        ? gameRatings.reduce((sum, r) => sum + r.rating, 0) / gameRatings.length
        : 0;

    return {
      gameId: cleanId,
      voteCount: gameVotes.length,
      averageRating: Math.round(avg * 10) / 10,
      ratingCount: gameRatings.length,
      hasVoted,
      userRating,
    };
  },

  // Promotions & Advertisement System (Left empty until real-time ad network or advertiser is connected at a later stage)
  async getPromotions(placement?: AdPlacement, includeInactive?: boolean): Promise<PromotionCampaign[]> {
    const stored = read<PromotionCampaign[]>(K.promotions, []);
    // Scrub any old test/mock campaigns so ad spaces are completely empty out-of-the-box
    const clean = stored.filter(
      (p) =>
        !p.id.startsWith('ad-alienware') &&
        !p.id.startsWith('ad-razer') &&
        !p.id.startsWith('ad-redbull') &&
        !p.id.startsWith('ad-discord') &&
        !p.id.startsWith('ad-unity') &&
        !p.id.startsWith('ad-steelseries') &&
        !p.id.startsWith('ad-logitech') &&
        !p.id.startsWith('promo-')
    );
    if (clean.length !== stored.length) {
      write(K.promotions, clean);
    }
    const candidates = includeInactive ? clean : clean.filter((p) => p.active);

    if (placement) {
      return candidates.filter((p) => p.placement === placement);
    }
    return candidates;
  },

  async savePromotion(promo: PromotionCampaign): Promise<PromotionCampaign> {
    const currentUser = read<UserProfile | null>(K.user, null);
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error('Unauthorized: Only administrators can create or edit promotions.');
    }

    const stored = read<PromotionCampaign[]>(K.promotions, []);
    const list = stored.length > 0 ? stored : [...INITIAL_PROMOTIONS];
    const idx = list.findIndex((p) => p.id === promo.id);

    if (idx !== -1) {
      list[idx] = promo;
    } else {
      list.push(promo);
    }

    write(K.promotions, list);
    return promo;
  },

  async deletePromotion(id: string): Promise<boolean> {
    const currentUser = read<UserProfile | null>(K.user, null);
    if (!currentUser || currentUser.role !== 'admin') {
      throw new Error('Unauthorized: Only administrators can delete promotions.');
    }

    const stored = read<PromotionCampaign[]>(K.promotions, []);
    const list = stored.length > 0 ? stored : [...INITIAL_PROMOTIONS];
    const filtered = list.filter((p) => p.id !== id);
    write(K.promotions, filtered);
    return true;
  },

  async recordAdClick(id: string): Promise<void> {
    const stored = read<PromotionCampaign[]>(K.promotions, []);
    const list = stored.length > 0 ? stored : [...INITIAL_PROMOTIONS];
    const idx = list.findIndex((p) => p.id === id);
    if (idx !== -1) {
      list[idx].clickCount = (list[idx].clickCount || 0) + 1;
      write(K.promotions, list);
    }
  },
};
