/**
 * Games World JavaScript SDK (games-world-sdk.js) v1.0.0
 * Exposes global `window.GamesWorld` for HTML5 browser games hosted on Games World.
 *
 * Security model:
 * - Verifies `event.origin` on every incoming postMessage against the resolved portal origin.
 * - Uses an explicit targetOrigin when posting to the parent frame when known.
 * - Never throws unhandled rejections if a player is offline or running outside the portal.
 */
(function (global) {
  'use strict';

  var MESSAGE_SOURCE = 'games-world-sdk';
  var PORTAL_SOURCE = 'games-world-portal';
  var STORAGE_PREFIX = 'gamesworld_save_';
  var LEADERBOARD_PREFIX = 'gamesworld_lb_';
  var DEFAULT_TIMEOUT_MS = 8000;

  var state = {
    initialized: false,
    debug: false,
    inIframe: false,
    parentOrigin: '',
    apiBaseUrl: '',
    gameToken: '',
    defaultBoard: 'default',
    currentUser: null,
    reqCounter: 0,
    pending: {},
    pauseHandlers: [],
    resumeHandlers: [],
  };

  function log() {
    if (!state.debug || typeof console === 'undefined') return;
    var args = Array.prototype.slice.call(arguments);
    args.unshift('[GamesWorld SDK]');
    console.log.apply(console, args);
  }

  function detectParentOrigin(explicitOrigin) {
    if (explicitOrigin && typeof explicitOrigin === 'string') {
      try {
        return new URL(explicitOrigin).origin;
      } catch (_e) {
        return '';
      }
    }
    try {
      if (document.referrer) {
        return new URL(document.referrer).origin;
      }
    } catch (_e) {
      // Ignore referrer parse errors
    }
    return '';
  }

  function isSafeOrigin(origin) {
    if (!state.parentOrigin) return false;
    return origin === state.parentOrigin;
  }

  function runHandlers(list) {
    for (var i = 0; i < list.length; i++) {
      try {
        list[i]();
      } catch (err) {
        log('Lifecycle callback error:', err);
      }
    }
  }

  function handlePortalMessage(event) {
    var msg = event && event.data;
    if (!msg || typeof msg !== 'object' || msg.source !== PORTAL_SOURCE) return;

    // Require origin match whenever we know the portal origin.
    if (state.parentOrigin && !isSafeOrigin(event.origin)) {
      log('Ignored message from unexpected origin:', event.origin);
      return;
    }

    // Lock onto the first verified portal origin only if referrer was empty during init.
    if (!state.parentOrigin && event.origin && event.origin !== 'null') {
      state.parentOrigin = event.origin;
    }

    // Portal-initiated lifecycle events
    if (msg.type === 'PAUSE') {
      runHandlers(state.pauseHandlers);
      return;
    }
    if (msg.type === 'RESUME') {
      runHandlers(state.resumeHandlers);
      return;
    }

    // Resolve matching request promise
    if (msg.requestId && state.pending[msg.requestId]) {
      var entry = state.pending[msg.requestId];
      clearTimeout(entry.timer);
      delete state.pending[msg.requestId];
      entry.resolve(msg);
    }
  }

  function postToPortal(type, payload, timeoutMs) {
    return new Promise(function (resolve) {
      if (!state.inIframe || !global.parent) {
        resolve({ ok: false, offline: true });
        return;
      }

      var requestId = 'gw_' + (++state.reqCounter) + '_' + Date.now();
      var targetOrigin = state.parentOrigin || '*';
      var message = Object.assign(
        { source: MESSAGE_SOURCE, type: type, requestId: requestId },
        payload || {},
      );

      var timer = setTimeout(function () {
        if (state.pending[requestId]) {
          delete state.pending[requestId];
          resolve({ ok: false, timeout: true });
        }
      }, timeoutMs || DEFAULT_TIMEOUT_MS);

      state.pending[requestId] = { resolve: resolve, timer: timer };

      try {
        global.parent.postMessage(message, targetOrigin);
      } catch (err) {
        clearTimeout(timer);
        delete state.pending[requestId];
        log('postMessage failed:', err);
        resolve({ ok: false, error: 'postMessage_failed' });
      }
    });
  }

  function apiFetch(path, options) {
    var base = state.apiBaseUrl.replace(/\/$/, '');
    var headers = Object.assign({}, (options && options.headers) || {});
    if (state.gameToken) {
      headers['X-Game-Token'] = state.gameToken;
    }
    if (options && options.body && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    return fetch(base + path, Object.assign({}, options, { headers: headers, credentials: 'include' }))
      .then(function (res) {
        if (!res.ok) {
          throw new Error('SDK API request failed (' + res.status + ')');
        }
        return res.json();
      });
  }

  function safeLocalGet(key) {
    try {
      var raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function safeLocalSet(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (_e) {
      return false;
    }
  }

  function normalizeSaveKey(key) {
    if (typeof key === 'string' && key.trim()) {
      return key.trim().slice(0, 64);
    }
    return 'default';
  }

  var GamesWorld = {
    version: '1.0.0',

    /**
     * Initialize the SDK bridge. Safe to call multiple times.
     */
    init: function (options) {
      var opts = options || {};
      state.debug = Boolean(opts.debug);
      state.apiBaseUrl = typeof opts.apiBaseUrl === 'string' ? opts.apiBaseUrl : '';
      state.gameToken = typeof opts.gameToken === 'string' ? opts.gameToken : '';
      state.defaultBoard =
        typeof opts.boardName === 'string' && opts.boardName.trim()
          ? opts.boardName.trim().slice(0, 64)
          : 'default';

      try {
        state.inIframe = global.self !== global.top;
      } catch (_e) {
        state.inIframe = true;
      }

      state.parentOrigin = detectParentOrigin(opts.parentOrigin);

      if (!state.initialized) {
        global.addEventListener('message', handlePortalMessage);
        state.initialized = true;
      }

      log('Initialized', { inIframe: state.inIframe, parentOrigin: state.parentOrigin || '(auto)' });

      return postToPortal('INIT', { sdkVersion: GamesWorld.version }).then(function (res) {
        if (res && res.ok && res.user) {
          state.currentUser = res.user;
        }
        return {
          ok: true,
          inIframe: state.inIframe,
          user: state.currentUser,
        };
      });
    },

    /**
     * Signal active gameplay started (analytics + session tracking).
     */
    gameStart: function (metadata) {
      log('gameStart', metadata || {});
      return postToPortal('GAME_START', { metadata: metadata || {} }).then(function (res) {
        return { ok: Boolean(res && res.ok !== false) };
      });
    },

    /**
     * Signal a round or session ended with an optional numeric score.
     */
    gameEnd: function (score) {
      var numericScore = typeof score === 'number' && isFinite(score) ? Math.max(0, Math.floor(score)) : undefined;
      log('gameEnd', numericScore);
      return postToPortal('GAME_END', { score: numericScore }).then(function (res) {
        return { ok: Boolean(res && res.ok !== false), score: numericScore };
      });
    },

    /**
     * Request an interstitial or rewarded ad break from the portal.
     * Automatically triggers registered onPause / onResume callbacks.
     */
    showAd: function (options) {
      var opts = typeof options === 'string' ? { type: options } : options || {};
      var adType = opts.type === 'rewarded' ? 'rewarded' : 'interstitial';
      var placement = opts.placement || (adType === 'rewarded' ? 'rewarded' : 'midroll');

      log('showAd', { type: adType, placement: placement });
      runHandlers(state.pauseHandlers);

      return postToPortal('SHOW_AD', { adType: adType, placement: placement }, 15000)
        .then(function (res) {
          runHandlers(state.resumeHandlers);
          var shown = Boolean(res && res.shown);
          return {
            ok: Boolean(res && res.ok),
            shown: shown,
            completed: shown || Boolean(res && res.offline),
            rewarded: adType === 'rewarded' ? shown && res.rewarded !== false : false,
            placement: placement,
          };
        })
        .catch(function () {
          runHandlers(state.resumeHandlers);
          return {
            ok: false,
            shown: false,
            completed: false,
            rewarded: false,
            placement: placement,
          };
        });
    },

    /**
     * Persist JSON progress for the active player.
     * Uses /api/sdk/saves when apiBaseUrl + gameToken are configured; otherwise falls back to localStorage.
     */
    saveData: function (keyOrData, maybeData) {
      var saveKey;
      var payload;
      if (maybeData === undefined && keyOrData && typeof keyOrData === 'object') {
        saveKey = 'default';
        payload = keyOrData;
      } else {
        saveKey = normalizeSaveKey(keyOrData);
        payload = maybeData;
      }

      if (!payload || typeof payload !== 'object') {
        payload = { value: payload };
      }

      // Always keep a local mirror for offline continuity.
      safeLocalSet(STORAGE_PREFIX + saveKey, payload);

      if (state.apiBaseUrl && state.gameToken && state.currentUser) {
        return apiFetch('/api/sdk/saves', {
          method: 'PUT',
          body: JSON.stringify({ saveKey: saveKey, data: payload }),
        })
          .then(function (res) {
            return { ok: true, source: 'cloud', saveKey: res.saveKey, updatedAt: res.updatedAt };
          })
          .catch(function (err) {
            log('Cloud save failed, kept local copy:', err.message);
            return { ok: true, source: 'local', saveKey: saveKey };
          });
      }

      return Promise.resolve({ ok: true, source: 'local', saveKey: saveKey });
    },

    /**
     * Load JSON progress for the active player.
     */
    loadData: function (key) {
      var saveKey = normalizeSaveKey(key);

      if (state.apiBaseUrl && state.gameToken && state.currentUser) {
        return apiFetch('/api/sdk/saves/' + encodeURIComponent(saveKey), { method: 'GET' })
          .then(function (res) {
            if (res && res.data) {
              safeLocalSet(STORAGE_PREFIX + saveKey, res.data);
              return res.data;
            }
            return safeLocalGet(STORAGE_PREFIX + saveKey);
          })
          .catch(function () {
            return safeLocalGet(STORAGE_PREFIX + saveKey);
          });
      }

      return Promise.resolve(safeLocalGet(STORAGE_PREFIX + saveKey));
    },

    /**
     * Submit a score to the leaderboard.
     * Supports both `submitScore(score, { boardName, playerName, metadata })` and `submitScore(score)`.
     */
    submitScore: function (score, options) {
      var opts = options || {};
      var numericScore = Math.max(0, Math.min(2000000000, Math.floor(Number(score) || 0)));
      var boardName = normalizeSaveKey(opts.boardName || opts.boardKey || state.defaultBoard);
      var playerName = (
        opts.playerName ||
        (state.currentUser && (state.currentUser.displayName || state.currentUser.username)) ||
        'Guest'
      )
        .toString()
        .trim()
        .slice(0, 40) || 'Guest';

      var entry = {
        id: 'local_' + Date.now(),
        playerName: playerName,
        score: numericScore,
        metadata: opts.metadata || undefined,
        submittedAt: new Date().toISOString(),
      };

      // Update local fallback leaderboard
      var localKey = LEADERBOARD_PREFIX + boardName;
      var existing = safeLocalGet(localKey);
      var list = Array.isArray(existing) ? existing.slice() : [];
      list.push(entry);
      list.sort(function (a, b) {
        return b.score - a.score;
      });
      safeLocalSet(localKey, list.slice(0, 25));

      if (state.apiBaseUrl && state.gameToken) {
        return apiFetch('/api/sdk/leaderboard', {
          method: 'POST',
          body: JSON.stringify({
            boardName: boardName,
            playerName: playerName,
            score: numericScore,
            metadata: opts.metadata || undefined,
          }),
        })
          .then(function (res) {
            return { ok: true, source: 'cloud', entry: res.entry };
          })
          .catch(function (err) {
            log('Cloud leaderboard submit failed, kept local entry:', err.message);
            return { ok: true, source: 'local', entry: entry };
          });
      }

      return Promise.resolve({ ok: true, source: 'local', entry: entry });
    },

    /**
     * Fetch top leaderboard entries.
     */
    getLeaderboard: function (options) {
      var opts = options || {};
      var boardName = normalizeSaveKey(opts.boardName || opts.boardKey || state.defaultBoard);
      var limit = Math.min(100, Math.max(1, Math.floor(Number(opts.limit) || 10)));

      var readLocal = function () {
        var existing = safeLocalGet(LEADERBOARD_PREFIX + boardName);
        var list = Array.isArray(existing) ? existing : [];
        return { boardName: boardName, source: 'local', entries: list.slice(0, limit) };
      };

      if (state.apiBaseUrl && state.gameToken) {
        return apiFetch(
          '/api/sdk/leaderboard/' + encodeURIComponent(boardName) + '?limit=' + limit,
          { method: 'GET' },
        )
          .then(function (res) {
            return {
              boardName: res.boardName || boardName,
              source: 'cloud',
              entries: Array.isArray(res.entries) ? res.entries : [],
            };
          })
          .catch(function () {
            return readLocal();
          });
      }

      return Promise.resolve(readLocal());
    },

    /**
     * Fetch the currently signed-in player from the portal (returns null for guests).
     */
    getUser: function () {
      if (!state.inIframe) {
        return Promise.resolve(state.currentUser);
      }
      return postToPortal('GET_USER').then(function (res) {
        if (res && res.ok) {
          state.currentUser = res.user || null;
        }
        return state.currentUser;
      });
    },

    /**
     * Register a callback invoked before an ad plays or when the portal pauses the game.
     */
    onPause: function (callback) {
      if (typeof callback === 'function' && state.pauseHandlers.indexOf(callback) === -1) {
        state.pauseHandlers.push(callback);
      }
      return function unsubscribe() {
        state.pauseHandlers = state.pauseHandlers.filter(function (fn) {
          return fn !== callback;
        });
      };
    },

    /**
     * Register a callback invoked when gameplay should resume after an ad or portal pause.
     */
    onResume: function (callback) {
      if (typeof callback === 'function' && state.resumeHandlers.indexOf(callback) === -1) {
        state.resumeHandlers.push(callback);
      }
      return function unsubscribe() {
        state.resumeHandlers = state.resumeHandlers.filter(function (fn) {
          return fn !== callback;
        });
      };
    },
  };

  // Export globally and for CommonJS consumers
  global.GamesWorld = GamesWorld;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GamesWorld;
  }
})(typeof window !== 'undefined' ? window : globalThis);
