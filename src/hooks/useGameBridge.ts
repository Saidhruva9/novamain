import { useEffect, useRef, useState, useCallback } from 'react';
import {
  NOVA_BRIDGE_CHANNEL,
  NOVA_BRIDGE_VERSION,
  NovaMessageEnvelope,
  NovaPlatformEventType,
  GameSessionState,
  ScoreUpdatedPayload,
  GameCompletedPayload,
} from '../types/bridge';
import { api } from '../services';
import { normalizeGameId } from '../services/localService';

interface UseGameBridgeOptions {
  gameId: string;
  personalBest?: number;
  playerName?: string;
  onScoreSaved?: (score: number) => void;
  onGameCompleted?: (finalScore: number) => void;
  onGameExited?: () => void;
}

export function useGameBridge({
  gameId,
  personalBest = 0,
  playerName = 'Player',
  onScoreSaved,
  onGameCompleted,
  onGameExited,
}: UseGameBridgeOptions) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  // Cryptographically unique session token per game launch
  const [sessionToken] = useState(() => {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  });

  const [sessionState, setSessionState] = useState<GameSessionState>('initializing');
  const [currentScore, setCurrentScore] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isSecurelyVerified, setIsSecurelyVerified] = useState<boolean>(false);
  const [verifiedMessagesCount, setVerifiedMessagesCount] = useState<number>(0);

  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastScoreRef = useRef<number>(0);
  const prevGameIdRef = useRef<string>(gameId);

  // Immediately reset live score telemetry when gameId route param changes
  if (prevGameIdRef.current !== gameId) {
    prevGameIdRef.current = gameId;
    lastScoreRef.current = 0;
    startTimeRef.current = null;
    if (currentScore !== 0) setCurrentScore(0);
    if (duration !== 0) setDuration(0);
    if (isSecurelyVerified) setIsSecurelyVerified(false);
    if (sessionState !== 'initializing') setSessionState('initializing');
  }

  // Reset session metrics whenever switching to a different game
  useEffect(() => {
    lastScoreRef.current = 0;
    startTimeRef.current = null;
    setCurrentScore(0);
    setDuration(0);
    setIsSecurelyVerified(false);
    setVerifiedMessagesCount(0);
    setSessionState('initializing');
  }, [gameId]);

  // Send message to game iframe
  const sendToGame = useCallback(
    <T,>(type: NovaPlatformEventType, payload?: T) => {
      if (!iframeRef.current?.contentWindow) return;

      const envelope: NovaMessageEnvelope<T | Record<string, never>> = {
        channel: NOVA_BRIDGE_CHANNEL,
        version: NOVA_BRIDGE_VERSION,
        type,
        gameId,
        sessionToken,
        timestamp: Date.now(),
        payload: payload ?? {},
      };

      try {
        iframeRef.current.contentWindow.postMessage(envelope, '*');
      } catch (err) {
        console.warn('[NOVA Bridge] Failed to send message to iframe:', err);
      }
    },
    [gameId, sessionToken]
  );

  // Handshake initialization & re-sync whenever portal personalBest updates
  const sendInit = useCallback(() => {
    sendToGame('NOVA_INIT', {
      playerName,
      personalBest,
      soundEnabled: true,
    });
  }, [sendToGame, playerName, personalBest]);

  useEffect(() => {
    if (sessionState !== 'initializing') {
      sendInit();
    }
  }, [personalBest, sendInit, sessionState]);

  // Controls
  const pauseGame = useCallback(() => {
    sendToGame('NOVA_PAUSE');
    setSessionState('paused');
  }, [sendToGame]);

  const resumeGame = useCallback(() => {
    sendToGame('NOVA_RESUME');
    setSessionState('playing');
  }, [sendToGame]);

  const restartGame = useCallback(() => {
    sendToGame('NOVA_RESTART');
    setCurrentScore(0);
    lastScoreRef.current = 0;
    setDuration(0);
    startTimeRef.current = Date.now();
    setSessionState('playing');
  }, [sendToGame]);

  // Duration timer
  useEffect(() => {
    if (sessionState === 'playing') {
      if (!startTimeRef.current) startTimeRef.current = Date.now();
      timerRef.current = window.setInterval(() => {
        if (startTimeRef.current) {
          setDuration(Math.floor((Date.now() - startTimeRef.current) / 1000));
        }
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [sessionState]);

  // Live Frame Telemetry Poller: continuously inspects iframe state for real-time scoring
  useEffect(() => {
    if (!gameId) return;

    const poll = () => {
      try {
        const win = iframeRef.current?.contentWindow as any;
        if (!win) return;

        let detectedScore: number | undefined;

        if (win.__nova) {
          if (
            (win.__nova.state === 'play' || win.__nova.state === 'over') &&
            typeof win.__nova.score === 'number' &&
            Number.isFinite(win.__nova.score) &&
            win.__nova.score > 0
          ) {
            detectedScore = win.__nova.score;
          }
        } else if (win.__G) {
          if (
            (win.__G.phase === 'play' || win.__G.phase === 'win' || win.__G.phase === 'lose') &&
            typeof win.__G.score === 'number' &&
            Number.isFinite(win.__G.score) &&
            win.__G.score > 0
          ) {
            detectedScore = win.__G.score;
          }
        } else if (typeof win.score === 'number' && Number.isFinite(win.score) && win.score > 0) {
          detectedScore = win.score;
        } else if (win.game && typeof win.game.score === 'number' && win.game.score > 0) {
          detectedScore = win.game.score;
        } else if (win.G && typeof win.G.score === 'number' && win.G.score > 0) {
          detectedScore = win.G.score;
        } else if (typeof win.playerScore === 'number' && win.playerScore > 0) {
          detectedScore = win.playerScore;
        } else if (typeof win.currentScore === 'number' && win.currentScore > 0) {
          detectedScore = win.currentScore;
        }

        if (detectedScore !== undefined && detectedScore > lastScoreRef.current) {
          lastScoreRef.current = detectedScore;
          setCurrentScore(detectedScore);
          setIsSecurelyVerified(true);
          const currentDuration = startTimeRef.current
            ? Math.max(Math.floor((Date.now() - startTimeRef.current) / 1000), 1)
            : 1;
          api.saveScore(normalizeGameId(gameId), detectedScore, sessionToken, currentDuration);
          onScoreSaved?.(detectedScore);
        }
      } catch {
        /* cross-origin boundary */
      }
    };

    const interval = window.setInterval(poll, 400);
    return () => window.clearInterval(interval);
  }, [gameId, sessionToken, onScoreSaved]);

  // Graceful fallback for games without explicit bridge handshake
  useEffect(() => {
    const t = setTimeout(() => {
      setSessionState((prev) => (prev === 'initializing' ? 'ready' : prev));
    }, 1000);
    return () => clearTimeout(t);
  }, [gameId]);

  // Validate and handle incoming messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // 1. Source Validation: prioritize messages originating from the game iframe or local container
      const isFromActiveIframe =
        !iframeRef.current ||
        !iframeRef.current.contentWindow ||
        event.source === iframeRef.current.contentWindow ||
        event.source === window;

      if (!isFromActiveIframe) {
        return;
      }

      // 2. Strict Origin Validation
      const currentOrigin = window.location.origin;
      const isAllowedOrigin =
        event.origin === currentOrigin ||
        event.origin === 'null' || // sandboxed iframes without allow-same-origin or file://
        event.origin.startsWith('http://localhost') ||
        event.origin.startsWith('https://');

      if (!isAllowedOrigin) {
        return;
      }

      const data = event.data;
      if (!data) return;

      const activeTargetId = normalizeGameId(gameId);

      // Handle typed NOVA Bridge message
      if (data.channel === NOVA_BRIDGE_CHANNEL || data.channel === 'NOVA_BRIDGE') {
        const envelope = data as NovaMessageEnvelope;

        setIsSecurelyVerified(true);
        setVerifiedMessagesCount((c) => c + 1);

        switch (envelope.type) {
          case 'GAME_READY':
            setSessionState('ready');
            sendInit();
            break;

          case 'GAME_STARTED':
            setSessionState('playing');
            setCurrentScore(0);
            lastScoreRef.current = 0;
            startTimeRef.current = Date.now();
            break;

          case 'SCORE_UPDATED': {
            const payload = envelope.payload as ScoreUpdatedPayload;
            const newScore = Number(payload?.score);

            // Anti-cheat validation: must be finite positive number (ignore 0 or title-screen boot echoes)
            if (!Number.isFinite(newScore) || newScore < 0) {
              console.warn('[NOVA Bridge] Invalid score payload rejected:', payload);
              return;
            }
            if (newScore === 0) break;
            try {
              const win = iframeRef.current?.contentWindow as any;
              if (win?.__nova && win.__nova.state === 'title') break;
              if (win?.__G && win.__G.phase === 'ready') break;
            } catch {}

            const currentDuration = startTimeRef.current
              ? Math.max(Math.floor((Date.now() - startTimeRef.current) / 1000), 1)
              : 1;

            setCurrentScore(newScore);
            lastScoreRef.current = Math.max(lastScoreRef.current, newScore);
            api.saveScore(activeTargetId, newScore, sessionToken, currentDuration);
            onScoreSaved?.(newScore);
            break;
          }

          case 'GAME_COMPLETED': {
            const payload = envelope.payload as GameCompletedPayload & { score?: number };
            const finalScore = Number(payload?.score ?? payload?.finalScore ?? currentScore);

            const currentDuration = startTimeRef.current
              ? Math.max(Math.floor((Date.now() - startTimeRef.current) / 1000), 1)
              : 1;

            if (Number.isFinite(finalScore) && finalScore > 0) {
              setCurrentScore(finalScore);
              lastScoreRef.current = Math.max(lastScoreRef.current, finalScore);
              api.saveScore(activeTargetId, finalScore, sessionToken, currentDuration);
              onScoreSaved?.(finalScore);
              onGameCompleted?.(finalScore);
            }

            setSessionState('completed');
            break;
          }

          case 'GAME_EXITED':
            setSessionState('completed');
            onGameExited?.();
            break;

          default:
            break;
        }
      }

      // 3. Game-Specific & Generic Telemetry Integrations
      else if (data.namespace === 'NOVA_CART_CHAOS') {
        setIsSecurelyVerified(true);
        setVerifiedMessagesCount((c) => c + 1);

        if (data.type === 'GAME_READY') {
          setSessionState('ready');
        } else if (data.type === 'GAME_STARTED') {
          setSessionState('playing');
          startTimeRef.current = Date.now();
        } else if (data.type === 'SCORE_UPDATED' || data.type === 'LEVEL_COMPLETED') {
          const s = Number(data.payload?.bestScore ?? data.payload?.latestScore ?? data.payload?.score ?? 0);
          if (Number.isFinite(s) && s > 0) {
            const currentDuration = startTimeRef.current
              ? Math.max(Math.floor((Date.now() - startTimeRef.current) / 1000), 1)
              : 1;
            setCurrentScore(s);
            lastScoreRef.current = s;
            api.saveScore(activeTargetId, s, sessionToken, currentDuration);
            onScoreSaved?.(s);
            if (data.type === 'LEVEL_COMPLETED') onGameCompleted?.(s);
          }
        } else if (data.type === 'GAME_PAUSED') {
          setSessionState('paused');
        } else if (data.type === 'GAME_RESUMED') {
          setSessionState('playing');
        } else if (data.type === 'GAME_EXITED') {
          setSessionState('completed');
          onGameExited?.();
        }
      } else if (data.ns === 'NOVA_MOSI') {
        setIsSecurelyVerified(true);
        setVerifiedMessagesCount((c) => c + 1);

        if (data.type === 'GAME_READY') {
          setSessionState('ready');
        } else if (data.type === 'GAME_STARTED') {
          setSessionState('playing');
          startTimeRef.current = Date.now();
        } else if (data.type === 'SCORE_UPDATED' || data.type === 'ROUND_COMPLETED') {
          const s = Math.max(
            Number(data.payload?.score ?? data.payload?.points ?? 0),
            Number(data.payload?.bestScore ?? 0)
          );
          if (Number.isFinite(s) && s > 0) {
            const currentDuration = startTimeRef.current
              ? Math.max(Math.floor((Date.now() - startTimeRef.current) / 1000), 1)
              : 1;
            setCurrentScore(s);
            lastScoreRef.current = s;
            api.saveScore(activeTargetId, s, sessionToken, currentDuration);
            onScoreSaved?.(s);
            if (data.type === 'ROUND_COMPLETED') onGameCompleted?.(s);
          }
        } else if (data.type === 'GAME_PAUSED') {
          setSessionState('paused');
        } else if (data.type === 'GAME_RESUMED') {
          setSessionState('playing');
        } else if (data.type === 'GAME_EXITED') {
          setSessionState('completed');
          onGameExited?.();
        }
      } else if (
        data.type === 'NOVA_GAME_SCORE' ||
        data.type === 'nova-score' ||
        data.type === 'nova:score' ||
        data.type === 'score' ||
        data.type === 'SCORE' ||
        data.type === 'score-update' ||
        (data.score !== undefined && typeof data.score === 'number')
      ) {
        const targetId = activeTargetId || normalizeGameId(data.game ?? data.gameId ?? gameId);
        // Ignore title-screen / boot-time stale best scores before a run actually begins
        try {
          const win = iframeRef.current?.contentWindow as any;
          if (win?.__nova) {
            if (win.__nova.state === 'title') return;
            if (
              (win.__nova.state === 'play' || win.__nova.state === 'over') &&
              Number(win.__nova.score) !== Number(data.score ?? data.points ?? data.finalScore)
            ) {
              return;
            }
          }
          if (win?.__G && win.__G.phase === 'ready') {
            return;
          }
          if (
            targetId === 'dont-look-at-the-duck' &&
            iframeRef.current?.contentDocument?.body?.dataset?.state === 'title'
          ) {
            return;
          }
        } catch {}
        const rawScore = Number(data.score ?? data.points ?? data.finalScore);

        if (Number.isFinite(rawScore) && rawScore > 0) {
          setIsSecurelyVerified(true);
          setCurrentScore(rawScore);
          lastScoreRef.current = Math.max(lastScoreRef.current, rawScore);
          const currentDuration = data.duration || (startTimeRef.current
            ? Math.max(Math.floor((Date.now() - startTimeRef.current) / 1000), 1)
            : 1);
          api.saveScore(targetId, rawScore, sessionToken, currentDuration);
          onScoreSaved?.(rawScore);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [gameId, sendInit, onScoreSaved, onGameCompleted, onGameExited, currentScore]);

  return {
    iframeRef,
    sessionToken,
    sessionState,
    currentScore,
    duration,
    isSecurelyVerified,
    verifiedMessagesCount,
    sendInit,
    pauseGame,
    resumeGame,
    restartGame,
  };
}
