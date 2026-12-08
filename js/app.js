/* =========================================================
 * App: state, login, layout, router (hash), helper halaman
 * ========================================================= */
(function () {
  const { icon, esc, $, $$ } = UI;
  const PAGES = {};
  const state = { ta: undefined };
  let current = { id: null, cleanup: null, guard: null };
  let navToken = 0;

  const NAV = [
    { grup: 'Utama', items: [{ id: 'dashboard', label: 'Dashboard', icon: 'grid' }] },
    {
      grup: 'Kelas', show: () => state.kelasId || isAdmin(), items: [
        { id: 'siswa', label: 'Data Siswa', icon: 'users' },
        { id: 'nilai', label: 'Input Nilai', icon: 'edit' },
        { id: 'rekap', label: 'Rekap Nilai', icon: 'table' },
        { id: 'koku', label: 'Kokurikuler', icon: 'star' },
        { id: 'ekskul', label: 'Ekstrakurikuler', icon: 'flag', show: () => ekskulAktif() },
        { id: 'kesehatan', label: 'Kesehatan & Kehadiran', icon: 'heart' },
        { id: 'prestasi', label: 'Prestasi', icon: 'award' },
        { id: 'catatan', label: 'Catatan Wali Kelas', icon: 'message' },
        { id: 'cetak', label: 'Cetak & PDF', icon: 'printer' }
      ]
    },
    {
      grup: 'Pengaturan Level', show: () => isAdmin() || state.user.koorlev || state.kelasId, items: [
        { id: 'lv-mapel', label: 'Mapel Level', icon: 'layers', show: () => isAdmin() || state.user.koorlev },
        { id: 'lv-tp', label: 'TP / KD', icon: 'target' },
        { id: 'lv-koku', label: 'Tema & Dimensi', icon: 'sliders' },
        { id: 'ekskul-master', label: 'Ekstrakurikuler', icon: 'flag' },
        { id: 'lv-progres', label: 'Progres Level', icon: 'chart', show: () => !isAdmin() && state.user.koorlev }
      ]
    },
    {
      grup: 'Administrasi', show: () => state.kelasId || isAdmin(), items: [
        { id: 'mutasi', label: 'Mutasi Siswa', icon: 'swap' },
        { id: 'induk', label: 'Buku Induk', icon: 'archive' }
      ]
    },
    {
      grup: 'Admin', show: () => isAdmin(), items: [
        { id: 'profil', label: 'Profil Sekolah', icon: 'school' },
        { id: 'ta', label: 'Tahun Ajaran', icon: 'calendar' },
        { id: 'kelas', label: 'Kelas & Wali Kelas', icon: 'door' },
        { id: 'akun', label: 'Akun Pengguna', icon: 'key' },
        { id: 'aset', label: 'Logo, TTD & Stempel', icon: 'image' },
        { id: 'mapel', label: 'Master Mapel', icon: 'book' },
        { id: 'range', label: 'Range Nilai', icon: 'list' },
        { id: 'dimensi', label: 'Dimensi Kokurikuler', icon: 'target' },
        { id: 'bank', label: 'Bank Kalimat', icon: 'quote' },
        { id: 'log', label: 'Log Aktivitas', icon: 'activity' }
      ]
    }
  ];

  /* ---------- helper status ---------- */
  function isAdmin() { return state.user && state.user.role === 'admin'; }
  function isArsip() { return state.ta !== state.ta_aktif; }
  function kelasAktif() {
    if (!isAdmin()) return state.kelasId;
    if (!state.kelasSel || !state.kelas.some(k => k.kelas_id === state.kelasSel)) state.kelasSel = (state.kelas[0] || {}).kelas_id;
    return state.kelasSel;
  }
  function kelasObj(id) { return state.kelas.find(k => k.kelas_id === (id || kelasAktif())) || null; }
  function levelAktif() {
    if (!isAdmin()) { const k = state.kelasId ? state.kelas.find(x => x.kelas_id === state.kelasId) : null; return state.user.koorlev || (k ? k.level : 0); }
    return state.levelSel || 1;
  }
  function levelSet(level) { return state.levelSet.find(l => Number(l.level) === Number(level)) || {}; }
  function ekskulAktif() { const k = kelasObj(); return k ? levelSet(k.level).ekskul_aktif === 'Y' : false; }
  function mapelLevel(level) {
    const ml = {};
    state.mapelLevel.forEach(m => { if (Number(m.level) === Number(level)) ml[m.mapel_id] = m; });
    return state.mapel.filter(m => m.aktif !== 'N' && ml[m.mapel_id] && ml[m.mapel_id].aktif === 'Y')
      .map(m => Object.assign({}, m, { nama_tampil: ml[m.mapel_id].nama_tampil || m.nama }));
  }
  function taLabel(id) { const t = state.ta_list.find(x => x.ta_id === id); return t ? t.tahun + ' · Sem ' + t.semester : id; }

  /* ---------- start & login ---------- */
  async function start() {
    window.addEventListener('hashchange', () => route());
    window.addEventListener('beforeunload', e => { if (current.guard && current.guard()) { e.preventDefault(); e.returnValue = ''; } });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { const b = $('#btnSimpan'); if (b) { e.preventDefault(); if (!b.disabled) b.click(); } }
    });
    if (!API.token()) { hideSplash(); return renderLogin(); }
    try { await boot(); renderShell(); route(); }
    catch (e) { if (e.code !== 'AUTH') { renderLogin(); UI.toast(e.message, 'err'); } }
    hideSplash();
  }
  function hideSplash() { const s = $('#splash'); if (s) { s.classList.add('hide'); setTimeout(() => s.remove(), 350); } }

  async function boot(ta) {
    if (arguments.length) state.ta = ta || undefined;
    const d = await API.call('boot', {});
    Object.assign(state, d);
    state.ta = d.ta;
    try { const k = JSON.parse(localStorage.getItem('eraport_pref') || '{}'); if (isAdmin()) { state.kelasSel = state.kelasSel || k.kelas; state.levelSel = state.levelSel || k.level; } } catch (e) { /* abaikan */ }
    return d;
  }
  function savePref() { try { localStorage.setItem('eraport_pref', JSON.stringify({ kelas: state.kelasSel, level: state.levelSel })); } catch (e) { /* abaikan */ } }

  function renderLogin(msg) {
    $('#root').innerHTML =
      '<div class="login">' +
      '<div class="login-art">' + UI.hills() +
      '<div class="brand"><img src="img/logo-sekolah.png" alt=""><div>SDIT Al-Multazam<br><small style="opacity:.75;font-weight:500">Kuningan · Jawa Barat</small></div></div>' +
      '<div class="txt"><h1>Rapor rapi,<br>guru lebih tenang.</h1><p>Isi nilai cukup tempel dari Excel. Deskripsi capaian, kokurikuler, kesehatan dan catatan wali kelas tersusun otomatis.</p></div>' +
      '<p class="small" style="position:relative;opacity:.7">© ' + new Date().getFullYear() + ' e-Raport Kurikulum Merdeka</p></div>' +
      '<div class="login-form"><form class="login-card" id="fLogin" novalidate>' +
      '<img src="img/logo-sekolah.png" alt="" style="width:64px;height:64px;margin-bottom:14px">' +
      '<h2>Masuk ke e-Raport</h2><p class="muted">Gunakan akun yang diberikan admin sekolah.</p>' +
      (msg ? '<div class="banner warn">' + icon('info') + '<div>' + esc(msg) + '</div></div>' : '') +
      '<div class="field"><label for="lu">Username</label><input class="input" id="lu" autocomplete="username" placeholder="contoh: walas4a" required></div>' +
      '<div class="field"><label for="lp">Kata sandi</label><div class="pw-wrap"><input class="input" id="lp" type="password" autocomplete="current-password" required>' +
      '<button type="button" id="lpEye" aria-label="Tampilkan kata sandi">' + icon('eye') + '</button></div></div>' +
      '<div id="lErr" class="banner err" style="display:none"></div>' +
      '<button class="btn btn-primary" style="width:100%;margin-top:6px;min-height:48px" id="lBtn">Masuk</button>' +
      '<p class="small muted" style="margin-top:18px">Lupa kata sandi? Hubungi admin sekolah untuk reset.</p>' +
      '</form></div></div>';
    $('#lpEye').onclick = () => { const i = $('#lp'); i.type = i.type === 'password' ? 'text' : 'password'; $('#lpEye').innerHTML = icon(i.type === 'password' ? 'eye' : 'eyeOff'); };
    $('#fLogin').onsubmit = async e => {
      e.preventDefault();
      const u = $('#lu').value.trim(), p = $('#lp').value;
      const er = $('#lErr');
      er.style.display = 'none';
      if (!u || !p) { er.innerHTML = icon('alert') + '<div>Username dan kata sandi wajib diisi.</div>'; er.style.display = 'flex'; return; }
      await UI.busy($('#lBtn'), async () => {
        try {
          const d = await API.call('login', { username: u, password: p }, { noAuthRedirect: true });
          API.setToken(d.token);
          state.ta = undefined;
          await boot();
          renderShell();
          if (!location.hash || location.hash === '#/') location.hash = '#/dashboard'; else route();
        } catch (ex) { er.innerHTML = icon('alert') + '<div>' + esc(ex.message) + '</div>'; er.style.display = 'flex'; }
      }, 'Memeriksa…');
    };
    $('#lu').focus();
  }

  function sessionExpired(msg) {
    API.setToken('');
    API.invalidate();
    current = { id: null };
    renderLogin(msg || 'Sesi berakhir. Silakan masuk kembali.');
  }
  async function logout() {
    if (current.guard && current.guard() && !(await UI.confirm('Ada perubahan yang belum disimpan. Tetap keluar?', { danger: true, ok: 'Keluar' }))) return;
    try { await API.call('logout', {}, { noAuthRedirect: true }); } catch (e) { /* abaikan */ }
    API.setToken(''); API.invalidate();
    current = { id: null };
    location.hash = '';
    renderLogin();
  }

  /* ---------- shell ---------- */
  function renderShell() {
    const u = state.user;
    $('#root').innerHTML =
      '<div class="shell" id="shell">' +
      '<aside class="sidebar" aria-label="Navigasi utama">' +
      '<div class="sb-brand"><img src="img/logo-sekolah.png" alt="Logo"><div><b>e-Raport</b><small>SDIT Al-Multazam</small></div></div>' +
      '<nav id="nav"></nav>' +
      '<div class="sb-foot"><button class="nav-a" id="btnMini" style="width:100%;border:0;background:none;cursor:pointer" aria-label="Ciutkan menu">' + icon('chevL') + '<span>Ciutkan menu</span></button></div>' +
      '</aside>' +
      '<div class="main"><header class="topbar" id="topbar">' +
      '<button class="btn btn-ghost btn-icon mobile-nav" id="btnNav" aria-label="Buka menu">' + icon('menu') + '</button>' +
      '<div class="tb-title"><h1 id="pgTitle">Dashboard</h1><p id="pgSub"></p></div>' +
      '<div class="tb-right"><div id="tbSel" style="display:flex;gap:10px;flex-wrap:wrap"></div>' +
      '<button class="user-chip" id="btnUser" aria-haspopup="true"><span class="avatar">' + esc(UI.inisial(u.nama)) + '</span><span style="text-align:left"><b>' + esc(u.nama) + '</b><small>' + (u.role === 'admin' ? 'Administrator' : 'Wali Kelas' + (u.koorlev ? ' · Koorlev ' + u.koorlev : '')) + '</small></span></button>' +
      '</div></header>' +
      '<main class="content" id="content"></main></div></div>';
    renderNav();
    $('#btnMini').onclick = () => { $('#shell').classList.toggle('mini'); };
    $('#btnNav').onclick = () => $('#shell').classList.toggle('nav-open');
    $('#btnUser').onclick = e => { e.stopPropagation(); userMenu(); };
    window.addEventListener('scroll', () => { const t = $('#topbar'); if (t) t.classList.toggle('scrolled', window.scrollY > 4); }, { passive: true });
    if (u.harus_ganti) setTimeout(() => gantiSandiModal(true), 300);
    setTimeout(prefetchKelas, 900);
  }
  /** Hangatkan data kelas di latar agar perpindahan halaman terasa instan. */
  async function prefetchKelas() {
    const k = state.kelasId;
    if (!k) return;
    const jobs = [['siswa:' + k, 'siswa.get'], ['rapor:' + k, 'rapor.get'], ['rekap:' + k, 'rekap.get']];
    for (const j of jobs) { try { await API.cached(j[0], j[1], { kelas_id: k }); } catch (e) { return; } }
  }

  function renderNav() {
    const nav = $('#nav'); if (!nav) return;
    nav.innerHTML = NAV.filter(g => !g.show || g.show()).map(g => {
      const items = g.items.filter(it => !it.show || it.show());
      if (!items.length) return '';
      return '<div class="sb-group"><span>' + (g.grup === 'Kelas' && isAdmin() ? 'Data Kelas' : g.grup) + '</span>' +
        items.map(it => '<a class="nav-a" href="#/' + it.id + '" data-id="' + it.id + '" title="' + esc(it.label) + '">' + icon(it.icon) + '<span>' + esc(it.label) + '</span></a>').join('') + '</div>';
    }).join('');
    $$('.nav-a[data-id]', nav).forEach(a => {
      a.classList.toggle('on', a.dataset.id === current.id);
      a.addEventListener('mouseenter', () => { const p = PAGES[a.dataset.id]; if (p && p.prefetch) try { p.prefetch(ctxFor(p, {})); } catch (e) { /* abaikan */ } }, { once: true });
    });
  }
  function userMenu() {
    const old = $('#umenu'); if (old) { old.remove(); return; }
    const m = document.createElement('div');
    m.className = 'menu'; m.id = 'umenu';
    m.innerHTML = '<button data-a="sandi">' + icon('key') + 'Ganti kata sandi</button><button data-a="out">' + icon('logout') + 'Keluar</button>';
    document.body.appendChild(m);
    m.onclick = e => { const b = e.target.closest('button'); if (!b) return; m.remove(); if (b.dataset.a === 'sandi') gantiSandiModal(false); else logout(); };
    setTimeout(() => document.addEventListener('click', function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', h); } }), 0);
  }
  function gantiSandiModal(wajib) {
    const m = UI.modal({
      title: wajib ? 'Buat kata sandi baru' : 'Ganti kata sandi', noEsc: wajib, noBackdrop: wajib,
      body: (wajib ? '<div class="banner info">' + icon('info') + '<div>Demi keamanan, ganti kata sandi sementara dari admin dengan kata sandi milik Anda sendiri.</div></div>' : '') +
        '<div class="field"><label for="gs1">Kata sandi saat ini</label><input class="input" type="password" id="gs1" autocomplete="current-password"></div>' +
        '<div class="field"><label for="gs2">Kata sandi baru</label><input class="input" type="password" id="gs2" autocomplete="new-password"><span class="hint">Minimal 6 karakter.</span></div>' +
        '<div class="field"><label for="gs3">Ulangi kata sandi baru</label><input class="input" type="password" id="gs3" autocomplete="new-password"></div>',
      actions: [{
        label: 'Simpan', cls: 'btn-primary', onClick: async (close, b) => {
          const a = $('#gs1').value, n = $('#gs2').value, n2 = $('#gs3').value;
          if (n !== n2) return UI.toast('Kata sandi baru dan ulangannya tidak sama.', 'err');
          await UI.busy(b, async () => {
            try { await API.call('akun.gantiSandi', { lama: a, baru: n }); state.user.harus_ganti = false; UI.toast('Kata sandi berhasil diganti.'); close(); }
            catch (e) { UI.toast(e.message, 'err'); }
          }, 'Menyimpan…');
        }
      }]
    });
    if (wajib) { const x = $('[data-x]', m.el); if (x) x.style.display = 'none'; }
  }

  /* ---------- router ---------- */
  function parseHash() {
    const h = (location.hash || '#/dashboard').slice(2);
    const [id, qs] = h.split('?');
    const params = {};
    (qs || '').split('&').filter(Boolean).forEach(p => { const [k, v] = p.split('='); params[decodeURIComponent(k)] = decodeURIComponent(v || ''); });
    return { id: id || 'dashboard', params: params };
  }
  let lastHash = null;
  async function route() {
    if (!state.user) return;
    const { id, params } = parseHash();
    if (current.guard && current.guard() && lastHash !== location.hash) {
      const ok = await UI.confirm('Ada perubahan yang <b>belum disimpan</b>. Tinggalkan halaman ini?', { danger: true, ok: 'Tinggalkan' });
      if (!ok) { history.replaceState(null, '', lastHash || '#/dashboard'); return; }
    }
    lastHash = location.hash;
    const page = PAGES[id] || PAGES.dashboard;
    if (page.allow && !page.allow()) { location.hash = '#/dashboard'; return; }
    show(id, page, params);
  }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
  function reload() { const { id, params } = parseHash(); show(id, PAGES[id] || PAGES.dashboard, params); }

  function ctxFor(page, params) {
    return {
      params: params, kelasId: kelasAktif(), kelas: kelasObj(), level: levelAktif(),
      arsip: isArsip(), admin: isAdmin()
    };
  }

  function show(id, page, params) {
    const my = ++navToken;
    if (current.cleanup) { try { current.cleanup(); } catch (e) { /* abaikan */ } }
    current = { id: id, cleanup: null, guard: null };
    $('#shell') && $('#shell').classList.remove('nav-open');
    $$('.nav-a[data-id]').forEach(a => a.classList.toggle('on', a.dataset.id === id));
    const content = $('#content');
    const ctx = ctxFor(page, params);
    setTitle(typeof page.title === 'function' ? page.title(ctx) : page.title, typeof page.sub === 'function' ? page.sub(ctx) : page.sub);
    renderSelectors(page);
    const swap = () => {
      content.innerHTML = '';
      const view = document.createElement('section');
      view.className = 'view';
      if (isArsip()) view.innerHTML = '<div class="banner warn">' + icon('archive') + '<div><b>Mode arsip</b> — Anda sedang melihat ' + esc(taLabel(state.ta)) + '. Data hanya dapat dilihat dan dicetak ulang.</div></div>';
      const body = document.createElement('div');
      body.innerHTML = UI.skeleton();
      view.appendChild(body);
      content.appendChild(view);
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
      return body;
    };
    let body;
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const vt = document.startViewTransition(() => { body = swap(); });
      vt.ready.catch(() => { }); vt.finished.catch(() => { });
      vt.updateCallbackDone.then(() => run(), () => run());
    } else { body = swap(); run(); }
    function run() {
      const api = {
        alive: () => my === navToken,
        setGuard: fn => { current.guard = fn; },
        onLeave: fn => { current.cleanup = fn; },
        setTitle: setTitle
      };
      Promise.resolve().then(() => page.render(body, ctx, api)).catch(e => {
        if (my !== navToken) return;
        if (e && e.code === 'AUTH') return;
        body.innerHTML = '<div class="card empty"><div class="li-ic">' + icon('alert') + '</div><b>Gagal memuat halaman</b><p>' + esc(e && e.message) + '</p><button class="btn btn-ghost" id="btnRetry">' + icon('refresh') + 'Coba lagi</button></div>';
        const r = $('#btnRetry', body); if (r) r.onclick = reload;
      });
    }
  }
  function setTitle(t, s) { $('#pgTitle').textContent = t || ''; $('#pgSub').textContent = s || ''; document.title = (t ? t + ' · ' : '') + 'e-Raport SDIT Al-Multazam'; }

  function renderSelectors(page) {
    const box = $('#tbSel'); if (!box) return;
    let h = '<div class="pill-select"><label for="selTa">Tahun Ajaran</label><select id="selTa">' +
      state.ta_list.slice().reverse().map(t => '<option value="' + esc(t.ta_id) + '"' + (t.ta_id === state.ta ? ' selected' : '') + '>' + esc(t.tahun + ' Sem ' + t.semester) + (t.ta_id === state.ta_aktif ? ' (aktif)' : '') + '</option>').join('') + '</select></div>';
    if (page.kelas && isAdmin()) {
      h += '<div class="pill-select"><label for="selKelas">Kelas</label><select id="selKelas">' +
        state.kelas.map(k => '<option value="' + k.kelas_id + '"' + (k.kelas_id === kelasAktif() ? ' selected' : '') + '>' + esc(k.label) + '</option>').join('') + '</select></div>';
    }
    if (page.level && isAdmin()) {
      h += '<div class="pill-select"><label for="selLevel">Level</label><select id="selLevel">' +
        [1, 2, 3, 4, 5, 6].map(l => '<option value="' + l + '"' + (l === levelAktif() ? ' selected' : '') + '>Kelas ' + l + '</option>').join('') + '</select></div>';
    }
    box.innerHTML = h;
    const guardOk = async () => !(current.guard && current.guard()) || await UI.confirm('Ada perubahan yang belum disimpan. Lanjutkan?', { danger: true, ok: 'Lanjutkan' });
    $('#selTa').onchange = async e => {
      const v = e.target.value;
      if (!(await guardOk())) { e.target.value = state.ta; return; }
      current.guard = null;
      API.invalidate();
      try { await boot(v); renderNav(); reload(); UI.toast('Beralih ke ' + taLabel(v)); }
      catch (ex) { UI.toast(ex.message, 'err'); }
    };
    const sk = $('#selKelas');
    if (sk) sk.onchange = async e => { if (!(await guardOk())) { e.target.value = kelasAktif(); return; } current.guard = null; state.kelasSel = e.target.value; savePref(); renderNav(); reload(); };
    const sl = $('#selLevel');
    if (sl) sl.onchange = async e => { if (!(await guardOk())) { e.target.value = levelAktif(); return; } current.guard = null; state.levelSel = Number(e.target.value); savePref(); reload(); };
  }

  /* ---------- helper bersama untuk halaman ---------- */
  /** Bar simpan melayang: muncul saat ada perubahan. */
  function saveBar(host, grid, onSave, opt) {
    opt = opt || {};
    const bar = document.createElement('div');
    bar.style.display = 'none';
    bar.className = 'save-bar';
    bar.innerHTML = '<span class="grow" data-t></span><button class="btn btn-ghost btn-sm" data-u>' + icon('undo') + 'Batalkan</button><button class="btn btn-mint" id="btnSimpan">' + icon('save') + 'Simpan <span class="kbd" style="margin-left:4px">Ctrl+S</span></button>';
    host.appendChild(bar);
    const upd = () => {
      const d = grid.isDirty() || (opt.extraDirty && opt.extraDirty());
      bar.style.display = d ? 'flex' : 'none';
      const n = grid.dirtyRowIdx().length, e = grid.errorCount();
      bar.querySelector('[data-t]').textContent = e ? e + ' sel bermasalah — perbaiki sel merah sebelum menyimpan' : (n ? n + ' baris belum disimpan' : 'Ada perubahan belum disimpan');
      bar.querySelector('#btnSimpan').disabled = e > 0;
    };
    bar.querySelector('[data-u]').onclick = async () => { if (await UI.confirm('Batalkan semua perubahan yang belum disimpan?', { ok: 'Batalkan perubahan' })) { grid.setRows(grid.orig); if (opt.onReset) opt.onReset(); upd(); } };
    let menyimpan = false, ulang = false, timer = null;
    /** Satu pintu simpan untuk tombol Simpan / Ctrl+S dan autosave setelah paste. */
    const simpan = async auto => {
      if (!grid.isDirty()) return;
      if (grid.errorCount()) { if (!auto) UI.toast('Masih ada sel bermasalah (merah).', 'err'); upd(); return; }
      if (menyimpan) { ulang = true; return; }
      menyimpan = true;
      const b = bar.querySelector('#btnSimpan');
      await UI.busy(b, async () => {
        try { await onSave(grid.changedRows()); UI.toast(auto ? 'Tersimpan otomatis ✓' : 'Perubahan tersimpan.', 'ok', auto ? 1600 : 3200); }
        catch (e) { if (!e.batal) UI.toast((auto ? 'Gagal simpan otomatis: ' : '') + e.message + (auto ? ' — klik Simpan untuk mencoba lagi.' : ''), 'err'); }
      }, auto ? 'Menyimpan otomatis…' : 'Menyimpan…');
      menyimpan = false;
      upd();
      if (ulang) { ulang = false; if (opt.autosave) simpan(true); }
    };
    bar.querySelector('#btnSimpan').onclick = () => simpan(false);
    upd();
    upd.autoSimpan = () => {
      if (!opt.autosave) return;
      clearTimeout(timer);
      if (grid.errorCount()) { upd(); return; }
      timer = setTimeout(() => simpan(true), 2000);
      bar.querySelector('[data-t]').textContent = 'Data ditempel — tersimpan otomatis dalam 2 detik…';
    };
    return upd;
  }

  /** Bangun halaman berbasis grid tempel-Excel secara deklaratif. */
  async function gridPage(body, api, cfg) {
    let grid = null;
    // cfg.cache: tampilkan data tersimpan seketika, lalu segarkan diam-diam di latar
    const meta = cfg.cache
      ? await API.cached(cfg.cache.key, cfg.cache.action, cfg.cache.data, fresh => {
        if (!api.alive() || !grid || grid.isDirty() || JSON.stringify(fresh.rows) === JSON.stringify(meta.rows)) return;
        Object.assign(meta, fresh); grid.setRows(fresh.rows);
      }, 4000)
      : await cfg.load();
    if (!api.alive()) return;
    const ro = !!(cfg.readOnly && cfg.readOnly(meta));
    body.innerHTML = (cfg.header ? cfg.header(meta) : '') +
      '<div class="card" style="padding:16px">' +
      '<div class="toolbar" data-tools>' + (cfg.title ? '<div class="grow"><h3 style="margin:0">' + esc(cfg.title(meta)) + '</h3>' + (cfg.subtitle ? '<p class="card-sub" style="margin:2px 0 0">' + cfg.subtitle(meta) + '</p>' : '') + '</div>' : '<div class="grow"></div>') + '</div>' +
      '<div data-grid></div>' +
      '<div class="xg-foot">' + (ro ? icon('lock') + '<span>' + esc(cfg.roMsg ? cfg.roMsg(meta) : 'Hanya dapat dilihat.') + '</span>' :
        '<span><span class="kbd">Ctrl</span>+<span class="kbd">V</span> tempel dari Excel</span><span><span class="kbd">Ctrl</span>+<span class="kbd">Z</span> batal</span><span><span class="kbd">Ctrl</span>+<span class="kbd">D</span> isi ke bawah</span><span><span class="kbd">Del</span> hapus isi</span><span>Klik dua kali / ketik untuk mengubah</span>') + '</div>' +
      '</div>' + (cfg.footer ? cfg.footer(meta) : '');
    let upd = null;
    grid = new Grid($('[data-grid]', body), {
      columns: cfg.columns(meta), rows: meta.rows, frozen: cfg.frozen == null ? 2 : cfg.frozen, readOnly: ro,
      allowAdd: cfg.allowAdd, newRow: cfg.newRow, skipEmptyRows: !!cfg.skipEmptyRows, label: cfg.label, roMsg: cfg.roMsg ? cfg.roMsg(meta) : '',
      onRowChange: cfg.onRowChange ? (row, r) => cfg.onRowChange(row, r, meta) : null,
      onChange: () => upd && upd(),
      onPaste: () => upd && upd.autoSimpan && upd.autoSimpan()
    });
    api.onLeave(() => grid.destroy());
    api.setGuard(() => grid.isDirty());
    const tools = $('[data-tools]', body);
    (cfg.tools ? cfg.tools(meta, grid, ro) : []).forEach(t => {
      if (!t) return;
      const b = document.createElement('button');
      b.className = 'btn btn-sm ' + (t.cls || 'btn-ghost');
      b.innerHTML = icon(t.icon || 'plus') + esc(t.label);
      if (t.title) b.title = t.title;
      b.onclick = () => t.onClick(b, grid, meta);
      tools.appendChild(b);
    });
    if (!ro) {
      upd = saveBar(body.querySelector('.card'), grid, async rows => {
        const seq0 = grid.seq, snap = grid.rows.map(r => Object.assign({}, r));
        const res = await cfg.save(rows, meta, grid);
        ['cetak:', 'dash', 'rekap:'].forEach(p => API.invalidate(p));
        if (grid.seq !== seq0) {
          // guru masih mengetik selama proses simpan → jangan timpa isian barunya
          grid.rebase(snap);
          if (res && res.rows) { Object.assign(meta, res); if (cfg.cache) API.invalidate(cfg.cache.key); }
        } else if (res && res.rows) { Object.assign(meta, res); grid.setRows(res.rows); if (cfg.cache) API.prime(cfg.cache.key, Object.assign({}, meta)); }
        else grid.setRows(grid.rows);
        if (cfg.afterSave) cfg.afterSave(res, meta, grid);
      }, { autosave: !!cfg.autosave });
    }
    if (cfg.after) cfg.after(meta, grid, body);
    return { meta: meta, grid: grid };
  }

  function emptyCard(ic, judul, teks, aksi) {
    return '<div class="card empty"><div class="li-ic">' + icon(ic) + '</div><b>' + esc(judul) + '</b><p>' + teks + '</p>' + (aksi || '') + '</div>';
  }

  /** Minta konfirmasi sebelum menyimpan; batal = lempar galat senyap. */
  async function konfirmasiSimpan(pesan, ok) {
    if (!(await UI.confirm(pesan, { ok: ok || 'Ya, simpan' }))) { const e = new Error('Dibatalkan'); e.batal = true; throw e; }
  }

  window.App = {
    konfirmasiSimpan: konfirmasiSimpan,
    state: state, start: start, boot: boot, page: (id, def) => { PAGES[id] = def; }, go: go, reload: reload, renderNav: renderNav,
    sessionExpired: sessionExpired, isAdmin: isAdmin, isArsip: isArsip, kelasAktif: kelasAktif, kelasObj: kelasObj, levelAktif: levelAktif,
    levelSet: levelSet, mapelLevel: mapelLevel, taLabel: taLabel, saveBar: saveBar, gridPage: gridPage, emptyCard: emptyCard, ekskulAktif: ekskulAktif
  };
})();
