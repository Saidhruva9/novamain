/**
 * NOVA Real-Time Event & Cross-Tab Synchronization
 *
 * Supports dual-mode real-time events:
 * 1. Supabase Realtime (WebSockets) when connected to a live Supabase project.
 * 2. Native Browser BroadcastChannel for instant multi-tab sync in local development.
 */

import { supabase, isSupabaseConfigured } from './supabase';

type RealtimeCallback<T> = (payload: T) => void;

class NovaRealtimeBus {
  private broadcastChannel: BroadcastChannel | null = null;
  private scoreListeners: Set<RealtimeCallback<any>> = new Set();
  private gameListeners: Set<RealtimeCallback<any>> = new Set();

  constructor() {
    // 1. Initialize local cross-tab BroadcastChannel
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      try {
        this.broadcastChannel = new BroadcastChannel('nova_realtime_events');
        this.broadcastChannel.onmessage = (event) => {
          const { type, data } = event.data || {};
          if (type === 'SCORE_SUBMITTED') {
            this.scoreListeners.forEach((cb) => cb(data));
          } else if (type === 'GAME_UPDATED') {
            this.gameListeners.forEach((cb) => cb(data));
          }
        };
      } catch (err) {
        console.warn('[Realtime] BroadcastChannel unavailable:', err);
      }
    }

    // 2. Initialize Supabase Realtime WebSockets if configured
    if (isSupabaseConfigured && supabase) {
      try {
        supabase
          .channel('public:nova-live')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'scores' },
            (payload) => {
              const row = (payload.new || payload.old) as any;
              if (!row) return;
              const normalized = {
                ...row,
                id: row.id,
                gameId: row.game_id || row.gameId,
                userId: row.user_id || row.userId,
                score: Number(row.score || 0),
                createdAt: row.created_at || row.createdAt,
              };
              this.scoreListeners.forEach((cb) => cb(normalized));
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'temporary_scores' },
            (payload) => {
              const row: any = payload.new && Object.keys(payload.new).length > 0 ? payload.new : payload.old || {};
              const normalized = {
                ...row,
                gameId: row.game_id || row.gameId,
                userId: row.guest_session_id || row.user_id || row.userId,
                score: Number(row.score || 0),
                createdAt: row.updated_at || row.created_at || row.createdAt,
              };
              this.scoreListeners.forEach((cb) => cb(normalized));
            }
          )
          .on(
            'postgres_changes',
            { event: 'DELETE', schema: 'public', table: 'guest_sessions' },
            (payload) => {
              this.scoreListeners.forEach((cb) => cb({ deletedSession: payload.old }));
            }
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'games' },
            (payload) => {
              this.gameListeners.forEach((cb) => cb(payload.new || payload.old));
            }
          )
          .subscribe();
      } catch (err) {
        console.warn('[Realtime] Supabase Realtime subscription error:', err);
      }
    }
  }

  /**
   * Broadcast a newly saved score to all active tabs and subscribers
   */
  emitScore(scoreData: any) {
    this.scoreListeners.forEach((cb) => cb(scoreData));
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({ type: 'SCORE_SUBMITTED', data: scoreData });
    }
  }

  /**
   * Broadcast game publication / updates
   */
  emitGameUpdate(gameData: any) {
    this.gameListeners.forEach((cb) => cb(gameData));
    if (this.broadcastChannel) {
      this.broadcastChannel.postMessage({ type: 'GAME_UPDATED', data: gameData });
    }
  }

  /**
   * Subscribe to real-time high score submissions
   */
  onScore(callback: RealtimeCallback<any>): () => void {
    this.scoreListeners.add(callback);
    return () => {
      this.scoreListeners.delete(callback);
    };
  }

  /**
   * Subscribe to real-time game status updates (e.g. published/unpublished)
   */
  onGameUpdate(callback: RealtimeCallback<any>): () => void {
    this.gameListeners.add(callback);
    return () => {
      this.gameListeners.delete(callback);
    };
  }
}

export const realtime = new NovaRealtimeBus();
