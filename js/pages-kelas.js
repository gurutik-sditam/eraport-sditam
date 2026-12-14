/* =========================================================
 * Halaman wali kelas: dashboard, siswa, nilai, rekap, kokurikuler,
 * ekskul, kesehatan & kehadiran, prestasi, catatan, cetak, mutasi, buku induk
 * ========================================================= */
(function () {
  const { icon, esc, $, $$ } = UI;
  const S = App.state;

  /* ---------- util ---------- */
  function noKelas(body) {
    body.innerHTML = App.emptyCard('door', 'Belum ada kelas', App.isAdmin() ? 'Pilih kelas di bagian atas.' : 'Akun Anda belum ditugaskan sebagai wali kelas pada tahun ajaran ini. Hubungi admin.');
  }
  function kelasCtx(ctx, body) {
    if (!ctx.kelasId) { noKelas(body); return null; }
    return ctx.kelas;
  }
  function terkunciMsg(m) { return m.terkunci ? 'Rapor kelas ini sudah DIKUNCI wali kelas. Wali kelas dapat membuka kunci di menu Cetak & PDF.' : 'Tahun ajaran arsip hanya dapat dilihat.'; }
  function roNilai(m) { return m.terkunci || App.isArsip(); }
  function hitungNA(row) {
    const set = S.sekolah || {};
    const tps = [];
    for (let i = 1; i <= 18; i++) { const v = row['tp' + i]; if (v !== '' && v != null && !isNaN(Number(v))) tps.push(Number(v)); }
    const num = v => (v === '' || v == null || isNaN(Number(v)) ? null : Number(v));
    const sts = num(row.sts), sas = num(row.sas);
    if (set.na_mode === 'bobot') {
      const parts = [];
      if (tps.length) parts.push([tps.reduce((a, b) => a + b, 0) / tps.length, Number(set.bobot_tp) || 0]);
      if (sts !== null) parts.push([sts, Number(set.bobot_sts) || 0]);
      if (sas !== null) parts.push([sas, Number(set.bobot_sas) || 0]);
      const tw = parts.reduce((a, p) => a + p[1], 0);
      return parts.length && tw ? Math.round(parts.reduce((a, p) => a + p[0] * p[1], 0) / tw) : '';
    }
    const all = tps.concat([sts, sas].filter(v => v !== null));
    return all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : '';
  }
  const colNo = { key: 'no_absen', title: 'No', width: 52, type: 'ro', center: true };
  const colNama = { key: 'nama', title: 'Nama Peserta Didik', width: 240, type: 'ro' };
  const ABC = [{ v: 'A', l: 'A' }, { v: 'B', l: 'B' }, { v: 'C', l: 'C' }];
  const CAP = [{ v: 'SB', l: 'SB', d: 'Sangat Berkembang' }, { v: 'BSH', l: 'BSH', d: 'Berkembang Sesuai Harapan' }, { v: 'MB', l: 'MB', d: 'Sedang Berkembang' }, { v: 'BB', l: 'BB', d: 'Mulai Berkembang' }];

  const raporCache = k => ({ key: 'rapor:' + k, action: 'rapor.get', data: { kelas_id: k } });
  const siswaCache = k => ({ key: 'siswa:' + k, action: 'siswa.get', data: { kelas_id: k } });
  const pre = c => c.kelasId && API.cached(c.key || ('rapor:' + c.kelasId), 'rapor.get', { kelas_id: c.kelasId }).catch(() => { });
  const preSiswa = c => c.kelasId && API.cached('siswa:' + c.kelasId, 'siswa.get', { kelas_id: c.kelasId }).catch(() => { });
  async function simpanRapor(kelasId, rows, keys, bagian) {
    const data = rows.map(r => { const o = { siswa_id: r.siswa_id }; keys.forEach(k => { o[k] = r[k]; }); return o; });
    const res = await API.call('rapor.simpan', { kelas_id: kelasId, rows: data, bagian: bagian });
    API.invalidate('dash');
    return res;
  }

  /* =========================================================
   * DASHBOARD
   * ========================================================= */
  App.page('dashboard', {
    title: () => 'Dashboard',
    sub: () => App.isAdmin() ? 'Pantau progres pengisian rapor seluruh kelas' : 'Mari cek progres pengisian rapor kelas Anda',
    prefetch: c => { if (!App.isAdmin() && c.kelasId) API.cached('dashk:' + c.kelasId, 'dash.kelas', { kelas_id: c.kelasId }); },
    render: async (body, ctx, api) => {
      if (App.isAdmin()) return App.dashSekolah(body, ctx, api, 0);
      if (!ctx.kelasId) {
        if (S.user.koorlev) return App.dashSekolah(body, ctx, api, S.user.koorlev);
        return noKelas(body);
      }
      const draw = d => dashKelas(body, ctx, api, d);
      const d = await API.cached('dashk:' + ctx.kelasId, 'dash.kelas', { kelas_id: ctx.kelasId }, fresh => { if (api.alive()) draw(fresh); }, 20000);
      if (api.alive()) draw(d);
    }
  });

  async function dashKelas(body, ctx, api, d) {
    const k = ctx.kelas;
    const now = new Date();
    const hari = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'][now.getDay()];
    const tahap = d.modul.map(m => ({ label: m.label, id: m.id, pct: m.total ? Math.round(m.terisi / m.total * 100) : 0, terisi: m.terisi, total: m.total }));
    const kurang = d.mapel.filter(m => m.terisi < m.total);
    body.innerHTML =
      '<div class="grid g-main">' +
      '<div class="grid" style="align-content:start">' +
      '<div class="grid g-3">' +
      '<div class="stat lime"><div class="chip-date"><small>' + hari + '</small><b>' + now.getDate() + '</b></div><div><div class="lbl">Progres pengisian</div><div class="val">' + d.progres + '%</div></div>' + UI.wave() + '</div>' +
      '<div class="stat mint"><div class="chip-date"><small>Siswa</small><b>' + d.siswa + '</b></div><div><div class="lbl">Laki-laki / Perempuan</div><div class="val">' + d.L + ' / ' + d.P + '</div></div>' + UI.wave() + '</div>' +
      '<div class="stat teal"><div class="chip-date"><small>Rata²</small><b>' + (d.rata === '' ? '–' : Math.round(d.rata)) + '</b></div><div><div class="lbl">Rata-rata nilai kelas</div><div class="val">' + (d.rata === '' ? 'Belum ada' : d.rata) + '</div></div>' + UI.wave() + '</div>' +
      '</div>' +
      '<div class="grid g-2">' +
      '<div class="card"><h3>Kelengkapan data</h3><p class="card-sub">Klik untuk langsung mengisi bagian yang belum lengkap</p>' +
      tahap.map(t => '<a class="prog-row" href="#/' + t.id + '" style="text-decoration:none;color:inherit"><b>' + esc(t.label) + '</b><span class="small muted">' + t.terisi + '/' + t.total + ' · ' + t.pct + '%</span><div class="progress ' + (t.pct === 100 ? '' : t.pct > 0 ? 'lime' : 'warn') + '"><i style="width:' + t.pct + '%"></i></div></a>').join('') +
      '</div>' +
      '<div class="card"><div class="card-head"><h3>Nilai per mapel</h3>' + (kurang.length ? '<span class="badge warn">' + kurang.length + ' belum lengkap</span>' : '<span class="badge ok">Lengkap</span>') + '</div>' +
      '<div style="max-height:300px;overflow:auto">' + d.mapel.map(m => {
        const pct = m.total ? Math.round(m.terisi / m.total * 100) : 0;
        return '<a class="list-item" href="#/nilai?mapel=' + m.mapel_id + '" style="text-decoration:none;color:inherit"><div class="li-ic">' + icon('book') + '</div><div class="li-main"><b>' + esc(m.nama) + '</b><small>' + (m.ada_tp ? m.terisi + ' dari ' + m.total + ' siswa · rata-rata ' + (m.rata === '' ? '–' : m.rata) : 'TP belum diisi koorlev') + '</small></div>' +
          '<span class="badge ' + (pct === 100 ? 'ok' : pct ? 'lime' : 'warn') + '">' + pct + '%</span></a>';
      }).join('') + '</div></div>' +
      '</div>' +
      '<div class="grid g-2">' +
      '<div class="card"><h3>Rata-rata per mapel</h3><p class="card-sub">Nilai akhir rata-rata kelas</p><div class="chart-box"><canvas id="chMapel"></canvas></div></div>' +
      '<div class="card"><h3>Sebaran predikat</h3><p class="card-sub">Seluruh nilai akhir mapel di kelas ini</p><div class="chart-box"><canvas id="chPred"></canvas></div></div>' +
      '</div>' +
      '<div class="grid g-2">' +
      '<div class="card"><h3>Rata-rata tertinggi</h3>' + listSiswa(d.top) + '</div>' +
      '<div class="card"><h3>Perlu pendampingan</h3>' + listSiswa(d.bawah) + '</div>' +
      '</div></div>' +
      '<aside class="hero">' +
      '<div class="avatar">' + esc(UI.inisial(d.walas || S.user.nama)) + '</div>' +
      '<h3>' + esc(d.walas || S.user.nama) + '</h3><p>Wali Kelas ' + esc(k ? k.label : '') + '</p>' +
      '<div class="hero-box"><div><small>Status rapor</small><b>' + (d.terkunci ? 'Terkunci' : 'Draf') + '</b></div><div style="text-align:right"><small>Fase</small><b>' + (d.level <= 2 ? 'A' : d.level <= 4 ? 'B' : 'C') + '</b></div></div>' +
      '<div class="hero-big"><small style="opacity:.8">' + esc(App.taLabel(S.ta)) + '</small><b>' + esc(k ? k.label : '') + '</b>' +
      '<a class="btn btn-mint" style="margin-top:16px" href="#/cetak">' + icon('printer') + 'Cetak & PDF</a></div>' +
      UI.scene() + '</aside>' +
      '</div>';
    try {
      const Chart = await UI.loadChart();
      if (!api.alive()) return;
      const c1 = $('#chMapel', body), c2 = $('#chPred', body);
      if (!c1 || !c2) return;
      const ch1 = new Chart(c1, { type: 'bar', data: { labels: d.mapel.map(m => m.singkatan), datasets: [{ label: 'Rata-rata', data: d.mapel.map(m => m.rata || 0), backgroundColor: d.mapel.map((m, i) => i % 2 ? '#5CB98A' : '#0F5B4F'), borderRadius: 8, maxBarThickness: 28 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { min: 0, max: 100, grid: { color: '#EEF3F0' } }, x: { grid: { display: false } } } } });
      const pk = Object.keys(d.predikat);
      const ch2 = new Chart(c2, { type: 'doughnut', data: { labels: pk, datasets: [{ data: pk.map(k2 => d.predikat[k2]), backgroundColor: UI.COLORS, borderWidth: 0 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right' } } } });
      api.onLeave(() => { ch1.destroy(); ch2.destroy(); });
    } catch (e) { /* grafik opsional */ }
  }
  function listSiswa(arr) {
    if (!arr || !arr.length) return '<p class="muted small">Belum ada nilai.</p>';
    return arr.map((s, i) => '<div class="list-item"><div class="li-ic" style="background:' + (i === 0 ? 'var(--lime)' : 'var(--primary-50)') + '"><b>' + (i + 1) + '</b></div><div class="li-main"><b>' + esc(UI.namaRapi(s.nama)) + '</b></div><span class="badge">' + s.rata + '</span></div>').join('');
  }

  /* =========================================================
   * DATA SISWA
   * ========================================================= */
  const SISWA_COLS = [
    ['no_absen', 'No', 56, 'num'], ['nis', 'NIS', 110], ['nisn', 'NISN', 118], ['nama', 'Nama Peserta Didik', 240],
    ['jk', 'L/P', 56, 'jk'], ['tempat_lahir', 'Tempat Lahir', 130], ['tgl_lahir', 'Tanggal Lahir', 130], ['agama', 'Agama', 90],
    ['pend_sebelumnya', 'Pend. Sebelumnya', 130], ['alamat', 'Alamat Peserta Didik', 200], ['nama_ayah', 'Nama Ayah', 170], ['nama_ibu', 'Nama Ibu', 170],
    ['kerja_ayah', 'Pekerjaan Ayah', 140], ['kerja_ibu', 'Pekerjaan Ibu', 140], ['jalan_ortu', 'Alamat Orang Tua', 300],
    ['nama_wali', 'Nama Wali', 160],
    ['kerja_wali', 'Pekerjaan Wali', 140], ['alamat_wali', 'Alamat Wali', 180], ['telp', 'No. Telepon', 130]
  ];
  App.page('siswa', {
    title: 'Data Siswa', kelas: true, prefetch: preSiswa,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Tempel langsung dari Excel (urutan kolom sama seperti sheet Data Siswa)',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      await App.gridPage(body, api, {
        label: 'Data siswa', autosave: true,
        cache: siswaCache(ctx.kelasId),
        readOnly: m => m.terkunci || App.isArsip(),
        roMsg: terkunciMsg,
        title: m => m.rows.length + ' siswa',
        subtitle: () => 'Salin dari Excel mulai kolom <b>NO</b> sampai <b>TELEPON</b>, klik sel <b>No</b> baris 1, lalu tekan <span class="kbd">Ctrl</span>+<span class="kbd">V</span>. Siswa baru otomatis bertambah.<br>Nilai melekat pada siswa berdasarkan <b>NISN</b>, bukan nomor baris — menempel ulang dengan urutan berbeda tidak akan menukar nilai antar-anak.',
        frozen: 4, allowAdd: true, skipEmptyRows: true, newRow: () => ({}),
        columns: () => SISWA_COLS.map(c => {
          const o = { key: c[0], title: c[1], width: c[2] };
          if (c[3] === 'num') Object.assign(o, { type: 'num', min: 1, max: 99 });
          if (c[3] === 'jk') Object.assign(o, { type: 'select', options: [{ v: 'L', l: 'L' }, { v: 'P', l: 'P' }], parse: v => (/^l/i.test(v) ? 'L' : /^p/i.test(v) ? 'P' : v) });
          if (c[0] === 'nama') Object.assign(o, { required: true, upper: true });
          if (c[0] === 'nisn') o.validate = v => (/^\d{6,12}$/.test(v) ? null : 'NISN harus 6–12 digit angka');
          return o;
        }),
        tools: (m, grid, ro) => ro ? [] : [{ label: 'Tambah baris', icon: 'plus', onClick: () => grid.addRow() }],
        save: async (rows, meta, grid) => {
          const kosong = r => SISWA_COLS.every(c => String(r[c[0]] == null ? '' : r[c[0]]).trim() === '');
          // Siswa lama yang tidak ada lagi di tabel (barisnya dikosongkan, atau tertimpa siswa lain dengan NISN berbeda)
          // = dikeluarkan dari daftar kelas. Pencocokan sama seperti server: berdasarkan NISN.
          const isi = grid.rows.filter(r => !kosong(r));
          const nisnBaru = {}; isi.forEach(r => { const n = String(r.nisn || '').trim(); if (n) nisnBaru[n] = true; });
          const hapus = grid.orig.filter(o => {
            if (!o.siswa_id) return false;
            const n = String(o.nisn || '').trim();
            if (n) return !nisnBaru[n];
            return !isi.some(r => r.siswa_id === o.siswa_id);
          });
          if (hapus.length) {
            const nama = hapus.map(o => o.nama).filter(Boolean);
            await App.konfirmasiSimpan('<b>' + hapus.length + ' siswa lama</b> tidak ada lagi di tabel dan akan <b>dikeluarkan dari daftar kelas</b>' +
              (nama.length ? ':<br><span class="small">' + nama.slice(0, 8).map(esc).join(', ') + (nama.length > 8 ? ', dan ' + (nama.length - 8) + ' lainnya' : '') + '</span>' : '.') +
              '<br><br>Nilai mereka <b>tidak dihapus</b>. Bila NISN yang sama ditempel lagi, siswa dan nilainya kembali. Untuk siswa yang pindah sekolah, gunakan menu <b>Mutasi</b>.', 'Ya, simpan');
          }
          const res = await API.call('siswa.simpan', { kelas_id: ctx.kelasId, rows: rows.filter(r => !kosong(r)), hapus: hapus.map(r => r.siswa_id) });
          API.invalidate();
          return res;
        }
      });
    }
  });

  /* =========================================================
   * INPUT NILAI
   * ========================================================= */
  App.page('nilai', {
    title: 'Input Nilai', kelas: true,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Nilai per TP, STS dan SAS — deskripsi capaian tersusun otomatis',
    render: async (body, ctx, api) => {
      const k = kelasCtx(ctx, body); if (!k) return;
      const mapel = App.mapelLevel(k.level);
      if (!mapel.length) { body.innerHTML = App.emptyCard('book', 'Belum ada mapel aktif', 'Koordinator level belum mengaktifkan mapel untuk level ' + k.level + '.'); return; }
      const mid = mapel.some(m => m.mapel_id === ctx.params.mapel) ? ctx.params.mapel : mapel[0].mapel_id;
      const chips = '<div class="chips" role="tablist">' + mapel.map(m => '<a class="chip' + (m.mapel_id === mid ? ' on' : '') + '" role="tab" href="#/nilai?mapel=' + m.mapel_id + '">' + esc(m.nama_tampil) + '</a>').join('') + '</div>';
      body.innerHTML = chips + '<div data-in><div class="sk" style="height:420px"></div></div>';
      const inner = $('[data-in]', body);
      await App.gridPage(inner, api, {
        label: 'Nilai', autosave: true,
        cache: { key: 'nilai:' + ctx.kelasId + ':' + mid, action: 'nilai.get', data: { kelas_id: ctx.kelasId, mapel_id: mid } },
        readOnly: roNilai, roMsg: terkunciMsg,
        header: m => (!m.tps.length ? '<div class="banner warn">' + icon('info') + '<div><b>TP untuk ' + esc(m.mapel.nama_tampil) + ' belum diisi koordinator level.</b> Nilai STS/SAS tetap bisa diisi, tetapi deskripsi capaian baru muncul setelah TP diisi.' + (S.user.koorlev === k.level ? ' <a href="#/lv-tp?mapel=' + mid + '">Isi TP sekarang →</a>' : '') + '</div></div>' : ''),
        title: m => m.mapel.nama_tampil,
        subtitle: m => m.tps.length + ' TP · kosongkan sel bila tidak dinilai, isi <b>0</b> bila siswa tidak mengerjakan',
        frozen: 2,
        columns: m => {
          const cols = [colNo, colNama];
          m.tps.forEach(t => cols.push({ key: 'tp' + t.no, title: 'TP ' + t.no, sub: t.deskripsi.slice(0, 14) + '…', tip: 'TP ' + t.no + ': ' + t.deskripsi, width: 72, type: 'num', min: 0, max: 100 }));
          cols.push({ key: 'sts', title: 'STS', sub: 'tengah smt', width: 70, type: 'num', min: 0, max: 100 });
          cols.push({ key: 'sas', title: 'SAS', sub: 'akhir smt', width: 70, type: 'num', min: 0, max: 100 });
          cols.push({ key: 'na', title: 'Nilai Akhir', width: 82, type: 'calc', compute: r => hitungNA(r) });
          cols.push({ key: 'desk', title: 'Deskripsi otomatis', width: 460, type: 'ro', display: (v, r) => (r._ubah ? '↻ akan diperbarui setelah disimpan' : v) });
          cols.push({ key: 'desk_manual', title: 'Deskripsi manual (opsional)', sub: 'mengganti deskripsi otomatis', width: 300, edWidth: 520 });
          return cols;
        },
        onRowChange: r => { r._ubah = true; },
        after: (m, grid, b) => {
          if (!m.tps.length) return;
          const card = document.createElement('div');
          card.className = 'card';
          card.style.marginTop = '18px';
          card.innerHTML = '<h3>Tujuan Pembelajaran — ' + esc(m.mapel.nama_tampil) + '</h3><p class="card-sub">Diatur koordinator level. Deskripsi memakai TP dengan nilai tertinggi dan terendah.</p><ul class="tp-list">' +
            m.tps.map(t => '<li><b>TP ' + t.no + '</b><span>' + esc(t.deskripsi) + '</span></li>').join('') + '</ul>';
          b.appendChild(card);
        },
        save: async rows => {
          const res = await API.call('nilai.simpan', { kelas_id: ctx.kelasId, mapel_id: mid, rows: rows.map(r => { const o = { siswa_id: r.siswa_id, sts: r.sts, sas: r.sas, desk_manual: r.desk_manual }; for (let i = 1; i <= 18; i++) if (r['tp' + i] !== undefined) o['tp' + i] = r['tp' + i]; return o; }) });
          API.invalidate('dash'); API.invalidate('rapor:' + ctx.kelasId);
          return res;
        }
      });
    }
  });

  /* =========================================================
   * REKAP NILAI
   * ========================================================= */
  App.page('rekap', {
    title: 'Rekap Nilai Akhir', kelas: true, prefetch: c => c.kelasId && API.cached('rekap:' + c.kelasId, 'rekap.get', { kelas_id: c.kelasId }).catch(() => { }),
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Nilai akhir seluruh mapel, rata-rata dan peringkat',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      const d = await API.cached('rekap:' + ctx.kelasId, 'rekap.get', { kelas_id: ctx.kelasId });
      if (!api.alive()) return;
      const tsv = () => ['No\tNama\t' + d.mapel.map(m => m.singkatan).join('\t') + '\tRata-rata\tPeringkat']
        .concat(d.rows.map(r => [r.no_absen, r.nama].concat(d.mapel.map(m => r[m.mapel_id])).concat([r.rata, r.peringkat]).join('\t'))).join('\n');
      body.innerHTML = '<div class="card"><div class="card-head"><div><h3>' + d.rows.length + ' siswa · ' + d.mapel.length + ' mapel</h3><p class="card-sub" style="margin:0">Nilai di bawah 70 ditandai oranye</p></div>' +
        '<div style="display:flex;gap:8px"><div class="search">' + icon('search') + '<input class="input" id="cari" placeholder="Cari nama siswa…" aria-label="Cari nama siswa"></div><button class="btn btn-ghost" id="cp">' + icon('copy') + 'Salin ke Excel</button></div></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>No</th><th>Nama</th>' + d.mapel.map(m => '<th class="num" title="' + esc(m.nama) + '">' + esc(m.singkatan) + '</th>').join('') + '<th class="num">Rata²</th><th class="num">Rank</th></tr></thead><tbody>' +
        d.rows.map(r => '<tr data-n="' + esc(String(r.nama).toLowerCase()) + '"><td>' + r.no_absen + '</td><td><b>' + esc(r.nama) + '</b></td>' + d.mapel.map(m => { const v = r[m.mapel_id]; return '<td class="num" style="' + (v !== '' && v < 70 ? 'color:#B5560E;font-weight:700' : '') + '">' + (v === '' ? '–' : v) + '</td>'; }).join('') +
          '<td class="num"><b>' + (r.rata === '' ? '–' : r.rata) + '</b></td><td class="num">' + (r.peringkat || '–') + '</td></tr>').join('') + '</tbody></table></div></div>';
      $('#cp', body).onclick = async () => { try { await navigator.clipboard.writeText(tsv()); UI.toast('Rekap disalin. Tempel di Excel dengan Ctrl+V.'); } catch (e) { UI.toast('Browser menolak akses clipboard.', 'err'); } };
      $('#cari', body).oninput = UI.debounce(e => { const q = e.target.value.toLowerCase(); $$('tbody tr', body).forEach(tr => { tr.style.display = tr.dataset.n.indexOf(q) >= 0 ? '' : 'none'; }); }, 120);
    }
  });

  /* =========================================================
   * KOKURIKULER
   * ========================================================= */
  App.page('koku', {
    title: 'Kokurikuler', kelas: true, prefetch: pre,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Capaian 2 dimensi profil lulusan yang dipilih koordinator level',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      await App.gridPage(body, api, {
        label: 'Kokurikuler', autosave: true,
        cache: raporCache(ctx.kelasId),
        readOnly: m => roNilai(m) || !m.D1 || !m.D2, roMsg: m => (!m.D1 || !m.D2 ? 'Tema & 2 dimensi kokurikuler belum dipilih. Pilih di menu Pengaturan Level → Tema & Dimensi.' : terkunciMsg(m)),
        header: m => '<div class="grid g-3" style="margin-bottom:18px">' +
          '<div class="stat lime"><div><div class="lbl">Tema kokurikuler</div><div class="val" style="font-size:17px">' + esc(m.levelSet.tema || 'Belum diisi') + '</div></div></div>' +
          '<div class="stat mint"><div><div class="lbl">Dimensi 1</div><div class="val" style="font-size:17px">' + esc(m.D1 ? m.D1.nama : 'Belum dipilih') + '</div></div></div>' +
          '<div class="stat teal"><div><div class="lbl">Dimensi 2</div><div class="val" style="font-size:17px">' + esc(m.D2 ? m.D2.nama : 'Belum dipilih') + '</div></div></div></div>' +
          '<div class="banner info">' + icon('info') + '<div>Isi baris pertama, lalu klik <b>Terapkan baris 1 ke semua</b>. Setelah itu pilihan tiap siswa tetap bisa dibedakan. Capaian: <b>SB</b> Sangat Berkembang · <b>BSH</b> Berkembang Sesuai Harapan · <b>MB</b> Sedang Berkembang · <b>BB</b> Mulai Berkembang.</div></div>',
        frozen: 2,
        columns: m => {
          const sub = D => (D ? [1, 2, 3, 4, 5].filter(i => D['sub' + i]).map(i => ({ v: String(i), l: i + '. ' + D['sub' + i] })) : []);
          return [colNo, colNama,
            { key: 'sub1', title: 'Sub-dimensi 1', sub: m.D1 ? m.D1.nama : '', width: 260, edWidth: 560, type: 'select', options: sub(m.D1) },
            { key: 'cap1', title: 'Capaian 1', width: 86, type: 'select', options: CAP, upper: true, center: true, popWidth: 300 },
            { key: 'sub2', title: 'Sub-dimensi 2', sub: m.D2 ? m.D2.nama : '', width: 260, edWidth: 560, type: 'select', options: sub(m.D2) },
            { key: 'cap2', title: 'Capaian 2', width: 86, type: 'select', options: CAP, upper: true, center: true, popWidth: 300 },
            { key: 'koku_auto', title: 'Deskripsi otomatis', width: 480, type: 'ro', display: (v, r) => (r._ubah ? '↻ akan diperbarui setelah disimpan' : v) },
            { key: 'koku_manual', title: 'Deskripsi manual (opsional)', width: 280, edWidth: 560 }];
        },
        onRowChange: r => { r._ubah = true; },
        tools: (m, grid, ro) => ro ? [] : [{ label: 'Terapkan baris 1 ke semua', icon: 'down', onClick: () => { const n = grid.fillFromFirst(['sub1', 'cap1', 'sub2', 'cap2']); UI.toast(n ? n + ' sel diisi dari baris 1.' : 'Isi baris 1 terlebih dahulu.', n ? 'ok' : 'warn'); } }],
        save: rows => simpanRapor(ctx.kelasId, rows, ['sub1', 'cap1', 'sub2', 'cap2', 'koku_manual'], 'kokurikuler')
      });
    }
  });

  /* =========================================================
   * EKSKUL
   * ========================================================= */
  App.page('ekskul', {
    title: 'Ekstrakurikuler', kelas: true, prefetch: pre,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Pramuka (wajib) dan maksimal 2 ekskul pilihan',
    render: async (body, ctx, api) => {
      const k = kelasCtx(ctx, body); if (!k) return;
      if (App.levelSet(k.level).ekskul_aktif !== 'Y') { body.innerHTML = App.emptyCard('flag', 'Ekskul nonaktif untuk level ' + k.level, 'Bagian ekskul tidak dicetak di rapor. Untuk menyalakannya: menu <b>Pengaturan Level → Ekstrakurikuler</b> (koordinator level / admin).'); return; }
      const pilihan = S.ekskul.filter(e => e.jenis !== 'WAJIB' && e.aktif !== 'N').map(e => ({ v: e.ekskul_id, l: e.nama }));
      const wajib = S.ekskul.find(e => e.jenis === 'WAJIB');
      await App.gridPage(body, api, {
        label: 'Ekskul', autosave: true,
        cache: raporCache(ctx.kelasId),
        readOnly: roNilai, roMsg: terkunciMsg,
        frozen: 2,
        columns: () => [colNo, colNama,
          { key: 'pramuka', title: wajib ? wajib.nama : 'Pramuka', sub: 'predikat', width: 96, type: 'select', options: ABC, upper: true, center: true },
          { key: 'ek1', title: 'Ekskul pilihan 1', width: 170, type: 'select', options: pilihan },
          { key: 'ek1_pred', title: 'Predikat', width: 80, type: 'select', options: ABC, upper: true, center: true },
          { key: 'ek2', title: 'Ekskul pilihan 2', width: 170, type: 'select', options: pilihan },
          { key: 'ek2_pred', title: 'Predikat', width: 80, type: 'select', options: ABC, upper: true, center: true },
          { key: 'ekskul_ket', title: 'Keterangan (dari deskripsi ekskul)', width: 520, type: 'ro', display: (v, r) => (r._ubah ? '↻ akan diperbarui setelah disimpan' : v) }],
        onRowChange: r => { r._ubah = true; },
        tools: (m, grid, ro) => ro ? [] : [{ label: 'Pramuka A untuk semua', icon: 'down', onClick: () => grid.setCol('pramuka', r => r.pramuka || 'A') }],
        save: rows => simpanRapor(ctx.kelasId, rows, ['pramuka', 'ek1', 'ek1_pred', 'ek2', 'ek2_pred'], 'ekskul')
      });
    }
  });

  /* =========================================================
   * KESEHATAN & KEHADIRAN
   * ========================================================= */
  App.page('kesehatan', {
    title: 'Kesehatan & Kehadiran', kelas: true, prefetch: pre,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Saran kesehatan disusun otomatis dengan bahasa yang santun',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      const hadir = k => ({ key: k, title: { sakit: 'Sakit', izin: 'Izin', alpa: 'Tanpa Ket.' }[k], sub: 'hari', width: 74, type: 'num', min: 0, max: 200, allow: ['-'] });
      await App.gridPage(body, api, {
        label: 'Kesehatan', autosave: true,
        cache: raporCache(ctx.kelasId),
        readOnly: roNilai, roMsg: terkunciMsg,
        frozen: 2,
        columns: () => [colNo, colNama,
          { key: 'bb', title: 'BB', sub: 'kg', width: 70, type: 'dec' },
          { key: 'tb', title: 'TB', sub: 'cm', width: 70, type: 'dec' },
          // urutan sama dengan Excel UKS: Telinga, Gigi, Mata
          // kolom isian bebas (tanpa daftar pilihan) agar mudah ditempel dari Excel UKS
          { key: 'telinga', title: 'Pendengaran', sub: 'telinga', width: 150, upper: true, tip: 'Contoh: SEHAT, PERLU DIBERSIHKAN, RUJUK' },
          { key: 'gigi', title: 'Gigi', width: 110, upper: true, tip: 'Contoh: BAIK, CARIES, PERLU PERAWATAN' },
          { key: 'mata', title: 'Penglihatan', sub: 'mata', width: 170, upper: true, tip: 'Contoh: NORMAL, MINUS 2, -3, SILINDER 0.25, RUJUK OPTIK' },
          { key: 'kuku', title: 'Kuku', width: 110, upper: true, tip: 'Contoh: BERSIH, PERLU DIPOTONG' },
          { key: 'kes_lain', title: 'Kesehatan lainnya', width: 150 },
          hadir('sakit'), hadir('izin'), hadir('alpa'),
          { key: 'kes_auto', title: 'Saran kesehatan otomatis', width: 440, type: 'ro', display: (v, r) => (r._ubah ? '↻ akan diperbarui setelah disimpan' : v) },
          { key: 'kes_manual', title: 'Saran manual (opsional)', width: 260, edWidth: 520 }],
        onRowChange: r => { r._ubah = true; },
        tools: (m, grid, ro) => ro ? [] : [{ label: 'Isi "normal" untuk sel kosong', icon: 'sparkle', title: 'Penglihatan NORMAL, Pendengaran SEHAT, Gigi BAIK, Kuku BERSIH', onClick: () => { ['mata:NORMAL', 'telinga:SEHAT', 'gigi:BAIK', 'kuku:BERSIH'].forEach(p => { const [k, v] = p.split(':'); grid.setCol(k, r => r[k] || v); }); } }],
        save: rows => simpanRapor(ctx.kelasId, rows, ['bb', 'tb', 'mata', 'telinga', 'gigi', 'kuku', 'kes_lain', 'kes_manual', 'sakit', 'izin', 'alpa'], 'kesehatan')
      });
    }
  });

  /* =========================================================
   * PRESTASI
   * ========================================================= */
  App.page('prestasi', {
    title: 'Prestasi', kelas: true, prefetch: pre,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Maksimal 3 prestasi per siswa — kosongkan bila tidak ada',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      await App.gridPage(body, api, {
        label: 'Prestasi', autosave: true,
        cache: raporCache(ctx.kelasId),
        readOnly: roNilai, roMsg: terkunciMsg,
        frozen: 2,
        columns: () => [colNo, colNama,
          { key: 'pres1', title: 'Prestasi 1', width: 380, edWidth: 560 },
          { key: 'pres2', title: 'Prestasi 2', width: 380, edWidth: 560 },
          { key: 'pres3', title: 'Prestasi 3', width: 320, edWidth: 560 }],
        save: rows => simpanRapor(ctx.kelasId, rows, ['pres1', 'pres2', 'pres3'], 'prestasi')
      });
    }
  });

  /* =========================================================
   * CATATAN WALI KELAS
   * ========================================================= */
  App.page('catatan', {
    title: 'Catatan Wali Kelas', kelas: true, prefetch: pre,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Tersusun otomatis per anak dari nilai, sikap, kehadiran dan prestasi',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      await App.gridPage(body, api, {
        label: 'Catatan', autosave: true,
        cache: raporCache(ctx.kelasId),
        readOnly: roNilai, roMsg: terkunciMsg,
        header: () => '<div class="banner info">' + icon('sparkle') + '<div>Catatan otomatis dibuat dari <b>Bank Kalimat</b>. Untuk menyunting, salin ke kolom manual lalu ubah seperlunya. Kolom manual yang kosong berarti memakai catatan otomatis.</div></div>',
        frozen: 2,
        columns: () => [colNo, colNama,
          { key: 'panggilan', title: 'Sebutan nama', sub: 'kosong = nama lengkap', width: 140 },
          { key: 'panggilan_auto', title: 'Nama lengkap (otomatis)', width: 220, type: 'ro' },
          { key: 'catatan_auto', title: 'Catatan otomatis', width: 520, type: 'ro', display: (v, r) => (r._ubah ? '↻ akan diperbarui setelah disimpan' : v) },
          { key: 'catatan_manual', title: 'Catatan manual (opsional)', width: 420, edWidth: 640, multiline: false }],
        onRowChange: r => { r._ubah = true; },
        tools: (m, grid, ro) => ro ? [] : [
          { label: 'Salin otomatis → manual (baris dipilih)', icon: 'copy', onClick: () => { const g = grid.range(); const c = grid.cols.findIndex(x => x.key === 'catatan_manual'); const ch = []; for (let r = g.r1; r <= g.r2; r++) ch.push({ r: r, c: c, v: grid.rows[r].catatan_auto }); grid.setCells(ch); } },
          { label: 'Kosongkan manual (baris dipilih)', icon: 'refresh', onClick: () => { const g = grid.range(); const c = grid.cols.findIndex(x => x.key === 'catatan_manual'); const ch = []; for (let r = g.r1; r <= g.r2; r++) ch.push({ r: r, c: c, v: '' }); grid.setCells(ch); } }],
        save: rows => simpanRapor(ctx.kelasId, rows, ['panggilan', 'catatan_manual'], 'catatan')
      });
    }
  });

  /* =========================================================
   * CETAK & PDF
   * ========================================================= */
  App.page('cetak', {
    title: 'Cetak & PDF Rapor', kelas: true, prefetch: preSiswa,
    sub: c => (c.kelas ? c.kelas.label + ' · ' : '') + 'Kertas A4 — cetak biasa (TTD manual) atau PDF dengan TTD & stempel digital',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      const d = await API.cached('siswa:' + ctx.kelasId, 'siswa.get', { kelas_id: ctx.kelasId });
      if (!api.alive()) return;
      const bisaKunci = S.kelasId === ctx.kelasId && !App.isArsip();
      const siswa = d.rows;
      body.innerHTML =
        '<div class="grid g-main">' +
        '<div class="card"><div class="card-head"><div><h3>Pilih siswa</h3><p class="card-sub" style="margin:0"><span id="nSel">0</span> dari ' + siswa.length + ' dipilih</p></div>' +
        '<div style="display:flex;gap:8px"><button class="btn btn-ghost btn-sm" id="all">Pilih semua</button><button class="btn btn-ghost btn-sm" id="none">Kosongkan</button></div></div>' +
        '<div class="tbl-wrap" style="max-height:calc(100vh - 330px)"><table class="tbl"><thead><tr><th style="width:44px"></th><th>No</th><th>Nama</th><th>NISN</th><th>L/P</th></tr></thead><tbody>' +
        siswa.map(s => '<tr><td><input type="checkbox" class="pick" value="' + s.siswa_id + '" aria-label="Pilih ' + esc(s.nama) + '" checked style="width:18px;height:18px;accent-color:var(--primary)"></td><td>' + esc(s.no_absen) + '</td><td><b>' + esc(s.nama) + '</b></td><td>' + esc(s.nisn) + '</td><td>' + esc(s.jk) + '</td></tr>').join('') +
        '</tbody></table></div></div>' +
        '<div class="grid" style="align-content:start">' +
        '<div class="card"><h3>Status rapor</h3><p class="card-sub">PDF final hanya bisa dibuat setelah rapor dikunci.</p>' +
        '<div class="list-item"><div class="li-ic" style="background:' + (d.terkunci ? 'var(--mint-50)' : 'var(--accent-50)') + ';color:' + (d.terkunci ? '#1D7A4E' : '#A4520F') + '">' + icon(d.terkunci ? 'lock' : 'unlock') + '</div><div class="li-main"><b>' + (d.terkunci ? 'Terkunci' : 'Belum dikunci (draf)') + '</b><small>' + (d.terkunci ? 'Nilai tidak dapat diubah.' : 'Rapor tetap bisa dicetak kapan saja.') + '</small></div></div>' +
        (bisaKunci ? '<button class="btn ' + (d.terkunci ? 'btn-ghost' : 'btn-primary') + '" style="width:100%;margin-top:10px" id="kunci">' + icon(d.terkunci ? 'unlock' : 'lock') + (d.terkunci ? 'Buka kunci' : 'Kunci rapor kelas') + '</button>' : '') +
        '</div>' +
        '<div class="card"><h3>Isi cetakan</h3>' +
        [['sampul', 'Sampul rapor', false], ['identitas_sekolah', 'Identitas sekolah', false], ['identitas_siswa', 'Identitas peserta didik', false], ['rapor', 'Rapor (nilai, kokurikuler, dll.)', true]]
          .map(o => '<label class="check"><input type="checkbox" class="opsi" value="' + o[0] + '"' + (o[2] ? ' checked' : '') + '>' + o[1] + '</label>').join('') +
        (d.terkunci ? '<label class="check" title="Untuk simpan sebagai PDF lewat dialog cetak browser"><input type="checkbox" id="pakaiTtd">Pratinjau dengan TTD & stempel digital</label>' : '') +
        '<div style="display:grid;gap:10px;margin-top:14px">' +
        '<button class="btn btn-primary" id="prev">' + icon('printer') + 'Pratinjau & cetak</button>' +
        '<button class="btn btn-mint" id="pdf1"' + (d.terkunci ? '' : ' disabled title="Kunci rapor terlebih dahulu"') + '>' + icon('file') + 'Buat PDF (1 file)</button>' +
        '<button class="btn btn-ghost" id="pdfN"' + (d.terkunci ? '' : ' disabled title="Kunci rapor terlebih dahulu"') + '>' + icon('download') + 'PDF per siswa</button>' +
        '</div><p class="small muted" style="margin-bottom:0">PDF memuat TTD wali kelas, TTD kepala sekolah dan stempel yang diunggah admin, lalu disimpan juga di Google Drive sekolah.</p><div id="prog" class="small" style="margin-top:8px"></div></div>' +
        '</div></div>';
      const upd = () => { $('#nSel', body).textContent = $$('.pick:checked', body).length; };
      upd();
      $$('.pick', body).forEach(c => c.onchange = upd);
      $('#all', body).onclick = () => { $$('.pick', body).forEach(c => { c.checked = true; }); upd(); };
      $('#none', body).onclick = () => { $$('.pick', body).forEach(c => { c.checked = false; }); upd(); };
      const ids = () => $$('.pick:checked', body).map(c => c.value);
      const opsi = () => { const o = {}; $$('.opsi', body).forEach(c => { o[c.value] = c.checked; }); return o; };
      const kb = $('#kunci', body);
      if (kb) kb.onclick = async () => {
        const mau = !d.terkunci;
        if (!(await UI.confirm(mau ? 'Kunci rapor kelas? Semua isian tidak bisa diubah sampai kunci dibuka kembali.' : 'Buka kunci rapor? Data kelas bisa diubah kembali.', { ok: mau ? 'Kunci' : 'Buka kunci' }))) return;
        await UI.busy(kb, async () => {
          try {
            await API.call('kunci.set', { kelas_id: ctx.kelasId, terkunci: mau });
            const k = S.kelas.find(x => x.kelas_id === ctx.kelasId); if (k) k.terkunci = mau;
            API.invalidate(); UI.toast(mau ? 'Rapor dikunci.' : 'Kunci dibuka.'); App.reload();
          } catch (e) { UI.toast(e.message, 'err'); }
        });
      };
      // Susun pratinjau (semua siswa, isi bawaan) di latar sejak halaman dibuka → klik "Pratinjau" terasa instan
      const kunciCetak = (pilih, o, ttd) => 'cetak:' + ctx.kelasId + ':' + JSON.stringify([pilih, o, ttd]);
      const ambilCetak = (pilih, o, ttd) => API.cached(kunciCetak(pilih, o, ttd), 'cetak.html', { kelas_id: ctx.kelasId, siswa_ids: pilih, opsi: o, ttd: ttd }, null, 60000);
      if (ids().length) ambilCetak(ids(), opsi(), false).catch(() => { });
      $('#prev', body).onclick = async () => {
        const pilih = ids(); if (!pilih.length) return UI.toast('Pilih minimal satu siswa.', 'warn');
        const ttd = !!($('#pakaiTtd', body) || {}).checked;
        const namaOf = {}; siswa.forEach(x => { namaOf[x.siswa_id] = x.no_absen + '. ' + UI.namaRapi(x.nama); });
        let urut = [], pos = 0, doc = null, lembar = [], tampak = [], halDipilih = -1, labelHal = [];
        const m = UI.modal({
          title: 'Pratinjau rapor', wide: true,
          body: '<div style="display:flex;flex-direction:column;height:100%;gap:8px">' +
            '<div class="pv-nav" style="display:none;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<button class="btn btn-ghost btn-sm" data-pv="prev" aria-label="Siswa sebelumnya">' + icon('chevL') + 'Sebelumnya</button>' +
            '<select class="select" data-pv="pilih" style="width:auto;min-height:36px;max-width:340px" aria-label="Pilih siswa"></select>' +
            '<button class="btn btn-ghost btn-sm" data-pv="next" aria-label="Siswa berikutnya">Berikutnya<span style="display:inline-flex;transform:rotate(180deg)">' + icon('chevL') + '</span></button>' +
            '<span class="small muted" data-pv="info"></span><span style="flex:1"></span>' +
            '<label class="check" style="min-height:0;font-size:13px"><input type="checkbox" data-pv="semua">Tampilkan semua siswa</label></div>' +
            '<div class="pv-hal" data-pv="hal" style="display:none" role="navigation" aria-label="Halaman A4"></div>' +
            '<div class="preview-load" style="flex:1;display:grid;place-items:center;color:var(--muted)"><div style="text-align:center"><span class="spin" style="display:inline-block;width:28px;height:28px;border:3px solid var(--mint);border-right-color:transparent;border-radius:50%;animation:rot .7s linear infinite"></span><p>Menyusun rapor ' + pilih.length + ' siswa…</p></div></div>' +
            '<iframe class="preview-frame" title="Pratinjau rapor" style="display:none;flex:1;min-height:0;height:auto"></iframe></div>',
          onClose: () => document.removeEventListener('keydown', panah),
          actions: [{ label: 'Tutup' },
            { label: 'Cetak', cls: 'btn-primary', icon: 'printer', onClick: () => cetak() }]
        });
        const q = k => $('[data-pv="' + k + '"]', m.el);
        const fr = () => $('iframe', m.el);
        const modeSemua = () => !!(q('semua') && q('semua').checked);

        // ---- Pratinjau per lembar A4 (hanya tampilan layar; hasil cetak tetap memakai pengaturan cetak asli) ----
        const MARGIN = h => h.classList.contains('sampulpg') ? [18, 20, 16, 20] : h.classList.contains('idtpg') ? [22, 22, 20, 25] : /(^|\s)pg\d+/.test(h.className) ? [12, 13, 24, 13] : [12, 13, 13, 13];
        const utuh = el => el.nodeType === 1 && (el.classList.contains('blok') || /break-inside\s*:\s*avoid/i.test(el.getAttribute('style') || ''));
        const lembarkan = () => {
          const wadah = doc.createElement('div'); wadah.className = 'pvl'; doc.body.appendChild(wadah);
          const hasil = [];
          Array.from(doc.querySelectorAll('.hal[data-s]')).forEach(h => {
            const kelas = Array.from(h.classList).filter(c => ['hal', 'akhir', 'sembunyi', 'ujung'].indexOf(c) < 0);
            const mg = MARGIN(h);
            const band = h.querySelector('.band.layar');
            let isi;
            const baru = () => {
              const p = doc.createElement('div'); p.className = 'lbr'; p.dataset.s = h.dataset.s;
              p.dataset.j = h.classList.contains('sampulpg') ? 'Sampul' : h.classList.contains('idtpg') ? (h.querySelector('.idtsek') ? 'Identitas Sekolah' : 'Identitas Siswa') : '';
              isi = doc.createElement('div'); isi.className = 'isi ' + kelas.join(' ');
              isi.style.cssText = 'top:' + mg[0] + 'mm;right:' + mg[1] + 'mm;bottom:' + mg[2] + 'mm;left:' + mg[3] + 'mm';
              p.appendChild(isi);
              if (band) { const b = band.cloneNode(true); b.classList.remove('layar'); b.classList.add('kaki'); p.appendChild(b); }
              wadah.appendChild(p); hasil.push(p);
            };
            const muat = () => isi.scrollHeight <= isi.clientHeight + 1;
            const pecah = t => {
              const tb0 = t.tBodies[0]; if (!tb0) return;
              const rows = Array.from(tb0.rows); rows.forEach(r => r.remove());
              let cur = t, tb = tb0;
              rows.forEach(r => {
                tb.appendChild(r);
                if (muat() || (tb.rows.length === 1 && isi.childNodes.length === 1)) return;
                r.remove();
                let bawa = null;
                if (!tb.rows.length) {
                  const sb = cur.previousElementSibling;
                  if (sb && sb.tagName !== 'TABLE' && sb.offsetHeight < 60 && sb.previousElementSibling) bawa = sb;
                  cur.remove();
                }
                baru();
                if (bawa) isi.appendChild(bawa);
                cur = t.cloneNode(false); if (t.tHead) cur.appendChild(t.tHead.cloneNode(true));
                tb = doc.createElement('tbody'); cur.appendChild(tb); isi.appendChild(cur);
                tb.appendChild(r);
              });
            };
            baru();
            Array.from(h.childNodes).forEach(n => {
              if (n.nodeType === 3 && !n.textContent.trim()) return;
              if (n.nodeType === 1 && n.classList.contains('layar')) return;
              const c = n.cloneNode(true);
              isi.appendChild(c);
              if (muat()) return;
              if (c.tagName === 'TABLE' && !utuh(c)) return pecah(c);          // tabel biasa: lanjut ke lembar berikutnya
              if (isi.childNodes.length > 1) { c.remove(); baru(); isi.appendChild(c); if (muat()) return; }
              if (c.tagName === 'TABLE') pecah(c);                               // terlalu panjang untuk satu lembar
            });
          });
          return hasil;
        };
        const tombolHal = () => {
          const el = q('hal'); if (!el) return;
          if (!lembar.length) { el.style.display = 'none'; return; }
          el.style.display = 'flex';
          // nomor halaman dihitung mulai dari lembar nilai; sampul & identitas diberi nama sendiri
          let no = 0, sid = null;
          const lbl = tampak.map(p => { if (p.dataset.s !== sid) { sid = p.dataset.s; no = 0; } return p.dataset.j || String(++no); });
          const banyak = modeSemua() || tampak.length > 20;
          labelHal = tampak.map((p, i) => (modeSemua() ? (namaOf[p.dataset.s] || '') + ' – ' : '') + (p.dataset.j || 'halaman ' + lbl[i]));
          el.innerHTML = '<span class="pv-hal-l">Halaman A4</span>' + (banyak
            ? '<select class="select" data-pv="halsel" style="width:auto;min-height:34px;max-width:420px"><option value="-1">Semua halaman (' + tampak.length + ')</option>' + tampak.map((p, i) => '<option value="' + i + '">' + esc(labelHal[i]) + '</option>').join('') + '</select>'
            : '<button type="button" class="pv-no pv-lain" data-i="-1" title="Cetak semua halaman siswa ini">Semua</button>' +
              tampak.map((p, i) => '<button type="button" class="pv-no' + (p.dataset.j ? ' pv-lain' : '') + '" data-i="' + i + '" aria-label="' + (p.dataset.j || 'Halaman ' + lbl[i]) + '">' + esc(lbl[i]) + '</button>').join(''));
          el.onclick = e => { const b = e.target.closest('.pv-no'); if (b) keHal(+b.dataset.i); };
          const s = q('halsel'); if (s) s.onchange = e => keHal(+e.target.value);
          pilihHal(-1);
        };
        // halaman yang dipilih = yang akan dicetak (-1 = semua halaman yang tampil)
        const pilihHal = i => {
          halDipilih = i;
          $$('.pv-no', m.el).forEach(b => { const on = +b.dataset.i === i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
          const s = q('halsel'); if (s) s.value = i;
          const tb = $$('.modal-f .btn', m.el).find(x => /Cetak/.test(x.textContent));
          if (tb) { const sp = Array.from(tb.childNodes).find(n => n.nodeType === 3 && /Cetak/.test(n.textContent)); const t = i < 0 ? 'Cetak' : 'Cetak ' + labelHal[i]; if (sp) sp.textContent = t; else tb.lastChild.textContent = t; }
        };
        const lihatHal = i => { $$('.pv-no', m.el).forEach(b => b.classList.toggle('lihat', +b.dataset.i === i)); };
        const keHal = i => {
          const w = fr() && fr().contentWindow; if (!w) return;
          pilihHal(i);
          const p = tampak[i < 0 ? Math.max(0, tampak.findIndex(x => !x.dataset.j)) : i];
          if (p) w.scrollTo({ top: p.offsetTop - 16, behavior: 'smooth' });
        };
        const tampil = semua => {
          if (!doc) return;
          const sekarang = urut[pos];
          const hs = Array.from(doc.querySelectorAll('.hal[data-s]'));
          hs.forEach(h => { h.classList.toggle('sembunyi', !semua && h.dataset.s !== sekarang); h.classList.remove('ujung'); });
          // halaman terakhir yang tampil tidak boleh memaksa pindah halaman (agar tidak ada lembar kosong)
          const vis = hs.filter(h => !h.classList.contains('sembunyi'));
          if (vis.length) vis[vis.length - 1].classList.add('ujung');
          lembar.forEach(p => p.classList.toggle('sembunyi', !semua && p.dataset.s !== sekarang));
          tampak = lembar.filter(p => !p.classList.contains('sembunyi'));
          tombolHal();
        };
        const ke = i => {
          if (!urut.length) return;
          pos = Math.max(0, Math.min(urut.length - 1, i));
          q('semua').checked = false;
          tampil(false);
          q('pilih').value = urut[pos];
          q('info').textContent = 'Siswa ' + (pos + 1) + ' dari ' + urut.length;
          q('prev').disabled = pos === 0; q('next').disabled = pos === urut.length - 1;
          // mulai dari lembar nilai (lewati sampul & identitas)
          const f = fr(), awal = tampak.findIndex(p => !p.dataset.j);
          if (f && f.contentWindow) f.contentWindow.scrollTo(0, awal > 0 ? tampak[awal].offsetTop - 16 : 0);
          lihatHal(Math.max(0, awal));
        };
        // Cetak = yang sedang tampil: siswa ini, atau semua siswa bila "Tampilkan semua siswa" dicentang
        const cetak = () => {
          const f = fr();
          if (!doc) return UI.toast('Rapor masih disusun…', 'warn');
          const sel = halDipilih;
          tampil(modeSemua()); pilihHal(sel);
          const satu = sel >= 0 ? tampak[sel] : null;
          if (satu) tampak.forEach(p => p.classList.toggle('tdkcetak', p !== satu));
          const terakhir = (satu ? [satu] : tampak).slice(-1)[0];
          lembar.forEach(p => p.classList.toggle('akhirp', p === terakhir));
          f.contentWindow.focus(); f.contentWindow.print();
          lembar.forEach(p => p.classList.remove('tdkcetak'));
        };
        const panah = e => {
          if (!doc || e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;
          if (e.key === 'ArrowRight') { e.preventDefault(); ke(pos + 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); ke(pos - 1); }
        };
        document.addEventListener('keydown', panah);
        try {
          const r = await ambilCetak(pilih, opsi(), ttd);
          const f = fr(); if (!f) return;
          f.onload = async () => {
            doc = f.contentDocument;
            doc.addEventListener('keydown', panah);
            urut = [];
            Array.from(doc.querySelectorAll('.hal[data-s]')).forEach(h => { if (urut.indexOf(h.dataset.s) < 0) urut.push(h.dataset.s); });
            q('pilih').innerHTML = urut.map(id => '<option value="' + esc(id) + '">' + esc(namaOf[id] || id) + '</option>').join('');
            q('pilih').onchange = e => ke(urut.indexOf(e.target.value));
            q('prev').onclick = () => ke(pos - 1);
            q('next').onclick = () => ke(pos + 1);
            q('semua').onchange = e => { tampil(e.target.checked); q('info').textContent = e.target.checked ? 'Semua ' + urut.length + ' siswa' : 'Siswa ' + (pos + 1) + ' dari ' + urut.length; f.contentWindow.scrollTo(0, 0); };
            $('.pv-nav', m.el).style.display = urut.length > 1 ? 'flex' : 'none';
            // susun lembar A4 setelah font & gambar siap; bila gagal, tetap tampil model gulir biasa
            try {
              if (doc.fonts && doc.fonts.ready) await Promise.race([doc.fonts.ready, new Promise(ok => setTimeout(ok, 3000))]);
              await Promise.all(Array.from(doc.images).map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; setTimeout(ok, 3000); })));
              lembar = lembarkan();
              doc.documentElement.classList.add('pvok');
              // @page tanpa margin hanya dipakai bila lembar berhasil disusun
              doc.getElementById('pvpage').textContent = '@page{size:A4;margin:0}';
            } catch (ex) {
              const w = doc.querySelector('.pvl'); if (w) w.remove();
              lembar = []; console.warn('Pratinjau per lembar gagal:', ex);
            }
            let tunda = 0;
            f.contentWindow.addEventListener('scroll', () => {
              clearTimeout(tunda);
              tunda = setTimeout(() => {
                const y = f.contentWindow.scrollY + 80; let a = 0;
                tampak.forEach((p, i) => { if (p.offsetTop <= y) a = i; });
                lihatHal(a);
              }, 80);
            });
            ke(0);
          };
          // Tampilan layar: lembar A4 putih di atas latar abu (tidak memengaruhi hasil cetak)
          f.srcdoc = r.html.replace('</head>', '<style>.hal.sembunyi{display:none!important}.hal.ujung{page-break-after:auto!important;break-after:auto!important}' +
            'html.pvok .hal{display:none!important}' +
            '.lbr{position:relative;background:#fff;width:210mm;height:297mm;overflow:hidden}' +
            '.lbr,.lbr *{page:auto!important}' +
            '.lbr.sembunyi{display:none!important}.lbr>.isi{position:absolute;overflow:hidden}.lbr>.isi>:first-child{margin-top:0!important}' +
            '.lbr>.kaki{position:absolute;left:13mm;right:13mm;bottom:6mm;margin:0}' +
            '@media screen{html{background:#8A9C96}body{padding:16px 0;margin:0}' +
            'html:not(.pvok) .hal{background:#fff;width:210mm;min-height:297mm;margin:0 auto 16px;padding:12mm 13mm;box-shadow:0 6px 24px rgba(0,0,0,.25)}' +
            '.lbr{margin:0 auto 16px;box-shadow:0 6px 24px rgba(0,0,0,.25)}}' +
            // cetak = lembar pratinjau apa adanya; margin kertas 0 sehingga header/footer bawaan browser tidak ikut tercetak
            '@media print{html:not(.pvok) .pvl{display:none!important}' +
            'html.pvok,html.pvok body{margin:0!important;padding:0!important;background:#fff}' +
            'html.pvok .lbr{height:296.5mm;margin:0;box-shadow:none;break-after:page;page-break-after:always}' +
            'html.pvok .lbr.akhirp{break-after:auto;page-break-after:auto}html.pvok .lbr.tdkcetak{display:none!important}}' +
            '</style><style media="print" id="pvpage"></style></head>');
          f.style.display = 'block'; const ld = $('.preview-load', m.el); if (ld) ld.remove();
        } catch (ex) { m.close(); UI.toast(ex.message, 'err'); }
      };
      $('#pdf1', body).onclick = async e => {
        const pilih = ids(); if (!pilih.length) return UI.toast('Pilih minimal satu siswa.', 'warn');
        await UI.busy(e.currentTarget, async () => {
          try { const r = await API.call('pdf.buat', { kelas_id: ctx.kelasId, siswa_ids: pilih, opsi: opsi() }); UI.download(r.base64, r.nama); UI.toast('PDF siap: ' + r.nama); }
          catch (ex) { UI.toast(ex.message, 'err'); }
        }, 'Membuat PDF (±' + Math.max(10, pilih.length * 2) + ' dtk)…');
      };
      $('#pdfN', body).onclick = async e => {
        const pilih = ids(); if (!pilih.length) return UI.toast('Pilih minimal satu siswa.', 'warn');
        const prog = $('#prog', body);
        await UI.busy(e.currentTarget, async () => {
          let ok = 0;
          for (let i = 0; i < pilih.length; i++) {
            if (!api.alive()) return;
            prog.textContent = 'Membuat PDF ' + (i + 1) + ' dari ' + pilih.length + '…';
            try { const r = await API.call('pdf.buat', { kelas_id: ctx.kelasId, siswa_ids: [pilih[i]], opsi: opsi() }); UI.download(r.base64, r.nama); ok++; }
            catch (ex) { UI.toast(ex.message, 'err'); if (/Kunci/.test(ex.message)) break; }
          }
          prog.textContent = ok + ' PDF selesai dibuat & tersimpan di Drive.';
        }, 'Memproses…');
      };
    }
  });

  /* =========================================================
   * MUTASI
   * ========================================================= */
  App.page('mutasi', {
    title: 'Mutasi Siswa', kelas: true,
    sub: c => 'Catat siswa pindah masuk / keluar' + (c.kelas ? ' · ' + c.kelas.label : ''),
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      const list = await API.call('mutasi.list', {});
      if (!api.alive()) return;
      const bisa = !App.isArsip();
      body.innerHTML = '<div class="card"><div class="card-head"><div><h3>Riwayat mutasi</h3><p class="card-sub" style="margin:0">' + list.length + ' catatan</p></div>' +
        (bisa ? '<div style="display:flex;gap:8px"><button class="btn btn-ghost" id="mKeluar">' + icon('logout') + 'Siswa keluar</button><button class="btn btn-primary" id="mMasuk">' + icon('plus') + 'Siswa masuk</button></div>' : '') + '</div>' +
        (list.length ? '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Nama</th><th>Kelas</th><th>Sekolah asal/tujuan</th><th>Alasan</th><th>No. Surat</th></tr></thead><tbody>' +
          list.map(m => '<tr><td>' + esc(UI.tglIndo(m.tanggal)) + '</td><td><span class="badge ' + (m.jenis === 'MASUK' ? 'ok' : 'warn') + '">' + m.jenis + '</span></td><td><b>' + esc(m.nama) + '</b></td><td>' + esc(m.kelas) + '</td><td>' + esc(m.sekolah) + '</td><td>' + esc(m.alasan) + '</td><td>' + esc(m.no_surat) + '</td></tr>').join('') + '</tbody></table></div>'
          : '<div class="empty"><b>Belum ada mutasi</b>Catatan siswa pindah masuk/keluar akan tampil di sini.</div>') + '</div>';
      const form = async (jenis) => {
        let opsiSiswa = '';
        if (jenis === 'KELUAR') {
          const s = await API.call('siswa.get', { kelas_id: ctx.kelasId });
          opsiSiswa = '<div class="field"><label for="mS">Siswa</label><select class="select" id="mS">' + s.rows.map(r => '<option value="' + r.siswa_id + '">' + esc(r.no_absen + '. ' + r.nama) + '</option>').join('') + '</select></div>';
        }
        const today = new Date().toISOString().slice(0, 10);
        UI.modal({
          title: jenis === 'KELUAR' ? 'Catat siswa keluar' : 'Catat siswa masuk — ' + (ctx.kelas ? ctx.kelas.label : ''),
          body: opsiSiswa + (jenis === 'MASUK' ? '<div class="form-grid"><div class="field" style="grid-column:1/-1"><label for="mN">Nama lengkap</label><input class="input" id="mN"></div><div class="field"><label for="mNis">NIS</label><input class="input" id="mNis"></div><div class="field"><label for="mNisn">NISN</label><input class="input" id="mNisn" inputmode="numeric"></div><div class="field"><label for="mJk">Jenis kelamin</label><select class="select" id="mJk"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></div></div>' : '') +
            '<div class="form-grid"><div class="field"><label for="mT">Tanggal</label><input class="input" type="date" id="mT" value="' + today + '"></div><div class="field"><label for="mNo">No. surat</label><input class="input" id="mNo"></div></div>' +
            '<div class="field"><label for="mSk">' + (jenis === 'KELUAR' ? 'Sekolah tujuan' : 'Sekolah asal') + '</label><input class="input" id="mSk"></div>' +
            '<div class="field"><label for="mA">Alasan</label><input class="input" id="mA"></div>',
          actions: [{ label: 'Batal' }, {
            label: 'Simpan', cls: 'btn-primary', onClick: async (close, b) => {
              const g = id => { const el = $('#' + id); return el ? el.value : ''; };
              await UI.busy(b, async () => {
                try {
                  await API.call('mutasi.simpan', { jenis: jenis, kelas_id: ctx.kelasId, siswa_id: g('mS'), nama: g('mN'), nis: g('mNis'), nisn: g('mNisn'), jk: g('mJk'), tanggal: g('mT'), no_surat: g('mNo'), sekolah: g('mSk'), alasan: g('mA') });
                  API.invalidate(); UI.toast('Mutasi dicatat.'); close(); App.reload();
                } catch (e) { UI.toast(e.message, 'err'); }
              });
            }
          }]
        });
      };
      if (bisa) { $('#mKeluar', body).onclick = () => form('KELUAR'); $('#mMasuk', body).onclick = () => form('MASUK'); }
    }
  });

  /* =========================================================
   * BUKU INDUK
   * ========================================================= */
  App.page('induk', {
    title: 'Buku Induk', kelas: true,
    sub: () => 'Identitas lengkap dan riwayat nilai akhir seluruh semester',
    render: async (body, ctx, api) => {
      if (!kelasCtx(ctx, body)) return;
      const s = await API.call('siswa.get', { kelas_id: ctx.kelasId });
      if (!api.alive()) return;
      if (!s.rows.length) { body.innerHTML = App.emptyCard('users', 'Belum ada siswa', 'Isi Data Siswa terlebih dahulu.'); return; }
      const sid = s.rows.some(r => r.siswa_id === ctx.params.siswa) ? ctx.params.siswa : s.rows[0].siswa_id;
      body.innerHTML = '<div class="toolbar"><div class="pill-select" style="padding-left:14px"><label for="pilS">Siswa</label><select id="pilS">' + s.rows.map(r => '<option value="' + r.siswa_id + '"' + (r.siswa_id === sid ? ' selected' : '') + '>' + esc(r.no_absen + '. ' + r.nama) + '</option>').join('') + '</select></div><div class="grow"></div><button class="btn btn-ghost" id="cetakInduk">' + icon('printer') + 'Cetak buku induk</button></div><div id="isi"><div class="sk" style="height:420px"></div></div>';
      $('#pilS', body).onchange = e => App.go('#/induk?siswa=' + e.target.value);
      const d = await API.call('induk.get', { siswa_id: sid });
      if (!api.alive()) return;
      const a = d.siswa;
      const mapel = [];
      d.riwayat.forEach(r => Object.keys(r.nilai).forEach(m => { if (mapel.indexOf(m) < 0) mapel.push(m); }));
      const ident = [['NIS / NISN', (a.nis || '-') + ' / ' + (a.nisn || '-')], ['Jenis kelamin', a.jk === 'L' ? 'Laki-laki' : 'Perempuan'], ['Tempat, tgl lahir', [a.tempat_lahir, UI.tglIndo(a.tgl_lahir)].filter(Boolean).join(', ')], ['Agama', a.agama], ['Pendidikan sebelumnya', a.pend_sebelumnya], ['Alamat', a.alamat], ['Ayah / Ibu', (a.nama_ayah || '-') + ' / ' + (a.nama_ibu || '-')], ['Pekerjaan ayah / ibu', (a.kerja_ayah || '-') + ' / ' + (a.kerja_ibu || '-')], ['Wali', a.nama_wali || '-'], ['Telepon', a.telp || '-'], ['Status', a.status]];
      const tabel = '<table class="tbl"><thead><tr><th>Mata pelajaran</th>' + d.riwayat.map(r => '<th class="num">' + esc(r.tahun) + '<br>Smt ' + esc(r.semester) + '<br><small>' + esc(r.kelas) + '</small></th>').join('') + '</tr></thead><tbody>' +
        mapel.map(m => '<tr><td>' + esc(m) + '</td>' + d.riwayat.map(r => '<td class="num">' + (r.nilai[m] === undefined || r.nilai[m] === '' ? '–' : r.nilai[m]) + '</td>').join('') + '</tr>').join('') +
        '<tr><td><b>Rata-rata</b></td>' + d.riwayat.map(r => '<td class="num"><b>' + (r.rata === '' ? '–' : r.rata) + '</b></td>').join('') + '</tr>' +
        '<tr><td>Sakit / Izin / Alpa</td>' + d.riwayat.map(r => '<td class="num">' + [r.sakit, r.izin, r.alpa].map(x => x || 0).join(' / ') + '</td>').join('') + '</tr></tbody></table>';
      $('#isi', body).innerHTML = '<div class="grid g-main" style="grid-template-columns:340px minmax(0,1fr)"><div class="card"><div class="avatar" style="width:64px;height:64px;font-size:22px;margin-bottom:10px">' + esc(UI.inisial(a.nama)) + '</div><h3>' + esc(a.nama) + '</h3><p class="card-sub">' + esc(ctx.kelas ? ctx.kelas.label : '') + '</p>' +
        ident.map(i => '<div class="list-item" style="padding:7px 0"><div class="li-main"><small>' + esc(i[0]) + '</small><b style="white-space:normal">' + esc(i[1] || '-') + '</b></div></div>').join('') + '</div>' +
        '<div class="card"><h3>Riwayat nilai akhir</h3><p class="card-sub">' + d.riwayat.length + ' semester tercatat</p><div class="tbl-wrap">' + tabel + '</div>' +
        (d.mutasi.length ? '<h3 style="margin-top:18px">Mutasi</h3>' + d.mutasi.map(m => '<p class="small">' + esc(m.jenis + ' · ' + UI.tglIndo(m.tanggal) + ' · ' + (m.sekolah || '') + ' · ' + (m.alasan || '')) + '</p>').join('') : '') + '</div></div>';
      $('#cetakInduk', body).onclick = () => {
        const html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Buku Induk ' + esc(a.nama) + '</title><style>@page{size:A4;margin:14mm}body{font-family:Arial,sans-serif;font-size:10pt}h2{text-align:center;margin:0 0 12px}table{border-collapse:collapse;width:100%;margin-bottom:14px}td,th{border:1px solid #333;padding:4px 6px}th{background:#e6f1ea}.id td{border:0;padding:2px 4px}</style></head><body>' +
          '<h2>BUKU INDUK PESERTA DIDIK<br><small>' + esc(S.sekolah.nama_sekolah || '') + '</small></h2><table class="id"><tr><td style="width:32%">Nama</td><td>: <b>' + esc(a.nama) + '</b></td></tr>' + ident.map(i => '<tr><td>' + esc(i[0]) + '</td><td>: ' + esc(i[1] || '-') + '</td></tr>').join('') + '</table>' +
          tabel.replace('class="tbl"', '') + '</body></html>';
        const m = UI.modal({ title: 'Cetak buku induk', wide: true, body: '<iframe class="preview-frame" title="Buku induk"></iframe>', actions: [{ label: 'Tutup' }, { label: 'Cetak', cls: 'btn-primary', icon: 'printer', onClick: () => { const f = $('iframe', m.el); f.contentWindow.print(); } }] });
        $('iframe', m.el).srcdoc = html;
      };
    }
  });

  App.hitungNA = hitungNA;
})();
