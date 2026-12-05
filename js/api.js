/* =========================================================
 * API: komunikasi ke Google Apps Script (fetch JSON)
 * POST wajib Content-Type text/plain agar tidak terkena CORS preflight.
 * ========================================================= */
(function () {
  const KEY_TOKEN = 'eraport_token';
  const cache = new Map();

  function token() { try { return localStorage.getItem(KEY_TOKEN) || ''; } catch (e) { return ''; } }
  function setToken(t) { try { t ? localStorage.setItem(KEY_TOKEN, t) : localStorage.removeItem(KEY_TOKEN); } catch (e) { /* abaikan */ } }

  async function call(action, data, opt) {
    opt = opt || {};
    const url = window.APP_CONFIG.GAS_URL;
    if (!url || url.indexOf('GANTI_DENGAN') >= 0) throw new Error('GAS_URL belum diisi di js/config.js');
    const body = JSON.stringify({ action: action, token: token(), data: Object.assign({ ta_id: window.App && App.state ? App.state.ta : undefined }, data || {}) });
    let res, lastErr;
    for (let i = 0; i < 2; i++) {
      try {
        res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow' });
        break;
      } catch (e) { lastErr = e; await new Promise(r => setTimeout(r, 700)); }
    }
    if (!res) throw new Error('Tidak dapat terhubung ke server. Periksa koneksi internet. (' + (lastErr && lastErr.message) + ')');
    let json;
    try { json = await res.json(); } catch (e) { throw new Error('Respons server tidak valid. Pastikan Web App sudah di-deploy dengan akses "Anyone".'); }
    if (!json.success) {
      const e = new Error(json.message || 'Terjadi kesalahan.');
      e.code = json.code;
      if (json.code === 'AUTH' && !opt.noAuthRedirect && window.App) App.sessionExpired(e.message);
      throw e;
    }
    return json.data;
  }

  /** Stale-while-revalidate: langsung kembalikan data cache, lalu segarkan di latar. */
  const inflight = new Map();
  async function cached(key, action, data, onFresh, ttlMs) {
    const k = key + '|' + (window.App && App.state ? App.state.ta : '');
    const hit = cache.get(k);
    // permintaan yang sama & sedang berjalan dipakai bersama (tidak dobel ke server)
    const fresh = () => {
      if (inflight.has(k)) return inflight.get(k);
      const p = call(action, data).then(d => { cache.set(k, { t: Date.now(), d: d }); inflight.delete(k); return d; }, e => { inflight.delete(k); throw e; });
      inflight.set(k, p);
      return p;
    };
    if (hit) {
      if (Date.now() - hit.t > (ttlMs || 15000)) fresh().then(d => onFresh && onFresh(d)).catch(() => { /* abaikan */ });
      return hit.d;
    }
    return fresh();
  }
  function invalidate(prefix) { Array.from(cache.keys()).forEach(k => { if (!prefix || k.indexOf(prefix) === 0) cache.delete(k); }); }
  function prime(key, d) { cache.set(key + '|' + (window.App && App.state ? App.state.ta : ''), { t: Date.now(), d: d }); }

  window.API = { call, cached, invalidate, prime, token, setToken };
})();
