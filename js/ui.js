/* =========================================================
 * UI helpers: ikon SVG, toast, modal, konfirmasi, util
 * ========================================================= */
(function () {
  const P = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1Z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
    heart: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13 17 22l-5-3-5 3 1.5-9"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
    archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
    school: '<path d="m4 6 8-4 8 4"/><path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2"/><path d="M18 5v17M6 5v17"/><circle cx="12" cy="9" r="2"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    door: '<path d="M3 21h18"/><path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16"/><path d="M14 12h.01"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    quote: '<path d="M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    unlock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="m2 2 20 20"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    down: '<path d="M12 5v14M19 12l-7 7-7-7"/>',
    undo: '<path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-15-6.7L3 13"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8Z"/>'
  };
  const icon = (n, cls) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || P.info) + '</svg>';

  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tglIndo = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1] : (s || ''); };
  const inisial = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  const namaRapi = n => String(n || '').toLowerCase().replace(/(^|[\s'\-.])([a-z])/g, (a, b, c) => b + c.toUpperCase());

  function toast(msg, type, ms) {
    const box = $('#toasts');
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'ok');
    el.innerHTML = icon(type === 'err' ? 'alert' : type === 'warn' ? 'info' : 'check') + '<div>' + esc(msg) + '</div>';
    box.appendChild(el);
    setTimeout(() => { el.classList.add('hide'); setTimeout(() => el.remove(), 220); }, ms || (type === 'err' ? Math.max(6000, String(msg).length * 70) : 3200));
  }

  function modal(opt) {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal ' + (opt.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opt.title) + '">' +
      '<div class="modal-h"><h3>' + esc(opt.title) + '</h3><button class="btn btn-ghost btn-icon btn-sm" data-x aria-label="Tutup">' + icon('x') + '</button></div>' +
      '<div class="modal-b"></div>' + (opt.actions && opt.actions.length ? '<div class="modal-f"></div>' : '') + '</div>';
    const body = $('.modal-b', bg);
    if (typeof opt.body === 'string') body.innerHTML = opt.body; else if (opt.body) body.appendChild(opt.body);
    const prevFocus = document.activeElement;
    const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); if (prevFocus && prevFocus.focus) prevFocus.focus(); if (opt.onClose) opt.onClose(); };
    const onKey = e => { if (e.key === 'Escape' && !opt.noEsc) close(); };
    document.addEventListener('keydown', onKey);
    $('[data-x]', bg).onclick = close;
    bg.addEventListener('mousedown', e => { if (e.target === bg && !opt.noBackdrop) close(); });
    if (opt.actions) {
      const f = $('.modal-f', bg);
      opt.actions.forEach(a => {
        const b = document.createElement('button');
        b.className = 'btn ' + (a.cls || 'btn-ghost');
        b.innerHTML = (a.icon ? icon(a.icon) : '') + esc(a.label);
        b.onclick = () => a.onClick ? a.onClick(close, b) : close();
        f.appendChild(b);
      });
    }
    document.body.appendChild(bg);
    setTimeout(() => { const f = $('input,select,textarea,button.btn-primary', body) || $('.modal-f .btn-primary', bg); if (f) f.focus(); }, 30);
    if (opt.onOpen) opt.onOpen(bg, close);
    return { el: bg, body: body, close: close };
  }

  function confirmBox(msg, o) {
    o = o || {};
    return new Promise(res => {
      let done = false;
      const m = modal({
        title: o.title || 'Konfirmasi', body: '<p style="margin:0 0 6px">' + msg + '</p>',
        onClose: () => { if (!done) res(false); },
        actions: [
          { label: o.cancel || 'Batal', onClick: c => { done = true; res(false); c(); } },
          { label: o.ok || 'Ya, lanjutkan', cls: o.danger ? 'btn-danger' : 'btn-primary', onClick: c => { done = true; res(true); c(); } }
        ]
      });
      return m;
    });
  }

  async function busy(btn, fn, label) {
    if (!btn) return fn();
    const old = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spin"></span>' + esc(label || 'Memproses…');
    try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = old; }
  }

  function download(base64, name, mime) {
    const bin = atob(base64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([arr], { type: mime || 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  let chartP = null;
  function loadChart() {
    if (window.Chart) return Promise.resolve(window.Chart);
    if (!chartP) chartP = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
      s.onload = () => {
        Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
        Chart.defaults.color = '#5B6F69';
        Chart.defaults.plugins.legend.labels.usePointStyle = true;
        res(window.Chart);
      };
      s.onerror = () => rej(new Error('Gagal memuat grafik'));
      document.head.appendChild(s);
    });
    return chartP;
  }
  const COLORS = ['#0F5B4F', '#5CB98A', '#C9DF6A', '#F07A1A', '#2B8E9E', '#A3C4B5', '#7A5AA8', '#D8B04A'];

  function skeleton(rows) {
    let h = '<div class="grid g-4" style="margin-bottom:18px">';
    for (let i = 0; i < 4; i++) h += '<div class="sk" style="height:104px"></div>';
    h += '</div><div class="sk" style="height:' + (rows || 360) + 'px"></div>';
    return h;
  }

  function wave() {
    return '<svg class="wave" viewBox="0 0 90 26"><path d="M2 18c8-12 14-12 22 0s14 12 22 0 14-12 22 0 12 8 20 2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  }
  function scene() {
    return '<svg class="scene" viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 90 C60 60 120 70 180 88 S300 60 400 80 V150 H0Z" fill="#2E9A73" opacity=".55"/>' +
      '<path d="M0 112 C80 92 140 120 220 104 S340 96 400 108 V150 H0Z" fill="#1E7D5E"/>' +
      '<rect x="250" y="40" width="22" height="70" rx="3" fill="#57C3B0" opacity=".85"/><rect x="276" y="22" width="18" height="88" rx="3" fill="#8FD6C0" opacity=".8"/>' +
      '<rect x="298" y="52" width="26" height="58" rx="3" fill="#3FA894" opacity=".9"/><path d="M60 112 l10-30 10 30z M80 114 l12-38 12 38z M340 110 l9-26 9 26z" fill="#145C46"/>' +
      '<path d="M0 132 C90 120 160 138 240 128 S360 122 400 130 V150 H0Z" fill="#0E4F3D"/></svg>';
  }
  function hills() {
    return '<svg class="hills" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 170 C100 120 200 140 300 165 S480 120 600 150 V300 H0Z" fill="#ffffff" opacity=".08"/>' +
      '<path d="M0 210 C120 170 220 220 330 196 S520 170 600 190 V300 H0Z" fill="#ffffff" opacity=".1"/>' +
      '<path d="M380 196 V90 h26 v106 M414 196 V60 h22 v136 M444 196 V110 h30 v86" fill="#ffffff" opacity=".14"/>' +
      '<path d="M0 250 C140 228 260 262 380 244 S540 236 600 246 V300 H0Z" fill="#0B4A40" opacity=".55"/></svg>';
  }

  function debounce(fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(this, a), ms); }; }

  /** Kecilkan gambar di browser sebelum diunggah (hemat kuota & cepat dicetak). */
  function resizeImage(file, maxSide) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const s = Math.min(1, (maxSide || 600) / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/png'));
        };
        img.onerror = () => rej(new Error('Berkas bukan gambar yang valid.'));
        img.src = fr.result;
      };
      fr.onerror = () => rej(new Error('Gagal membaca berkas.'));
      fr.readAsDataURL(file);
    });
  }

  window.UI = { icon, esc, $, $$, toast, modal, confirm: confirmBox, busy, download, loadChart, COLORS, skeleton, wave, scene, hills, tglIndo, inisial, namaRapi, debounce, resizeImage };
})();
