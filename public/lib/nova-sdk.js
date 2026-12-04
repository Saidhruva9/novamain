/**
 * NOVA Game SDK v1.0.0
 * Lightweight communication bridge for HTML5 / WebGL games embedded in NOVA Portal.
 * Zero external dependencies.
 */
(function (global) {
  'use strict';

  var CHANNEL = 'nova:game-bridge';
  var VERSION = '1.0.0';
  var sessionToken = '';
  var gameId = '';
  var isInitialized = false;

  var listeners = {
    init: [],
    pause: [],
    resume: [],
    restart: []
  };

  function sendToPortal(type, payload) {
    if (window.parent === window) return;

    var envelope = {
      channel: CHANNEL,
      version: VERSION,
      type: type,
      gameId: gameId || window.__NOVA_GAME_ID || 'unknown',
      sessionToken: sessionToken,
      timestamp: Date.now(),
      payload: payload || {}
    };

    // Target origin can be '*' or specific origin if known
    window.parent.postMessage(envelope, '*');

    // Backward compatibility for legacy score events
    if (type === 'SCORE_UPDATED' || type === 'GAME_COMPLETED') {
      var scoreVal = payload && (payload.score !== undefined ? payload.score : payload.finalScore);
      if (typeof scoreVal === 'number') {
        window.parent.postMessage({
          type: 'nova:score',
          game: gameId,
          score: scoreVal
        }, '*');
      }
    }
  }

  // Listen for control commands from NOVA portal
  window.addEventListener('message', function (e) {
    var data = e.data;
    if (!data || data.channel !== CHANNEL) return;

    if (data.type === 'NOVA_INIT') {
      sessionToken = data.sessionToken || '';
      gameId = data.gameId || gameId;
      isInitialized = true;
      listeners.init.forEach(function (cb) { cb(data.payload); });
    } else if (data.type === 'NOVA_PAUSE') {
      listeners.pause.forEach(function (cb) { cb(); });
    } else if (data.type === 'NOVA_RESUME') {
      listeners.resume.forEach(function (cb) { cb(); });
    } else if (data.type === 'NOVA_RESTART') {
      listeners.restart.forEach(function (cb) { cb(); });
    }
  });

  var NovaSDK = {
    version: VERSION,

    // Signal that game assets and canvas/WebGL context are ready
    ready: function (capabilities) {
      sendToPortal('GAME_READY', capabilities || {});
    },

    // Signal that player started the gameplay
    start: function (meta) {
      sendToPortal('GAME_STARTED', meta || {});
    },

    // Update live score during gameplay
    score: function (newScore, delta) {
      sendToPortal('SCORE_UPDATED', {
        score: Number(newScore),
        delta: delta ? Number(delta) : 0
      });
    },

    // Signal that game session completed (win/loss/game over)
    complete: function (finalScore, meta) {
      var payload = meta || {};
      payload.finalScore = Number(finalScore);
      sendToPortal('GAME_COMPLETED', payload);
    },

    // Request exit/return to catalog
    exit: function (reason) {
      sendToPortal('GAME_EXITED', { reason: reason || 'user_quit' });
    },

    // Event hooks
    onInit: function (cb) { if (typeof cb === 'function') listeners.init.push(cb); },
    onPause: function (cb) { if (typeof cb === 'function') listeners.pause.push(cb); },
    onResume: function (cb) { if (typeof cb === 'function') listeners.resume.push(cb); },
    onRestart: function (cb) { if (typeof cb === 'function') listeners.restart.push(cb); },

    getSessionToken: function () { return sessionToken; },
    isReady: function () { return isInitialized; }
  };

  global.NovaSDK = NovaSDK;

  // Auto-dispatch GAME_READY once DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      NovaSDK.ready();
    });
  } else {
    NovaSDK.ready();
  }
})(typeof window !== 'undefined' ? window : this);
