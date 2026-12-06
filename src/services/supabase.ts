import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { DataService, PlayRecord, UserProfile, UserRole, LeaderboardEntry } from './types';
import { Game } from '../types/game';
import { GAMES, getGame } from '../data/games';
import { DeveloperProfile, IndieSubmission, IndieSubmissionStatus } from '../types/indie';
import { PromotionCampaign, AdPlacement } from '../types/ads';
import { GameSocialMetrics } from '../types/voting';
import { localService, normalizeGameId } from './localService';

export const supabaseConfigured = isSupabaseConfigured;

// Serialize cloud score syncs per game so rapid live ticks never race into duplicate rows
const cloudScoreChains = new Map<string, Promise<void>>();

export const supabaseService: DataService | null = isSupabaseConfigured && supabase
  ? {
      async getUser(): Promise<UserProfile | null> {
        if (!supabase) return null;
        try {
          const { data: { session }, error } = await supabase.auth.getSession();
          if (error || !session?.user) return null;

          const { data: profile, error: pError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (pError || !profile) {
            return {
              id: session.user.id,
              email: session.user.email,
              username: session.user.email?.split('@')[0] || 'player',
              displayName: session.user.email?.split('@')[0] || 'Player',
              role: (session.user.user_metadata?.role as UserRole) || 'player',
            };
          }

          return {
            id: profile.id,
            email: session.user.email,
            username: profile.username,
            displayName: profile.display_name || profile.username,
            avatarUrl: profile.avatar_url,
            role: profile.role as UserRole,
            createdAt: profile.created_at,
          };
        } catch (err) {
          console.warn('[NOVA Supabase] getUser failed:', err);
          return null;
        }
      },

      async signIn(name: string, role: UserRole = 'player'): Promise<UserProfile> {
        return {
          id: 'dev-' + Date.now(),
          username: name.toLowerCase(),
          displayName: name,
          role,
        };
      },

      async signInWithEmail(email: string, password: string): Promise<UserProfile> {
        if (!supabase) throw new Error('Supabase not configured');
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        if (!data.user) throw new Error('No user returned after sign in');

        const { data: profile } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        return {
          id: data.user.id,
          email: data.user.email,
          username: profile?.username || email.split('@')[0],
          displayName: profile?.display_name || profile?.username || email.split('@')[0],
          avatarUrl: profile?.avatar_url,
          role: (profile?.role as UserRole) || (data.user.user_metadata?.role as UserRole) || 'player',
        };
      },

      async signUpWithEmail(
        email: string,
        password: string,
        username: string,
        _role: UserRole = 'player'
      ): Promise<UserProfile> {
        if (!supabase) throw new Error('Supabase not configured');
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username,
              display_name: username,
              role: 'player',
            },
          },
        });
        if (error) throw error;
        if (!data.user) throw new Error('Sign up failed');

        // Ensure user explicitly signs in after creating their account
        if (data.session) {
          await supabase.auth.signOut();
        }

        return {
          id: data.user.id,
          email: data.user.email,
          username,
          displayName: username,
          role: 'player',
        };
      },

      async signOut(): Promise<void> {
        if (supabase) {
          await supabase.auth.signOut();
        }
      },

      async getFavourites(): Promise<string[]> {
        let localFavs: string[] = [];
        try {
          localFavs = (await localService.getFavourites()).map(normalizeGameId);
        } catch {}

        if (!supabase) return Array.from(new Set(localFavs));

        try {
          const { data: user } = await supabase.auth.getUser();
          if (user?.user) {
            const { data, error } = await supabase
              .from('favourites')
              .select('game_id')
              .eq('user_id', user.user.id);
            if (!error && data) {
              const cloudFavs = data.map((r: { game_id: string }) => normalizeGameId(r.game_id));
              return Array.from(new Set([...localFavs, ...cloudFavs]));
            }
          }
        } catch {}

        return Array.from(new Set(localFavs));
      },

      async toggleFavourite(gameId: string): Promise<string[]> {
        const cleanId = normalizeGameId(gameId);
        // 1. Always update localService first so the UI responds immediately and persists!
        let updatedFavs: string[] = [];
        try {
          updatedFavs = await localService.toggleFavourite(cleanId);
        } catch {
          updatedFavs = [];
        }

        // 2. If signed in with Supabase Auth, sync to Cloud DB
        if (supabase) {
          try {
            const { data: user } = await supabase.auth.getUser();
            if (user?.user) {
              const isFav = updatedFavs.includes(cleanId);
              if (isFav) {
                await supabase.from('favourites').upsert(
                  { game_id: cleanId, user_id: user.user.id },
                  { onConflict: 'user_id,game_id' }
                );
              } else {
                const aliases = cleanId === 'cyber-surge' ? ['cyber-surge', 'sample', 'cybersurge'] : [cleanId];
                await supabase
                  .from('favourites')
                  .delete()
                  .in('game_id', aliases)
                  .eq('user_id', user.user.id);
              }
            }
          } catch (err) {
            console.warn('[NOVA Supabase] Failed to sync favourite to cloud:', err);
          }
        }

        return updatedFavs;
      },

      async getRecent(): Promise<PlayRecord[]> {
        const localRecent = await localService.getRecent().catch(() => []);
        if (!supabase) return localRecent;

        try {
          const { data: userData } = await supabase.auth.getUser();
          if (!userData?.user) return localRecent;

          const { data, error } = await supabase
            .from('game_plays')
            .select('game_id, played_at')
            .eq('user_id', userData.user.id)
            .order('played_at', { ascending: false })
            .limit(30);

          if (error || !data) return localRecent;

          const cloudRecent: PlayRecord[] = data.map((d: { game_id: string; played_at: string }) => ({
            gameId: normalizeGameId(d.game_id),
            at: new Date(d.played_at).getTime(),
          }));

          const latestByGame = new Map<string, PlayRecord>();
          for (const r of [...localRecent, ...cloudRecent]) {
            const gid = normalizeGameId(r.gameId);
            const prev = latestByGame.get(gid);
            if (!prev || r.at > prev.at) {
              latestByGame.set(gid, { gameId: gid, at: r.at });
            }
          }
          return Array.from(latestByGame.values())
            .sort((a, b) => b.at - a.at)
            .slice(0, 30);
        } catch {
          return localRecent;
        }
      },

      async recordPlay(gameId: string): Promise<void> {
        const cleanId = normalizeGameId(gameId);
        await localService.recordPlay(cleanId).catch(() => {});
        if (!supabase) return;
        try {
          const { data: user } = await supabase.auth.getUser();
          if (!user.user) return;

          await supabase.from('game_plays').insert({
            game_id: cleanId,
            user_id: user.user.id,
          });
        } catch {
          // Non-fatal: already recorded locally
        }
      },

      async getBests(): Promise<Record<string, number>> {
        const localBests = await localService.getBests();
        if (!supabase) return localBests;

        try {
          const { data: userData } = await supabase.auth.getUser();
          if (!userData?.user) return localBests;

          const { data, error } = await supabase
            .from('scores')
            .select('game_id, score')
            .eq('user_id', userData.user.id)
            .order('score', { ascending: false });

          if (error || !data) return localBests;

          const bests: Record<string, number> = { ...localBests };
          for (const row of data) {
            const nk = normalizeGameId(row.game_id);
            if (!bests[nk] || Number(row.score) > bests[nk]) {
              bests[nk] = Number(row.score);
            }
          }
          return bests;
        } catch {
          return localBests;
        }
      },

      async saveScore(
        gameId: string,
        score: number,
        sessionToken?: string,
        sessionDurationSec?: number
      ): Promise<void> {
        const cleanId = normalizeGameId(gameId);
        const cleanIntScore = Math.floor(score);
        if (!Number.isFinite(cleanIntScore) || cleanIntScore <= 0) return;

        // 1. Immediately record in local storage and broadcast via realtime.emitScore
        // This guarantees instant, flicker-free personal best and leaderboard updates for offline/fallback mode
        await localService.saveScore(cleanId, cleanIntScore, sessionToken, sessionDurationSec);

        // 2. Persist to Supabase Cloud sequentially per game if user is authenticated
        if (supabase) {
          const prevChain = cloudScoreChains.get(cleanId) || Promise.resolve();
          const nextChain = prevChain
            .catch(() => {})
            .then(async () => {
              if (!supabase) return;
              try {
                const { data: user } = await supabase.auth.getUser();
                if (!user?.user) return;

                const cleanScore = Math.floor(score);
                if (!Number.isFinite(cleanScore) || cleanScore <= 0) return;

                const aliases = cleanId === 'cyber-surge' ? ['cyber-surge', 'sample', 'cybersurge'] : [cleanId];
                const { data: existingRows } = await supabase
                  .from('scores')
                  .select('id, score')
                  .eq('user_id', user.user.id)
                  .in('game_id', aliases)
                  .order('score', { ascending: false })
                  .limit(1);

                const highestPrev = existingRows && existingRows.length > 0 ? Number(existingRows[0].score) : 0;

                if (!existingRows || existingRows.length === 0) {
                  const { error } = await supabase.from('scores').insert({
                    game_id: cleanId,
                    user_id: user.user.id,
                    score: cleanScore,
                    session_token: sessionToken,
                    verified: false,
                    session_duration_sec: sessionDurationSec || 60,
                  });
                  if (error) {
                    console.warn('[NOVA Supabase] Score cloud insert notice:', error.message);
                  }
                } else if (cleanScore > highestPrev) {
                  const { error: updateErr } = await supabase
                    .from('scores')
                    .update({
                      game_id: cleanId,
                      score: cleanScore,
                      session_token: sessionToken,
                      session_duration_sec: sessionDurationSec || 60,
                      created_at: new Date().toISOString(),
                    })
                    .eq('id', existingRows[0].id);

                  if (updateErr) {
                    await supabase.from('scores').insert({
                      game_id: cleanId,
                      user_id: user.user.id,
                      score: cleanScore,
                      session_token: sessionToken,
                      verified: false,
                      session_duration_sec: sessionDurationSec || 60,
                    });
                  }
                }
              } catch (err) {
                console.warn('[NOVA Supabase] Score cloud sync error:', err);
              }
            });
          cloudScoreChains.set(cleanId, nextChain);
          await nextChain;
        }
      },

      async getLeaderboard(gameId?: string, limit = 50): Promise<LeaderboardEntry[]> {
        const cleanTargetId = normalizeGameId(gameId);
        const localEntries = localService.getLeaderboard ? await localService.getLeaderboard(cleanTargetId, limit) : [];
        if (!supabase) return localEntries;

        try {
          // Query the leaderboards view (which safely joins scores with profiles)
          // Fetch larger limit when 'all' to ensure diverse game representation across all titles
          const fetchLimit = !cleanTargetId || cleanTargetId === 'all' ? Math.max(limit * 5, 200) : limit;

          let query = supabase
            .from('leaderboards')
            .select('*')
            .order('score', { ascending: false })
            .limit(fetchLimit);

          if (cleanTargetId && cleanTargetId !== 'all') {
            const aliases = cleanTargetId === 'cyber-surge' ? ['cyber-surge', 'sample', 'cybersurge'] : [cleanTargetId];
            query = query.in('game_id', aliases);
          }

          const { data, error } = await query;
          if (error || !data) {
            return localEntries;
          }

          const dbEntries: LeaderboardEntry[] = data
            .filter((d: any) => Number(d.score) > 0)
            .map((d: any, idx: number) => ({
              id: d.score_id || d.id || `sc-db-${idx}`,
              rank: idx + 1,
              gameId: normalizeGameId(d.game_id),
              userId: d.user_id || '',
              username: d.username || 'player',
              displayName: d.display_name || d.username || 'Player',
              score: Number(d.score),
              sessionDurationSec: d.session_duration_sec,
              verified: d.verified ?? true,
              createdAt: d.created_at || new Date().toISOString(),
            }));

          const filtered =
            cleanTargetId && cleanTargetId !== 'all'
              ? dbEntries.filter((e) => normalizeGameId(e.gameId) === cleanTargetId)
              : dbEntries;

          return filtered.slice(0, limit).map((e, idx) => ({ ...e, rank: idx + 1 }));
        } catch (err) {
          console.warn('[NOVA Supabase] getLeaderboard fallback to local:', err);
          return localEntries;
        }
      },

      async getGames(includeDrafts = false): Promise<Game[]> {
        let dbGames: Game[] = [];
        if (supabase) {
          try {
            let query = supabase.from('games').select('*');
            if (!includeDrafts) {
              query = query.eq('status', 'published');
            }
            const { data, error } = await query;
            if (!error && data) {
              dbGames = data.map((d: any) => ({
                id: d.id,
                title: d.title,
                desc: d.description || d.desc || '',
                tags: d.tags || [],
                categories: d.categories || [],
                gameType: d.game_type || '2d',
                engine: d.engine || 'canvas',
                entryPoint: d.entry_point || 'index.html',
                version: d.version || '1.0.0',
                supportedControls: d.supported_controls || ['keyboard', 'touch', 'mouse'],
                orientation: d.orientation || 'portrait',
                status: d.status || 'published',
                assetLocation: d.asset_location,
                thumbnailUrl: d.thumbnail_url,
                emoji: d.emoji || '🎮',
                bg: d.bg_gradient || d.bg,
                playable: d.playable ?? true,
                isNew: d.is_new ?? false,
                trending: d.trending ?? false,
                isIndie: d.is_indie ?? false,
                developerId: d.developer_id,
                developerName: d.developer_name,
                rankingStrategy: d.ranking_strategy || 'higher_is_better',
                scoreUnit: d.score_unit || 'pts',
                voteCount: d.vote_count || 0,
                rating: d.rating || 0,
                ratingCount: d.rating_count || 0,
                uploadMethod: d.upload_method || 'raw_code',
                embedUrl: d.embed_url,
                codeBundle: d.code_bundle,
                htmlContent: d.code_bundle,
                bundleBlobId: d.bundle_blob_id,
              }));
            }
          } catch (err) {
            console.warn('[NOVA Supabase] getGames query failed:', err);
          }
        }

        // Fetch local custom games
        let localCustomGames: Game[] = [];
        try {
          localCustomGames = await localService.getGames(includeDrafts);
        } catch {}

        // Merge DB games, local custom games, and built-in catalog with clean deduplication
        const normalizeId = (id: string) => (id === 'sample' || id === 'cybersurge' ? 'cyber-surge' : id);
        let localDeletedIds = new Set<string>();
        try {
          const rawDel = localStorage.getItem('nova.deleted_games');
          if (rawDel) {
            const arr = JSON.parse(rawDel);
            if (Array.isArray(arr)) localDeletedIds = new Set(arr.map((x) => normalizeId(String(x))));
          }
        } catch {}
        const archivedIds = new Set<string>(localDeletedIds);
        for (const g of dbGames) {
          if (g.status === 'archived') archivedIds.add(normalizeId(g.id));
        }

        const seenIds = new Set<string>();
        const merged: Game[] = [];

        for (const g of dbGames) {
          const norm = normalizeId(g.id);
          if (archivedIds.has(norm) || g.status === 'archived') continue;
          // Skip orphaned legacy SQL seed entry without an actual bundle or asset folder
          if (norm === 'neon-surge' && !g.codeBundle && !g.embedUrl) continue;
          if (!seenIds.has(norm)) {
            seenIds.add(norm);
            merged.push(norm === 'cyber-surge' && g.id !== 'cyber-surge' ? { ...g, id: 'cyber-surge' } : g);
          }
        }

        for (const g of localCustomGames) {
          const norm = normalizeId(g.id);
          if (archivedIds.has(norm) || g.status === 'archived') continue;
          if (!seenIds.has(norm)) {
            seenIds.add(norm);
            merged.push(norm === 'cyber-surge' && g.id !== 'cyber-surge' ? { ...g, id: 'cyber-surge' } : g);
          }
        }

        for (const g of GAMES) {
          const norm = normalizeId(g.id);
          if (archivedIds.has(norm) || g.status === 'archived') continue;
          if (!seenIds.has(norm)) {
            seenIds.add(norm);
            merged.push(norm === 'cyber-surge' && g.id !== 'cyber-surge' ? { ...g, id: 'cyber-surge' } : g);
          }
        }

        return includeDrafts ? merged : merged.filter((g) => g.status === 'published');
      },

      async getGame(id: string): Promise<Game | null> {
        if (!id) return null;
        const cleanId = normalizeGameId(id.trim().toLowerCase());

        try {
          const rawDel = localStorage.getItem('nova.deleted_games');
          if (rawDel) {
            const arr = JSON.parse(rawDel);
            if (Array.isArray(arr) && arr.map((x) => normalizeGameId(String(x))).includes(cleanId)) {
              return null;
            }
          }
        } catch {}

        // 1. Cloud DB check (respects archived/deleted built-ins and custom games)
        if (supabase) {
          try {
            const { data: d, error } = await supabase
              .from('games')
              .select('*')
              .or(`id.eq.${cleanId},id.eq.${cleanId.replace(/-/g, '')}`)
              .limit(1)
              .maybeSingle();

            if (!error && d) {
              if (d.status === 'archived') return null;
              return {
                id: normalizeGameId(d.id),
                title: d.title,
                desc: d.description || d.desc || '',
                tags: d.tags || [],
                categories: d.categories || [],
                gameType: d.game_type || '2d',
                engine: d.engine || 'canvas',
                entryPoint: d.entry_point || 'index.html',
                version: d.version || '1.0.0',
                supportedControls: d.supported_controls || ['keyboard', 'touch', 'mouse'],
                orientation: d.orientation || 'portrait',
                status: d.status || 'published',
                assetLocation: d.asset_location,
                thumbnailUrl: d.thumbnail_url,
                emoji: d.emoji || '🎮',
                bg: d.bg_gradient || d.bg,
                playable: d.playable ?? true,
                isNew: d.is_new ?? false,
                trending: d.trending ?? false,
                isIndie: d.is_indie ?? false,
                developerId: d.developer_id,
                developerName: d.developer_name,
                rankingStrategy: d.ranking_strategy || 'higher_is_better',
                scoreUnit: d.score_unit || 'pts',
                voteCount: d.vote_count || 0,
                rating: d.rating || 0,
                ratingCount: d.rating_count || 0,
                uploadMethod: d.upload_method || 'raw_code',
                embedUrl: d.embed_url,
                codeBundle: d.code_bundle,
                htmlContent: d.code_bundle,
                bundleBlobId: d.bundle_blob_id,
              } as Game;
            }
          } catch (err) {
            console.warn('[NOVA Supabase] getGame query failed:', err);
          }
        }

        // 2. Built-in catalog check with alias resolution
        const builtIn = getGame(cleanId);
        if (builtIn) return builtIn;

        // 3. Fallback to localService custom games
        try {
          if (localService.getGame) {
            const local = await localService.getGame(cleanId);
            if (local) return local;
          }
        } catch {}

        return null;
      },

      async publishGame(gameId: string, publish: boolean): Promise<boolean> {
        const cleanId = normalizeGameId(gameId);
        const nextStatus = publish ? 'published' : 'draft';

        try {
          if (localService.publishGame) {
            await localService.publishGame(cleanId, publish).catch(() => {});
          }
        } catch {}

        if (!supabase) return true;

        const builtIn = getGame(cleanId);
        if (builtIn) {
          // Upsert full built-in record so publish/draft status persists in Supabase even if not previously in DB
          const { error } = await supabase.from('games').upsert({
            id: builtIn.id,
            title: builtIn.title,
            description: builtIn.desc,
            tags: builtIn.tags,
            categories: builtIn.categories,
            game_type: builtIn.gameType,
            engine: builtIn.engine,
            entry_point: builtIn.entryPoint,
            version: builtIn.version,
            supported_controls: builtIn.supportedControls,
            orientation: builtIn.orientation,
            emoji: builtIn.emoji,
            bg_gradient: builtIn.bg,
            playable: builtIn.playable ?? true,
            is_new: builtIn.isNew ?? false,
            trending: builtIn.trending ?? false,
            is_indie: builtIn.isIndie ?? false,
            status: nextStatus,
            updated_at: new Date().toISOString(),
          });
          if (error) {
            console.error('[NOVA Supabase] Failed to publish/unpublish built-in game:', error);
            throw error;
          }
          return true;
        }

        const { error } = await supabase
          .from('games')
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq('id', gameId);

        if (error) {
          console.error('[NOVA Supabase] Failed to publish/unpublish game:', error);
          throw error;
        }
        return true;
      },

      async saveGame(game: Game): Promise<Game> {
        // 1. Always save to localService first to guarantee instant persistence
        try {
          if (localService.saveGame) {
            await localService.saveGame(game).catch(() => {});
          }
        } catch (e) {
          console.warn('[NOVA] Local game save:', e);
        }

        if (!supabase) return game;

        // 2. Persist to Supabase Cloud DB
        try {
          const codeBundle = game.codeBundle || game.htmlContent;
          const { error } = await supabase.from('games').upsert({
            id: game.id,
            title: game.title,
            description: game.desc,
            tags: game.tags,
            categories: game.categories,
            game_type: game.gameType,
            engine: game.engine,
            entry_point: game.entryPoint,
            version: game.version,
            supported_controls: game.supportedControls,
            orientation: game.orientation,
            status: game.status,
            asset_location: game.assetLocation,
            thumbnail_url: game.thumbnailUrl,
            emoji: game.emoji,
            bg_gradient: game.bg,
            playable: game.playable,
            is_new: game.isNew,
            trending: game.trending,
            is_indie: game.isIndie ?? false,
            developer_id: game.developerId,
            developer_name: game.developerName,
            upload_method: game.uploadMethod || 'raw_code',
            embed_url: game.embedUrl,
            code_bundle: codeBundle,
            bundle_blob_id: game.bundleBlobId,
            updated_at: new Date().toISOString(),
          });

          if (error) {
            console.warn('[NOVA Supabase] DB upsert failed (saved locally):', error);
          }
        } catch (err) {
          console.warn('[NOVA Supabase] Failed to save game to cloud:', err);
        }

        return game;
      },

      async deleteGame(gameId: string): Promise<boolean> {
        const cleanId = normalizeGameId(gameId);
        try {
          if (localService.deleteGame) {
            await localService.deleteGame(cleanId).catch(() => {});
          }
        } catch {}

        if (!supabase) return true;

        const builtIn = getGame(cleanId);
        if (builtIn) {
          // Persist archived tombstone in cloud DB so built-in games stay deleted across refreshes/devices
          const { error } = await supabase.from('games').upsert({
            id: builtIn.id,
            title: builtIn.title,
            entry_point: builtIn.entryPoint,
            status: 'archived',
            updated_at: new Date().toISOString(),
          });
          if (error) {
            console.error('[NOVA Supabase] Failed to archive built-in game:', error);
            throw error;
          }
          return true;
        }

        const { error } = await supabase.from('games').delete().eq('id', gameId);
        if (error) {
          console.error('[NOVA Supabase] Failed to delete game:', error);
          throw error;
        }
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

      // Developer Profiles
      async getDevelopers(): Promise<DeveloperProfile[]> {
        if (!supabase) return [];
        const { data, error } = await supabase
          .from('developers')
          .select('*')
          .order('name', { ascending: true });

        if (error || !data) return [];
        return data.map((d: any) => ({
          id: d.id,
          userId: d.user_id,
          name: d.name,
          teamName: d.team_name,
          avatarUrl: d.avatar_url,
          bio: d.bio,
          portfolioUrl: d.portfolio_url,
          socialLinks: d.social_links,
          publishedGamesCount: d.published_games_count || 1,
          createdAt: d.created_at,
        }));
      },

      async getDeveloper(id: string): Promise<DeveloperProfile | null> {
        if (!supabase) return null;
        const { data, error } = await supabase
          .from('developers')
          .select('*')
          .eq('id', id)
          .single();

        if (error || !data) return null;
        return {
          id: data.id,
          userId: data.user_id,
          name: data.name,
          teamName: data.team_name,
          avatarUrl: data.avatar_url,
          bio: data.bio,
          portfolioUrl: data.portfolio_url,
          socialLinks: data.social_links,
          publishedGamesCount: data.published_games_count || 1,
          createdAt: data.created_at,
        };
      },

      // Indie Game Submissions
      async submitIndieGame(
        submissionData: Omit<IndieSubmission, 'id' | 'status' | 'submittedAt'>
      ): Promise<IndieSubmission> {
        if (!supabase) throw new Error('Supabase not configured');
        const newSubId = 'sub-' + Date.now();
        const insertPayload: Record<string, any> = {
          id: newSubId,
          developer_id: submissionData.developerId,
          developer_name: submissionData.developerName,
          developer_email: submissionData.developerEmail,
          team_name: submissionData.teamName,
          portfolio_url: submissionData.portfolioUrl,
          title: submissionData.title,
          desc: submissionData.desc,
          detailed_desc: submissionData.detailedDesc,
          categories: submissionData.categories,
          game_type: submissionData.gameType,
          engine: submissionData.engine,
          version: submissionData.version,
          supported_controls: submissionData.supportedControls,
          orientation: submissionData.orientation,
          thumbnail_url: submissionData.thumbnailUrl,
          package_zip_name: submissionData.packageZipName,
          entry_point: submissionData.entryPoint,
          upload_method: submissionData.uploadMethod || 'zip',
          embed_url: submissionData.embedUrl,
          code_bundle: submissionData.codeBundle || submissionData.htmlContent,
          bundle_blob_id: submissionData.bundleBlobId,
          status: 'submitted',
          submitted_at: new Date().toISOString(),
        };

        let { data, error } = await supabase.from('indie_submissions').insert(insertPayload).select().single();

        // Fallback if Supabase table hasn't added thumbnail_url column yet
        if (error && /thumbnail_url/i.test(error.message || '')) {
          const { thumbnail_url: _omit, ...legacyPayload } = insertPayload;
          ({ data, error } = await supabase.from('indie_submissions').insert(legacyPayload).select().single());
        }

        if (error) {
          console.error('[NOVA Supabase] Failed to submit indie game:', error);
          throw error;
        }

        return {
          ...submissionData,
          id: data.id,
          status: data.status,
          submittedAt: data.submitted_at,
        };
      },

      async getIndieSubmissions(): Promise<IndieSubmission[]> {
        if (!supabase) return [];
        const { data, error } = await supabase
          .from('indie_submissions')
          .select('*')
          .order('submitted_at', { ascending: false });

        if (error || !data) return [];
        return data.map((s: any) => ({
          id: s.id,
          developerId: s.developer_id,
          developerName: s.developer_name,
          developerEmail: s.developer_email,
          teamName: s.team_name,
          portfolioUrl: s.portfolio_url,
          title: s.title,
          desc: s.desc,
          detailedDesc: s.detailed_desc,
          categories: s.categories || [],
          gameType: s.game_type,
          engine: s.engine,
          version: s.version,
          supportedControls: s.supported_controls || [],
          orientation: s.orientation,
          thumbnailUrl: s.thumbnail_url,
          packageZipName: s.package_zip_name,
          entryPoint: s.entry_point,
          uploadMethod: s.upload_method || 'zip',
          embedUrl: s.embed_url,
          codeBundle: s.code_bundle,
          bundleBlobId: s.bundle_blob_id,
          status: s.status,
          reviewNotes: s.review_notes,
          submittedAt: s.submitted_at,
          reviewedAt: s.reviewed_at,
        }));
      },

      async updateIndieSubmissionStatus(
        id: string,
        status: IndieSubmissionStatus,
        reviewNotes?: string
      ): Promise<boolean> {
        if (!supabase) return false;
        const { data: sub, error: subError } = await supabase
          .from('indie_submissions')
          .update({
            status,
            review_notes: reviewNotes,
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', id)
          .select()
          .single();

        if (subError || !sub) {
          console.error('[NOVA Supabase] Failed to update submission status:', subError);
          throw subError;
        }

        // If approved, automatically register and publish into games table
        if (status === 'approved') {
          const gameId = 'indie-' + sub.id;
          await supabase.from('games').upsert({
            id: gameId,
            title: sub.title,
            description: sub.desc,
            tags: ['Indie', sub.game_type.toUpperCase(), sub.engine],
            categories: sub.categories || [],
            emoji: '🎮',
            thumbnail_url: sub.thumbnail_url,
            bg_gradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
            game_type: sub.game_type,
            engine: sub.engine,
            entry_point: sub.entry_point || './games/impossible-trophy/index.html',
            version: sub.version || '1.0.0',
            supported_controls: sub.supported_controls || ['keyboard'],
            orientation: sub.orientation || 'landscape',
            status: 'published',
            playable: true,
            is_new: true,
            is_indie: true,
            developer_id: sub.developer_id,
            developer_name: sub.developer_name,
            upload_method: sub.upload_method || 'zip',
            embed_url: sub.embed_url,
            code_bundle: sub.code_bundle,
            bundle_blob_id: sub.bundle_blob_id,
            updated_at: new Date().toISOString(),
          });
        }

        return true;
      },

      // Voting & Social Ratings
      async voteGame(gameId: string): Promise<{ voteCount: number; hasVoted: boolean }> {
        const cleanId = normalizeGameId(gameId);
        // 1. Always update local storage first so the vote toggles immediately
        let localRes = { voteCount: 0, hasVoted: false };
        try {
          if (localService.voteGame) {
            localRes = await localService.voteGame(cleanId);
          }
        } catch {}

        // 2. If signed in with Supabase, synchronize cloud state to match localRes.hasVoted
        if (supabase) {
          try {
            const { data: user } = await supabase.auth.getUser();
            if (user?.user) {
              if (localRes.hasVoted) {
                await supabase
                  .from('game_votes')
                  .upsert(
                    { game_id: cleanId, user_id: user.user.id },
                    { onConflict: 'game_id,user_id', ignoreDuplicates: true }
                  );
              } else {
                await supabase
                  .from('game_votes')
                  .delete()
                  .eq('game_id', cleanId)
                  .eq('user_id', user.user.id);
              }

              const { data: voteRows } = await supabase
                .from('game_votes')
                .select('id')
                .eq('game_id', cleanId);

              if (Array.isArray(voteRows)) {
                localRes.voteCount = Math.max(localRes.voteCount, voteRows.length);
              }
            }
          } catch (err) {
            console.warn('[NOVA Supabase] voteGame cloud sync error:', err);
          }
        }

        return localRes;
      },

      async rateGame(gameId: string, rating: number): Promise<{ averageRating: number; ratingCount: number }> {
        const cleanId = normalizeGameId(gameId);
        // 1. Always save locally first
        let localRes = { averageRating: rating, ratingCount: 1 };
        try {
          if (localService.rateGame) {
            localRes = await localService.rateGame(cleanId, rating);
          }
        } catch {}

        // 2. If signed in with Supabase, sync with cloud DB
        if (supabase) {
          try {
            const { data: user } = await supabase.auth.getUser();
            if (user?.user) {
              await supabase.from('game_ratings').upsert(
                {
                  game_id: cleanId,
                  user_id: user.user.id,
                  rating,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'game_id,user_id' }
              );

              const { data: ratings } = await supabase
                .from('game_ratings')
                .select('rating')
                .eq('game_id', cleanId);

              if (ratings && ratings.length > 0) {
                const avg = ratings.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / ratings.length;
                localRes = {
                  averageRating: Math.round(avg * 10) / 10,
                  ratingCount: ratings.length,
                };
              }
            }
          } catch (err) {
            console.warn('[NOVA Supabase] rateGame cloud sync error:', err);
          }
        }

        return localRes;
      },

      async getGameSocialMetrics(gameId: string): Promise<GameSocialMetrics> {
        const cleanId = normalizeGameId(gameId);
        let localMetrics: GameSocialMetrics = {
          gameId: cleanId,
          voteCount: 0,
          averageRating: 0,
          ratingCount: 0,
          hasVoted: false,
        };
        try {
          if (localService.getGameSocialMetrics) {
            localMetrics = await localService.getGameSocialMetrics(cleanId);
          }
        } catch {}

        if (!supabase) return localMetrics;

        try {
          const { data: user } = await supabase.auth.getUser();
          const [votesRes, ratingsRes, userVoteRes, userRatingRes] = await Promise.all([
            supabase.from('game_votes').select('id').eq('game_id', cleanId),
            supabase.from('game_ratings').select('rating').eq('game_id', cleanId),
            user?.user ? supabase.from('game_votes').select('id').eq('game_id', cleanId).eq('user_id', user.user.id).maybeSingle() : Promise.resolve({ data: null }),
            user?.user ? supabase.from('game_ratings').select('rating').eq('game_id', cleanId).eq('user_id', user.user.id).maybeSingle() : Promise.resolve({ data: null }),
          ]);

          const cloudVoteCount = Array.isArray(votesRes.data) ? votesRes.data.length : 0;
          const cloudRatings = ratingsRes.data || [];
          const cloudHasVoted = Boolean(userVoteRes.data);
          const cloudUserRating = userRatingRes.data ? (userRatingRes.data as any).rating : undefined;

          const voteCount = Math.max(localMetrics.voteCount, cloudVoteCount);
          let averageRating = localMetrics.averageRating;
          let ratingCount = localMetrics.ratingCount;

          if (cloudRatings.length > 0) {
            const avg = cloudRatings.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) / cloudRatings.length;
            averageRating = Math.round(avg * 10) / 10;
            ratingCount = cloudRatings.length;
          }

          return {
            gameId: cleanId,
            voteCount,
            averageRating,
            ratingCount,
            hasVoted: cloudHasVoted || localMetrics.hasVoted,
            userRating: cloudUserRating || localMetrics.userRating,
          };
        } catch (err) {
          console.warn('[NOVA Supabase] getGameSocialMetrics fallback to local:', err);
          return localMetrics;
        }
      },

      // Promotions & Advertisements
      async getPromotions(placement?: AdPlacement, includeInactive?: boolean): Promise<PromotionCampaign[]> {
        if (!supabase) return [];
        let query = supabase.from('promotions').select('*').order('priority', { ascending: false });

        if (!includeInactive) {
          query = query.eq('active', true);
        }
        if (placement) {
          query = query.eq('placement', placement);
        }

        const { data, error } = await query;
        if (error || !data) return [];
        return data.map((p: any) => ({
          id: p.id,
          title: p.title,
          desc: p.desc,
          imageUrl: p.image_url,
          ctaText: p.cta_text,
          targetUrl: p.target_url,
          placement: p.placement,
          active: p.active,
          isExternalAd: p.is_external_ad ?? true,
          advertiserName: p.advertiser_name,
          sponsorName: p.sponsor_name,
          badge: p.badge,
          adFormat: p.ad_format || 'direct_advertiser',
          adSnippet: p.ad_snippet,
          impressionCount: p.impression_count || 0,
          clickCount: p.click_count || 0,
        }));
      },

      async savePromotion(promo: PromotionCampaign): Promise<PromotionCampaign> {
        if (!supabase) throw new Error('Supabase not configured');
        const { error } = await supabase.from('promotions').upsert({
          id: promo.id,
          title: promo.title,
          desc: promo.desc,
          image_url: promo.imageUrl,
          cta_text: promo.ctaText,
          target_url: promo.targetUrl,
          placement: promo.placement,
          active: promo.active,
          badge: promo.badge,
          is_external_ad: promo.isExternalAd ?? true,
          advertiser_name: promo.advertiserName,
          sponsor_name: promo.sponsorName,
          ad_format: promo.adFormat,
          ad_snippet: promo.adSnippet,
          impression_count: promo.impressionCount || 0,
          click_count: promo.clickCount || 0,
          updated_at: new Date().toISOString(),
        });

        if (error) {
          console.error('[NOVA Supabase] Failed to save promotion:', error);
          throw error;
        }
        return promo;
      },

      async deletePromotion(id: string): Promise<boolean> {
        if (!supabase) return false;
        const { error } = await supabase.from('promotions').delete().eq('id', id);
        if (error) {
          console.error('[NOVA Supabase] Failed to delete promotion:', error);
          throw error;
        }
        return true;
      },

      async recordAdClick(id: string): Promise<void> {
        if (!supabase) return;
        const client = supabase;
        try {
          await client.rpc('increment_ad_click', { promo_id: id });
        } catch {
          const { data } = await client.from('promotions').select('click_count').eq('id', id).single();
          if (data) {
            await client.from('promotions').update({ click_count: (data.click_count || 0) + 1 }).eq('id', id);
          }
        }
      },
    }
  : null;
