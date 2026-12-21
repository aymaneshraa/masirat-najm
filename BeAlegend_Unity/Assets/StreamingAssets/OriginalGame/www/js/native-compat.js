/* Unity WebView compatibility layer for the original Cordova-oriented game.
   Preserve a real native bridge if a future Android plugin provides one.
   Local career saves continue to use WebView localStorage when no bridge exists. */
(function (window) {
  'use strict';
  if (window.Nat) return;

  function safeResolve(value) {
    return Promise.resolve(value);
  }

  window.Nat = {
    saveSet: function (payload) {
      try {
        if (payload && payload.k != null) {
          localStorage.setItem(String(payload.k), String(payload.v == null ? '' : payload.v));
        }
        return safeResolve({ ok: true });
      } catch (error) {
        return Promise.reject(error);
      }
    },

    saveGet: function (payload) {
      try {
        var key = payload && payload.k != null ? String(payload.k) : '';
        return safeResolve({ v: localStorage.getItem(key) });
      } catch (error) {
        return Promise.resolve({ v: null, error: String(error && error.message || error) });
      }
    },

    openUrl: function (payload) {
      var url = payload && payload.url ? String(payload.url) : '';
      if (!url) return safeResolve({ ok: false });
      try {
        window.location.href = url;
        return safeResolve({ ok: true });
      } catch (error) {
        return Promise.reject(error);
      }
    },

    ev: function () { return safeResolve({ ok: true }); },

    pgsStatus: function () {
      return safeResolve({
        available: false,
        signedIn: false,
        status: 'unavailable',
        reason: 'Google Play Games Services is not configured in this Unity WebView host.'
      });
    },

    pgsSignIn: function () {
      return Promise.reject(new Error(
        'Google Play Games Services is not configured in this build.'
      ));
    }
  };
})(window);
