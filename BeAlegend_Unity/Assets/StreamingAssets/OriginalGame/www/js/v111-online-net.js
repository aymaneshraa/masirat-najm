/* مسيرة نجم V111 — لوحة النقاط المشتركة (Firebase: Auth مجهول + Firestore REST)
   ---------------------------------------------------------------------------
   ملف مستقل: مفيش أي لمس لأي قسم تاني. القسم الأونلاين (v110) بيسأل الملف ده بس
   في مكانين: loadPool() (مين الخصوم ولوحة النقاط) و pushResult() (بعد كل ماتش).

   الأمان: كل جهاز بيعمل تسجيل دخول مجهول (anonymous) عند أول استخدام، ورقم
   المستخدم (uid) اللي بيرجع منه هو نفسه رقم مستنده في اللوحة — يعني كل لاعب
   بيقدر يكتب سجله هو بس، ومحدش يقدر يعدّل سجل حد تاني (القواعد على السيرفر
   بتتحقق من request.auth.uid == playerId). مفيش اسم ولا باسورد ولا إيميل.

   شغال بـ fetch عادي على REST — مفيش SDK ومفيش بناء. ولو النت قطع أو الخدمة
   واقعة: اللعبة بتكمل محلي زي ما هي، والنتيجة بتتحفظ في طابور وتتبعت لوحدها
   أول ما الشبكة ترجع.

   الإعدادين اللي بيتعبّوا بعد إنشاء المشروع (Project settings → تطبيق الويب):
     projectId: 'اسم-المشروع'
     apiKey:    'المفتاح'
   ---------------------------------------------------------------------------
*/
(function () {
  'use strict';

  var CFG = (window.MN_ONLINE_CFG && typeof window.MN_ONLINE_CFG === 'object') ? window.MN_ONLINE_CFG
                                                                           : { projectId: '', apiKey: '' };
  var BASE = CFG.base || 'https://firestore.googleapis.com/v1';
  var AUTH_BASE = CFG.authBase || 'https://identitytoolkit.googleapis.com/v1';
  var TOKEN_BASE = CFG.tokenBase || 'https://securetoken.googleapis.com/v1';
  var COL = CFG.collection || 'scores';
  var TIMEOUT = 4500;          /* لو الخدمة ما ردّتش في 4.5 ثانية، بنكمل محلي */
  var TOP = 30;                /* قد إيه لاعب بنقرا منهم */

  var K_PID = 'mn-online-pid-v1', K_POOL = 'mn-online-pool-v1',
      K_Q = 'mn-online-queue-v1', K_NAME = 'mn-online-name-v1', K_AUTH = 'mn-online-auth-v1';

  var cache = null, busy = false, authP = null, uidNow = '';

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      localStorage.setItem(k, v); return v;
    } catch (e) { return null; }
  }
  function enc(s) { return encodeURIComponent(s == null ? '' : s); }
  function enabled() { return !!(CFG.projectId && CFG.apiKey && typeof fetch === 'function'); }

  /* هوية محلية للاسم بس (مش بتاعة الكتابة) */
  var _pid = null;
  function pid() {
    if (_pid) return _pid;
    var v = ls(K_PID);
    if (!v) {
      v = (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, '').slice(0, 14);
      ls(K_PID, v);
    }
    _pid = v;
    return v;
  }

  function name() {
    var n = ls(K_NAME);
    if (n) return n;
    n = 'لاعب ' + String(uidNow || pid()).slice(0, 3).toUpperCase();
    ls(K_NAME, n);
    return n;
  }
  function setName(n) {
    n = String(n || '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
    if (!n) return name();
    ls(K_NAME, n);
    return n;
  }

  function docPath() {
    return BASE + '/projects/' + enc(CFG.projectId) +
           '/databases/(default)/documents/' + enc(COL);
  }
  function key() { return '?key=' + enc(CFG.apiKey); }

  function req(url, opts) {
    opts = opts || {};
    var ctl = null;
    try { ctl = new AbortController(); } catch (e) {}
    var t = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, TIMEOUT);
    if (ctl) opts.signal = ctl.signal;
    return fetch(url, opts).then(function (r) {
      return r.text().then(function (txt) {
        clearTimeout(t);
        var j = null;
        try { j = JSON.parse(txt); } catch (e) {}
        return { ok: r.ok, status: r.status, body: j };
      });
    }, function (e) { clearTimeout(t); throw e; });
  }

  /* ------------------------------------------------------------------ */
  /*  الدخول المجهول                                                     */
  /* ------------------------------------------------------------------ */
  function loadAuth() { try { return JSON.parse(ls(K_AUTH) || 'null'); } catch (e) { return null; } }
  function saveAuth(a) { ls(K_AUTH, JSON.stringify(a)); uidNow = a.uid || ''; return a; }

  function signInAnon() {
    return req(AUTH_BASE + '/accounts:signUp' + key(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ returnSecureToken: true })
    }).then(function (r) {
      if (!r.ok || !r.body || !r.body.idToken) throw new Error('signUp ' + r.status);
      return saveAuth({
        uid: r.body.localId, idToken: r.body.idToken, refresh: r.body.refreshToken,
        exp: Date.now() + (+r.body.expiresIn || 3600) * 1000
      });
    });
  }

  function refreshTok(a) {
    return req(TOKEN_BASE + '/token' + key(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=refresh_token&refresh_token=' + enc(a.refresh)
    }).then(function (r) {
      if (!r.ok || !r.body || !r.body.id_token) throw new Error('refresh ' + r.status);
      return saveAuth({
        uid: r.body.user_id || a.uid, idToken: r.body.id_token,
        refresh: r.body.refresh_token || a.refresh,
        exp: Date.now() + (+r.body.expires_in || 3600) * 1000
      });
    });
  }

  function auth() {
    if (authP) return authP;
    var a = loadAuth(), p;
    if (a && a.uid && a.idToken && (a.exp - Date.now() > 300000)) {
      uidNow = a.uid;
      p = Promise.resolve(a);
    } else if (a && a.refresh) {
      p = refreshTok(a).catch(function () { return signInAnon(); });
    } else {
      p = signInAnon();
    }
    authP = p.then(function (x) { authP = null; return x; },
                   function (e) { authP = null; throw e; });
    return authP;
  }

  /* ------------------------------------------------------------------ */
  /*  قراءة اللوحة (مفتوحة للقراءة)                                      */
  /* ------------------------------------------------------------------ */
  function fv(f) {
    if (!f || typeof f !== 'object') return null;
    if (f.integerValue != null) return +f.integerValue;
    if (f.doubleValue != null) return +f.doubleValue;
    if (f.stringValue != null) return f.stringValue;
    if (f.booleanValue != null) return !!f.booleanValue;
    return null;
  }
  function clean(s) {
    return String(s == null ? '' : s).replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18);
  }

  function parseRows(arr) {
    var out = [];
    if (!Array.isArray(arr)) return out;
    for (var i = 0; i < arr.length; i++) {
      var d = arr[i] && arr[i].document;
      if (!d || !d.fields) continue;
      var id = String(d.name || '').split('/').pop();
      var pts = fv(d.fields.pts);
      if (!isFinite(pts)) continue;
      out.push({ pid: id, name: clean(fv(d.fields.name)) || 'لاعب', pts: Math.round(pts) });
    }
    out.sort(function (a, b) { return b.pts - a.pts; });
    return out.slice(0, TOP);
  }

  function warm() {
    if (!enabled()) return Promise.resolve(false);
    try { auth().catch(function () {}); } catch (e) {}
    if (busy) return Promise.resolve(false);
    busy = true;
    var body = {
      structuredQuery: {
        from: [{ collectionId: COL }],
        orderBy: [{ field: { fieldPath: 'pts' }, direction: 'DESCENDING' }],
        limit: TOP
      }
    };
    return req(docPath() + ':runQuery' + key(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok || !Array.isArray(r.body)) throw new Error('runQuery ' + r.status);
      cache = parseRows(r.body);
      ls(K_POOL, JSON.stringify({ at: Date.now(), rows: cache }));
      busy = false;
      flush();
      return true;
    }).catch(function () { busy = false; return false; });
  }

  function pool() {
    var rows = cache;
    if (!rows) {
      try { var c = JSON.parse(ls(K_POOL) || 'null'); if (c && Array.isArray(c.rows)) rows = c.rows; } catch (e) {}
    }
    if (!rows || !rows.length) return [];
    var me = uidNow || (loadAuth() || {}).uid || '', out = [];
    for (var i = 0; i < rows.length; i++) {
      if (me && rows[i].pid === me) continue;
      out.push({ name: rows[i].name, pts: rows[i].pts });
    }
    return out;
  }

  /* ------------------------------------------------------------------ */
  /*  كتابة النتيجة (بصفتي أنا بس)                                       */
  /* ------------------------------------------------------------------ */
  function doc(rec) {
    return {
      fields: {
        name: { stringValue: name() },
        pts:  { integerValue: String(Math.max(0, rec.pts | 0)) },
        w:    { integerValue: String(rec.w | 0) },
        d:    { integerValue: String(rec.d | 0) },
        l:    { integerValue: String(rec.l | 0) },
        ts:   { integerValue: String(Date.now()) }
      }
    };
  }

  function hdr(a) { return { 'Content-Type': 'application/json', Authorization: 'Bearer ' + a.idToken }; }

  function create(a, d) {
    return req(docPath() + '?documentId=' + enc(a.uid) + '&key=' + enc(CFG.apiKey), {
      method: 'POST', headers: hdr(a), body: JSON.stringify(d)
    }).then(function (r) { return r.ok || r.status === 409; });
  }

  function write(a, d) {
    return req(docPath() + '/' + enc(a.uid) + key(), {
      method: 'PATCH', headers: hdr(a), body: JSON.stringify(d)
    }).then(function (r) {
      if (r.ok) return true;
      if (r.status === 404) return create(a, d);   /* أول مرة: المستند مش موجود */
      throw new Error('write ' + r.status);
    });
  }

  function pushResult(rec) {
    if (!enabled() || !rec) return Promise.resolve(false);
    return auth().then(function (a) { return write(a, doc(rec)); })
      .catch(function () { queue(rec); return false; });
  }

  /* ------------------------------------------------------------------ */
  /*  طابور النتائج اللي مش قادرة تتبعت                                  */
  /* ------------------------------------------------------------------ */
  function queue(rec) {
    try {
      var q = JSON.parse(ls(K_Q) || '[]');
      if (!Array.isArray(q)) q = [];
      q.push({ pts: rec.pts | 0, w: rec.w | 0, d: rec.d | 0, l: rec.l | 0 });
      ls(K_Q, JSON.stringify(q.slice(-10)));
    } catch (e) {}
  }
  /* التقييم المطلق مش تراكمي: أحدث نتيجة لوحدها كفاية */
  function flush() {
    var q = null;
    try { q = JSON.parse(ls(K_Q) || '[]'); } catch (e) {}
    if (!Array.isArray(q) || !q.length) return;
    var last = q[q.length - 1];
    ls(K_Q, '[]');
    auth().then(function (a) { return write(a, doc(last)); })
      .catch(function () { queue(last); });
  }

  window.MNOnlineNet = {
    enabled: enabled,
    warm: warm,
    pool: pool,
    pushResult: pushResult,
    push: pushResult,
    name: name,
    setName: setName,
    uid: function () { return uidNow || (loadAuth() || {}).uid || ''; },
    pid: pid,
    status: function () { return { on: enabled(), cached: pool().length, project: CFG.projectId || '', uid: uidNow }; }
  };
})();
