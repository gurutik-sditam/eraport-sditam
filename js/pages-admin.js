/* =========================================================
 * Halaman admin: dashboard sekolah, profil, tahun ajaran, kelas,
 * akun, aset, master mapel/range/dimensi/ekskul, bank kalimat, log
 * ========================================================= */
(function () {
  const { icon, esc, $, $$ } = UI;
  const S = App.state;
  const admin = () => App.isAdmin();
  const roArsip = () => App.isArsip();

  /* =========================================================
   * DASHBOARD SEKOLAH (admin) / LEVEL (koorlev)
   * ========================================================= */
  let dashLevel = 0;
  App.dashSekolah = async function (body, ctx, api, fixedLevel) {
    const level = fixedLevel || dashLevel;
    const load = segar => API.call('dash.sekolah', { level: level, segarkan: !!segar });
    const draw = d => render(body, api, d, fixedLevel, load);
    const d = await API.cached('dash:' + level, 'dash.sekolah', { level: level }, fresh => { if (api.alive()) draw(fresh); }, 30000);
    if (api.alive()) draw(d);
  };

  async function render(body, api, d, fixedLevel, load) {
    const r = d.ringkas;
    const pct = v => (v.total ? Math.round(v.terisi / v.total * 100) : 0);
    const modulPct = (k, id) => { const m = k.modul.find(x => x.id === id); return m ? pct(m) : null; };
    const cell = v => (v === null ? '<span class="muted small">–</span>' : '<span class="badge ' + (v === 100 ? 'ok' : v > 0 ? 'lime' : 'warn') + '">' + v + '%</span>');
    body.innerHTML =
      (fixedLevel ? '' : '<div class="chips" id="lvChips">' + [0, 1, 2, 3, 4, 5, 6].map(l => '<button class="chip' + (l === (d.level || 0) ? ' on' : '') + '" data-l="' + l + '">' + (l ? 'Kelas ' + l : 'Semua level') + '</button>').join('') + '</div>') +
      '<div class="grid g-4" style="margin-bottom:18px">' +
      '<div class="stat lime"><div class="chip-date"><small>Rata²</small><b>' + r.progres + '</b></div><div><div class="lbl">Progres pengisian</div><div class="val">' + r.progres + '%</div></div>' + UI.wave() + '</div>' +
      '<div class="stat mint"><div class="chip-date"><small>Siswa</small><b>' + r.siswa + '</b></div><div><div class="lbl">Total peserta didik</div><div class="val">' + r.kelas + ' kelas</div></div>' + UI.wave() + '</div>' +
      '<div class="stat teal"><div class="chip-date"><small>Kunci</small><b>' + r.terkunci + '</b></div><div><div class="lbl">Rapor terkunci</div><div class="val">' + r.terkunci + ' / ' + r.kelas + '</div></div>' + UI.wave() + '</div>' +
      '<div class="stat white"><div class="li-ic">' + icon('refresh') + '</div><div><div class="lbl muted">Data per</div><div style="font-weight:700">' + esc(d.dibuat.slice(11, 16)) + ' WIB</div><button class="btn btn-ghost btn-sm" id="segar" style="margin-top:6px">Segarkan</button></div></div>' +
      '</div>' +
      '<div class="card" style="margin-bottom:18px"><div class="card-head"><div><h3>Progres per kelas</h3><p class="card-sub" style="margin:0">Klik baris untuk membuka kelas</p></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><div class="search">' + icon('search') + '<input class="input" id="cari" placeholder="Cari kelas / wali kelas…" aria-label="Cari kelas"></div>' +
      '<select class="select" id="fStat" style="width:auto;border-radius:999px" aria-label="Filter status"><option value="">Semua status</option><option value="belum">Belum lengkap</option><option value="lengkap">Lengkap</option><option value="kunci">Terkunci</option><option value="draf">Belum dikunci</option></select></div></div>' +
      '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Kelas</th><th>Wali kelas</th><th class="num">Siswa</th><th style="min-width:160px">Progres</th><th>Nilai</th><th>Kokurikuler</th><th>Ekskul</th><th>Kesehatan</th><th>TP kosong</th><th>Status</th></tr></thead><tbody>' +
      d.kelas.map(k => {
        const noTp = k.mapel.filter(m => !m.ada_tp).map(m => m.singkatan);
        return '<tr style="cursor:pointer" data-k="' + k.kelas_id + '" data-q="' + esc((k.label + ' ' + k.walas).toLowerCase()) + '" data-p="' + k.progres + '" data-l="' + (k.terkunci ? 1 : 0) + '">' +
          '<td><b>' + esc(k.label) + '</b></td><td>' + esc(k.walas || '—') + '</td><td class="num">' + k.siswa + ' <small class="muted">(' + k.L + '/' + k.P + ')</small></td>' +
          '<td><div class="progress ' + (k.progres === 100 ? '' : k.progres > 0 ? 'lime' : 'warn') + '"><i style="width:' + k.progres + '%"></i></div><small class="muted">' + k.progres + '%</small></td>' +
          '<td>' + cell(modulPct(k, 'nilai')) + '</td><td>' + cell(modulPct(k, 'koku')) + '</td><td>' + cell(modulPct(k, 'ekskul')) + '</td><td>' + cell(modulPct(k, 'kesehatan')) + '</td>' +
          '<td>' + (noTp.length ? '<span class="badge warn" title="' + esc(noTp.join(', ')) + '">' + noTp.length + ' mapel</span>' : '<span class="badge ok">Lengkap</span>') + '</td>' +
          '<td>' + (k.terkunci ? '<span class="badge ok">' + icon('lock') + ' Terkunci</span>' : '<span class="badge">Draf</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="grid g-2" style="margin-bottom:18px">' +
      '<div class="card"><h3>Rata-rata nilai per mapel</h3><p class="card-sub">Gabungan kelas yang ditampilkan</p><div class="chart-box"><canvas id="c1"></canvas></div></div>' +
      '<div class="card"><h3>Sebaran predikat</h3><p class="card-sub">Seluruh nilai akhir mapel</p><div class="chart-box"><canvas id="c2"></canvas></div></div>' +
      '</div><div class="grid g-2">' +
      '<div class="card"><h3>Sebaran capaian kokurikuler</h3><p class="card-sub">Per dimensi yang dipilih koorlev</p><div class="chart-box"><canvas id="c3"></canvas></div></div>' +
      '<div class="card"><h3>Jumlah siswa per kelas</h3><p class="card-sub">Laki-laki dan perempuan</p><div class="chart-box"><canvas id="c4"></canvas></div></div>' +
      '</div>';
    $$('#lvChips .chip', body).forEach(b => b.onclick = () => { dashLevel = Number(b.dataset.l); App.reload(); });
    $('#segar', body).onclick = async e => {
      await UI.busy(e.currentTarget, async () => { try { const nd = await load(true); API.prime('dash:' + (fixedLevel || dashLevel), nd); render(body, api, nd, fixedLevel, load); } catch (ex) { UI.toast(ex.message, 'err'); } }, '…');
    };
    const filt = () => {
      const q = $('#cari', body).value.toLowerCase(), f = $('#fStat', body).value;
      $$('tbody tr[data-k]', body).forEach(tr => {
        const p = Number(tr.dataset.p), l = tr.dataset.l === '1';
        const ok = tr.dataset.q.indexOf(q) >= 0 && (!f || (f === 'belum' && p < 100) || (f === 'lengkap' && p === 100) || (f === 'kunci' && l) || (f === 'draf' && !l));
        tr.style.display = ok ? '' : 'none';
      });
    };
    $('#cari', body).oninput = UI.debounce(filt, 120);
    $('#fStat', body).onchange = filt;
    $$('tbody tr[data-k]', body).forEach(tr => tr.onclick = () => {
      if (admin()) { S.kelasSel = tr.dataset.k; try { localStorage.setItem('eraport_pref', JSON.stringify({ kelas: S.kelasSel, level: S.levelSel })); } catch (e) { /* abaikan */ } App.renderNav(); App.go('#/rekap'); }
      else UI.toast('Detail kelas lain hanya dapat dibuka oleh admin.', 'warn');
    });
    try {
      const Chart = await UI.loadChart();
      if (!api.alive()) return;
      const opt = { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, grid: { color: '#EEF3F0' } }, x: { grid: { display: false } } } };
      const charts = [];
      charts.push(new Chart($('#c1', body), { type: 'bar', data: { labels: d.rataMapel.map(m => m.singkatan), datasets: [{ data: d.rataMapel.map(m => m.rata), backgroundColor: d.rataMapel.map((m, i) => (i % 2 ? '#5CB98A' : '#0F5B4F')), borderRadius: 8, maxBarThickness: 28 }] }, options: Object.assign({}, opt, { scales: { y: { min: 0, max: 100, grid: { color: '#EEF3F0' } }, x: { grid: { display: false } } } }) }));
      const pk = Object.keys(d.predikat);
      charts.push(new Chart($('#c2', body), { type: 'doughnut', data: { labels: pk, datasets: [{ data: pk.map(k => d.predikat[k]), backgroundColor: UI.COLORS, borderWidth: 0 }] }, options: { maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'right' } } } }));
      const dims = Object.keys(d.kokurikuler);
      const capC = { SB: '#0F5B4F', BSH: '#5CB98A', MB: '#C9DF6A', BB: '#F07A1A' };
      charts.push(new Chart($('#c3', body), { type: 'bar', data: { labels: dims, datasets: ['SB', 'BSH', 'MB', 'BB'].map(c => ({ label: c, data: dims.map(x => d.kokurikuler[x][c]), backgroundColor: capC[c], borderRadius: 4 })) }, options: { maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { color: '#EEF3F0' } }, y: { stacked: true, grid: { display: false } } } } }));
      charts.push(new Chart($('#c4', body), { type: 'bar', data: { labels: d.kelas.map(k => k.label.split(' ').slice(0, 3).join(' ')), datasets: [{ label: 'L', data: d.kelas.map(k => k.L), backgroundColor: '#0F5B4F', borderRadius: 4 }, { label: 'P', data: d.kelas.map(k => k.P), backgroundColor: '#C9DF6A', borderRadius: 4 }] }, options: { maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true, grid: { display: false }, ticks: { autoSkip: false, maxRotation: 60, font: { size: 10 } } }, y: { stacked: true, grid: { color: '#EEF3F0' } } } } }));
      api.onLeave(() => charts.forEach(c => c.destroy()));
    } catch (e) { /* grafik opsional */ }
  }

  /* =========================================================
   * PROFIL SEKOLAH
   * ========================================================= */
  const PROFIL = [['nama_sekolah', 'Nama sekolah'], ['npsn', 'NPSN'], ['nss', 'NSS'], ['alamat', 'Alamat sekolah'], ['kode_pos', 'Kode pos'], ['desa', 'Desa / Kelurahan'], ['kecamatan', 'Kecamatan'], ['kabupaten', 'Kabupaten / Kota'], ['provinsi', 'Provinsi'], ['website', 'Website'], ['email', 'E-mail'], ['kepsek_nama', 'Nama kepala sekolah'], ['kepsek_nip', 'NIP kepala sekolah'], ['kota_ttd', 'Kota tanda tangan rapor'], ['nama_kementerian', 'Nama kementerian (sampul)']];
  App.page('profil', {
    title: 'Profil Sekolah', allow: admin, sub: 'Identitas sekolah untuk sampul, identitas dan tanda tangan rapor',
    render: async (body, ctx, api) => {
      const s = S.sekolah;
      body.innerHTML = '<div class="grid g-main"><div class="card"><h3>Identitas sekolah</h3><p class="card-sub">Tampil di sampul dan halaman identitas sekolah.</p><div class="form-grid">' +
        PROFIL.map(f => '<div class="field"><label for="p_' + f[0] + '">' + f[1] + '</label><input class="input" id="p_' + f[0] + '" value="' + esc(s[f[0]] || '') + '"></div>').join('') + '</div></div>' +
        '<div class="grid" style="align-content:start"><div class="card"><h3>Rumus nilai akhir</h3><p class="card-sub">Berlaku untuk semua mapel.</p>' +
        '<label class="check"><input type="radio" name="na" value="rata"' + (s.na_mode !== 'bobot' ? ' checked' : '') + '>Rata-rata semua isian (TP, STS, SAS)</label>' +
        '<label class="check"><input type="radio" name="na" value="bobot"' + (s.na_mode === 'bobot' ? ' checked' : '') + '>Pembobotan</label>' +
        '<div class="form-grid" style="grid-template-columns:repeat(3,1fr);gap:0 10px;margin-top:6px"><div class="field"><label for="p_bobot_tp">Rata² TP %</label><input class="input" id="p_bobot_tp" inputmode="numeric" value="' + esc(s.bobot_tp || 50) + '"></div><div class="field"><label for="p_bobot_sts">STS %</label><input class="input" id="p_bobot_sts" inputmode="numeric" value="' + esc(s.bobot_sts || 25) + '"></div><div class="field"><label for="p_bobot_sas">SAS %</label><input class="input" id="p_bobot_sas" inputmode="numeric" value="' + esc(s.bobot_sas || 25) + '"></div></div></div>' +
        '<div class="card"><h3>Tanggal rapor</h3><p class="card-sub">Diatur per semester di menu <a href="#/ta">Tahun Ajaran</a>.</p></div>' +
        '<button class="btn btn-primary" id="sv">' + icon('save') + 'Simpan profil</button></div></div>';
      let dirty = false;
      $$('input', body).forEach(i => i.addEventListener('input', () => { dirty = true; }));
      api.setGuard(() => dirty);
      $('#sv', body).onclick = async e => {
        const o = {};
        PROFIL.forEach(f => { o[f[0]] = $('#p_' + f[0], body).value; });
        o.na_mode = $('input[name=na]:checked', body).value;
        ['bobot_tp', 'bobot_sts', 'bobot_sas'].forEach(k => { o[k] = $('#p_' + k, body).value; });
        await UI.busy(e.currentTarget, async () => {
          try { S.sekolah = Object.assign(S.sekolah, await API.call('profil.simpan', o)); dirty = false; API.invalidate(); UI.toast('Profil sekolah tersimpan.'); }
          catch (ex) { UI.toast(ex.message, 'err'); }
        }, 'Menyimpan…');
      };
    }
  });

  /* =========================================================
   * TAHUN AJARAN & KENAIKAN KELAS
   * ========================================================= */
  App.page('ta', {
    title: 'Tahun Ajaran & Semester', allow: admin, sub: 'Data tiap semester tersimpan terpisah sehingga riwayat tahunan tetap tercatat',
    render: async (body, ctx, api) => {
      const list = await API.call('ta.list', {});
      if (!api.alive()) return;
      body.innerHTML = '<div class="card"><div class="card-head"><div><h3>' + list.length + ' semester tercatat</h3><p class="card-sub" style="margin:0">Hanya satu semester yang aktif untuk pengisian. Semester lain menjadi arsip (lihat & cetak ulang).</p></div><button class="btn btn-primary" id="baru">' + icon('plus') + 'Semester / tahun baru</button></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tahun ajaran</th><th>Semester</th><th>Tanggal rapor</th><th>Tanggal identitas siswa</th><th>Status</th><th></th></tr></thead><tbody>' +
        list.slice().reverse().map(t => '<tr data-id="' + t.ta_id + '"><td><b>' + esc(t.tahun) + '</b></td><td>' + esc(t.label) + '</td>' +
          '<td><input class="input" type="date" data-f="tgl_rapor" value="' + esc(t.tgl_rapor) + '" style="min-height:38px;max-width:180px" aria-label="Tanggal rapor"></td>' +
          '<td><input class="input" type="date" data-f="tgl_identitas" value="' + esc(t.tgl_identitas) + '" style="min-height:38px;max-width:180px" aria-label="Tanggal identitas"></td>' +
          '<td>' + (t.status === 'aktif' ? '<span class="badge ok">Aktif</span>' : '<span class="badge">Arsip</span>') + '</td>' +
          '<td style="text-align:right">' + (t.status === 'aktif' ? '' : '<button class="btn btn-ghost btn-sm" data-akt>Aktifkan</button>') + '</td></tr>').join('') +
        '</tbody></table></div><div style="margin-top:14px;text-align:right"><button class="btn btn-primary" id="svTgl">' + icon('save') + 'Simpan tanggal</button></div></div>';
      $('#svTgl', body).onclick = async e => {
        const rows = $$('tbody tr', body).map(tr => ({ ta_id: tr.dataset.id, tgl_rapor: $('[data-f=tgl_rapor]', tr).value, tgl_identitas: $('[data-f=tgl_identitas]', tr).value }));
        await UI.busy(e.currentTarget, async () => { try { S.ta_list = await API.call('ta.simpan', { rows: rows }); UI.toast('Tanggal tersimpan.'); } catch (ex) { UI.toast(ex.message, 'err'); } });
      };
      $$('[data-akt]', body).forEach(b => b.onclick = async () => {
        const id = b.closest('tr').dataset.id;
        if (!(await UI.confirm('Jadikan <b>' + esc(App.taLabel(id)) + '</b> sebagai semester aktif? Semester lain menjadi arsip (hanya baca).'))) return;
        await UI.busy(b, async () => { try { await API.call('ta.aktifkan', { ta_id: id }); API.invalidate(); await App.boot(id); App.renderNav(); App.reload(); UI.toast('Semester aktif diganti.'); } catch (ex) { UI.toast(ex.message, 'err'); } });
      });
      $('#baru', body).onclick = () => formBaru(list);
    }
  });

  function formBaru(list) {
    const akt = list.find(t => t.status === 'aktif') || list[list.length - 1] || {};
    const thn = (akt.tahun || '2026/2027').split('/').map(Number);
    const sarSem2 = akt.semester === '1';
    const tahunDef = sarSem2 ? akt.tahun : (thn[0] + 1) + '/' + (thn[1] + 1);
    const kelas = S.kelas.slice();
    const defNaik = k => {
      if (k.level >= 6) return 'LULUS';
      const sama = kelas.filter(x => x.level === k.level), atas = kelas.filter(x => x.level === k.level + 1);
      return (atas[sama.indexOf(k)] || atas[0] || { kelas_id: 'LULUS' }).kelas_id;
    };
    const m = UI.modal({
      title: 'Tambah semester / tahun ajaran', body:
        '<div class="form-grid"><div class="field"><label for="nTahun">Tahun ajaran</label><input class="input" id="nTahun" value="' + esc(tahunDef) + '" placeholder="2027/2028"></div>' +
        '<div class="field"><label for="nSem">Semester</label><select class="select" id="nSem"><option value="1"' + (!sarSem2 ? ' selected' : '') + '>1 (Ganjil)</option><option value="2"' + (sarSem2 ? ' selected' : '') + '>2 (Genap)</option></select></div></div>' +
        '<div class="field"><label for="nSumber">Salin dari</label><select class="select" id="nSumber"><option value="">— tidak menyalin —</option>' + list.slice().reverse().map(t => '<option value="' + t.ta_id + '"' + (t.ta_id === akt.ta_id ? ' selected' : '') + '>' + esc(t.tahun + ' semester ' + t.semester) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>Rombongan belajar (siswa per kelas)</label>' +
        '<label class="check"><input type="radio" name="rb" value="sama"' + (sarSem2 ? ' checked' : '') + '>Sama seperti sumber (pindah semester)</label>' +
        '<label class="check"><input type="radio" name="rb" value="naik"' + (!sarSem2 ? ' checked' : '') + '>Naik kelas (tahun ajaran baru)</label>' +
        '<label class="check"><input type="radio" name="rb" value="kosong">Kosong</label></div>' +
        '<div id="peta" style="display:none"><p class="small muted">Pemetaan kenaikan kelas — ubah bila ada perubahan rombel. Kelas 6 otomatis lulus.</p><div class="tbl-wrap" style="max-height:260px"><table class="tbl"><thead><tr><th>Kelas lama</th><th>Naik ke</th></tr></thead><tbody>' +
        kelas.map(k => '<tr><td>' + esc(k.label) + '</td><td><select class="select" data-dari="' + k.kelas_id + '" style="min-height:36px">' + kelas.filter(x => x.level > 1).map(x => '<option value="' + x.kelas_id + '"' + (defNaik(k) === x.kelas_id ? ' selected' : '') + '>' + esc(x.label) + '</option>').join('') + '<option value="LULUS"' + (defNaik(k) === 'LULUS' ? ' selected' : '') + '>Lulus</option></select></td></tr>').join('') + '</tbody></table></div></div>' +
        '<label class="check"><input type="checkbox" id="nLevel" checked>Salin pengaturan level (mapel aktif, tema, dimensi, ekskul)</label>' +
        '<label class="check"><input type="checkbox" id="nTp"' + (!sarSem2 ? ' checked' : '') + '>Salin TP/KD dari sumber</label>' +
        '<label class="check"><input type="checkbox" id="nAkt" checked>Langsung jadikan semester aktif</label>',
      actions: [{ label: 'Batal' }, {
        label: 'Buat', cls: 'btn-primary', onClick: async (close, b) => {
          const rb = $('input[name=rb]:checked', m.el).value;
          const peta = {};
          $$('[data-dari]', m.el).forEach(s => { peta[s.dataset.dari] = s.value; });
          const d = { tahun: $('#nTahun', m.el).value.trim(), semester: $('#nSem', m.el).value, sumber: $('#nSumber', m.el).value, rombel: rb, peta: peta, salin_level: $('#nLevel', m.el).checked, salin_tp: $('#nTp', m.el).checked, aktifkan: $('#nAkt', m.el).checked };
          await UI.busy(b, async () => {
            try { await API.call('ta.buat', d); API.invalidate(); await App.boot(d.aktifkan ? null : S.ta); App.renderNav(); close(); App.reload(); UI.toast('Semester baru dibuat.'); }
            catch (ex) { UI.toast(ex.message, 'err'); }
          }, 'Membuat…');
        }
      }]
    });
    const sync = () => { $('#peta', m.el).style.display = $('input[name=rb]:checked', m.el).value === 'naik' ? 'block' : 'none'; };
    $$('input[name=rb]', m.el).forEach(r => r.onchange = sync);
    sync();
  }

  /* =========================================================
   * KELAS & WALI KELAS
   * ========================================================= */
  App.page('kelas', {
    title: 'Kelas & Wali Kelas', allow: admin, sub: 'Ganti nama 24 kelas dan tetapkan wali kelas untuk semester ini',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Kelas',
        load: async () => {
          const [kelas, users] = await Promise.all([API.call('kelas.list', {}), API.call('user.list', {})]);
          return { rows: kelas, users: users };
        },
        readOnly: roArsip, roMsg: () => 'Tahun ajaran arsip hanya dapat dilihat.',
        header: () => '<div class="banner info">' + icon('info') + '<div>Nama tampil di rapor = <b>level + nama</b>, contoh "6 Abdullah bin Mas\'ud". Tandai koordinator level di menu <a href="#/akun">Akun Pengguna</a>.</div></div>',
        title: m => m.rows.length + ' kelas',
        frozen: 1,
        columns: m => [
          { key: 'level', title: 'Level', width: 70, type: 'ro', center: true },
          { key: 'nama', title: 'Nama kelas', width: 280, required: true },
          { key: 'user_id', title: 'Wali kelas', width: 320, edWidth: 380, type: 'select', options: [{ v: '', l: '' }].concat(m.users.filter(u => u.aktif === 'Y').map(u => ({ v: u.user_id, l: u.nama + ' (' + u.username + ')' }))) }
        ],
        save: async rows => {
          const res = await API.call('kelas.simpan', { rows: rows });
          await App.boot(S.ta); App.renderNav(); API.invalidate();
          return { rows: res };
        }
      });
    }
  });

  /* =========================================================
   * AKUN PENGGUNA
   * ========================================================= */
  App.page('akun', {
    title: 'Akun Pengguna', allow: admin, sub: 'Buat akun, tandai koordinator level, reset kata sandi',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Akun',
        load: async () => ({ rows: await API.call('user.list', {}) }),
        header: () => '<div class="banner info">' + icon('info') + '<div>Kolom <b>Sandi</b> bisa diubah langsung di sini (atau di kolom <i>sandi</i> sheet Pengguna). Akun baru tanpa sandi otomatis memakai <b>123456</b>. <b>Koorlev</b> diisi angka level (1–6) bagi wali kelas yang menjadi koordinator level.</div></div>',
        title: m => m.rows.length + ' akun',
        frozen: 1, allowAdd: true, newRow: () => ({ role: 'walas', aktif: 'Y' }),
        columns: () => [
          { key: 'username', title: 'Username', width: 150, required: true, parse: v => v.toLowerCase().replace(/\s+/g, ''), validate: v => (/^[a-z0-9._-]{3,30}$/.test(v) ? null : 'Huruf kecil/angka, 3–30 karakter') },
          { key: 'nama', title: 'Nama lengkap (dengan gelar)', width: 280, required: true },
          { key: 'sandi', title: 'Sandi', width: 130, validate: v => (v.length >= 4 || v === '(terenkripsi)' ? null : 'Minimal 4 karakter') },
          { key: 'nip', title: 'NIP', width: 170 },
          { key: 'role', title: 'Peran', width: 110, type: 'select', options: [{ v: 'walas', l: 'walas' }, { v: 'admin', l: 'admin' }] },
          { key: 'koorlev_level', title: 'Koorlev', sub: 'level 1–6', width: 90, type: 'select', options: ['', '1', '2', '3', '4', '5', '6'].map(x => ({ v: x, l: x })), center: true },
          { key: 'aktif', title: 'Aktif', width: 76, type: 'select', options: [{ v: 'Y', l: 'Y' }, { v: 'N', l: 'N' }], upper: true, center: true },
          { key: 'ada_ttd', title: 'TTD', width: 70, type: 'ro', center: true, display: v => (v === 'Y' ? '✓' : '–') }
        ],
        tools: (m, grid) => [
          { label: 'Tambah akun', icon: 'plus', onClick: () => grid.addRow() },
          {
            label: 'Reset sandi ke 123456 (baris dipilih)', icon: 'key', onClick: async b => {
              const row = grid.rows[grid.act.r];
              if (!row || !row.user_id) return UI.toast('Pilih baris akun yang sudah tersimpan.', 'warn');
              if (!(await UI.confirm('Reset kata sandi <b>' + esc(row.username) + '</b> menjadi <b>123456</b>?'))) return;
              await UI.busy(b, async () => { try { await API.call('user.reset', { user_id: row.user_id }); grid.setRows(await API.call('user.list', {})); UI.toast('Sandi ' + row.username + ' kini 123456.'); } catch (e) { UI.toast(e.message, 'err'); } });
            }
          }],
        save: async rows => {
          const r = await API.call('user.simpan', { rows: rows });
          if (r.sandiBaru.length) UI.toast(r.sandiBaru.length + ' akun baru dibuat (sandi: ' + r.sandiBaru.map(x => x.username + ' = ' + x.sandi).join(', ') + ').', 'ok', 7000);
          return { rows: r.users };
        }
      });
    }
  });

  /* =========================================================
   * ASET: LOGO, TTD, STEMPEL
   * ========================================================= */
  const ASET = [['logo_sekolah', 'Logo sekolah', 'img/logo-sekolah.png'], ['logo_tutwuri', 'Logo Tut Wuri Handayani', 'img/logo-tutwuri.png'], ['ttd_kepsek', 'Tanda tangan kepala sekolah'], ['stempel', 'Stempel / cap sekolah']];
  async function urlToDataUrl(url) {
    const blob = await (await fetch(url)).blob();
    return new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
  }
  App.page('aset', {
    title: 'Logo, TTD & Stempel', allow: admin, sub: 'Dipakai pada sampul dan PDF rapor. Gunakan PNG latar transparan untuk TTD & stempel.',
    render: async (body, ctx, api) => {
      const d = await API.call('aset.get', {});
      if (!api.alive()) return;
      const box = (id, uri) => '<div class="aset-box" id="bx_' + id + '">' + (uri ? '<img src="' + uri + '" alt="">' : '<span class="muted small">Belum diunggah</span>') + '</div>';
      const fontCard = '<div class="card" style="margin-bottom:18px"><div class="card-head"><div><h3>Font nama sekolah (sampul rapor)</h3><p class="card-sub" style="margin:0">Unggah berkas font, mis. <b>Renfrew</b> (.ttf / .otf) dari folder <code>C:\\Windows\\Fonts</code>. Dipakai untuk tulisan nama sekolah di sampul & identitas.</p></div>' +
        '<label class="btn btn-ghost">' + icon('file') + 'Pilih berkas font<input type="file" accept=".ttf,.otf,.woff,.woff2" id="fontIn" hidden></label></div>' +
        '<div class="aset-box" style="height:110px"><span id="fontPrev" style="font-size:36px;font-family:FontJudulPrev,\'Arial Black\',sans-serif">' + esc(S.sekolah.nama_sekolah || 'SDIT AL-MULTAZAM') + '</span></div>' +
        '<p class="small muted" id="fontNama" style="margin:0">' + (d.font_judul ? 'Font terpasang: <b>' + esc(d.font_judul) + '</b>' : 'Belum ada font — sementara memakai Arial Black.') + '</p></div>';
      body.innerHTML = fontCard + '<div class="grid g-4" style="margin-bottom:18px">' + ASET.map(a => '<div class="card"><h3 style="font-size:15px">' + a[1] + '</h3>' + box(a[0], d[a[0]]) +
        '<label class="btn btn-ghost btn-sm" style="width:100%">' + icon('image') + 'Pilih gambar<input type="file" accept="image/png,image/jpeg" data-j="' + a[0] + '" hidden></label>' +
        (a[2] ? '<button class="btn btn-ghost btn-sm" style="width:100%;margin-top:8px" data-bawaan="' + a[0] + '" data-src="' + a[2] + '">Pakai logo bawaan</button>' : '') + '</div>').join('') + '</div>' +
        '<div class="card"><h3>Tanda tangan wali kelas</h3><p class="card-sub">Dipakai pada PDF rapor kelas masing-masing.</p><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Wali kelas</th><th>Username</th><th>TTD</th><th></th></tr></thead><tbody>' +
        d.walas.map(w => '<tr><td><b>' + esc(w.nama) + '</b></td><td>' + esc(w.username) + '</td><td><div id="bx_w_' + w.user_id + '" style="height:46px;display:flex;align-items:center">' + (w.ttd ? '<img src="' + w.ttd + '" style="max-height:44px" alt="">' : '<span class="muted small">–</span>') + '</div></td>' +
          '<td style="text-align:right"><label class="btn btn-ghost btn-sm">' + icon('image') + 'Unggah<input type="file" accept="image/png,image/jpeg" data-j="ttd_walas" data-u="' + w.user_id + '" hidden></label></td></tr>').join('') +
        '</tbody></table></div></div>';
      const kirim = async (jenis, userId, dataUrl, btn) => {
        try {
          const r = await API.call('aset.upload', { jenis: jenis, user_id: userId, dataUrl: dataUrl });
          const bx = $(userId ? '#bx_w_' + userId : '#bx_' + jenis, body);
          if (bx) bx.innerHTML = '<img src="' + r.uri + '" alt=""' + (userId ? ' style="max-height:44px"' : '') + '>';
          UI.toast('Gambar tersimpan.');
        } catch (e) { UI.toast(e.message, 'err'); }
      };
      $$('input[type=file]', body).forEach(inp => inp.onchange = async () => {
        const f = inp.files[0]; if (!f) return;
        const lbl = inp.closest('label');
        await UI.busy(lbl, async () => {
          try { const url = await UI.resizeImage(f, inp.dataset.j.indexOf('logo') === 0 ? 500 : 420); await kirim(inp.dataset.j, inp.dataset.u, url); }
          catch (e) { UI.toast(e.message, 'err'); }
        }, 'Mengunggah…');
        inp.value = '';
      });
      const prevFont = async uri => { try { const f = new FontFace('FontJudulPrev', 'url(' + uri + ')'); await f.load(); document.fonts.add(f); $('#fontPrev', body).style.fontFamily = 'FontJudulPrev'; } catch (e) { /* abaikan */ } };
      if (d.font_uri) prevFont(d.font_uri);
      $('#fontIn', body).onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        const lbl = e.target.closest('label');
        await UI.busy(lbl, async () => {
          try {
            const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error('Gagal membaca berkas.')); fr.readAsDataURL(f); });
            await API.call('aset.upload', { jenis: 'font_judul', dataUrl: url, nama_file: f.name });
            await prevFont(url);
            $('#fontNama', body).innerHTML = 'Font terpasang: <b>' + esc(f.name) + '</b>';
            UI.toast('Font tersimpan.');
          } catch (ex) { UI.toast(ex.message, 'err'); }
        }, 'Mengunggah…');
        e.target.value = '';
      };
      $$('[data-bawaan]', body).forEach(b => b.onclick = async () => {
        await UI.busy(b, async () => { try { await kirim(b.dataset.bawaan, '', await urlToDataUrl(b.dataset.src)); } catch (e) { UI.toast(e.message, 'err'); } }, 'Mengunggah…');
      });
    }
  });

  /* =========================================================
   * MASTER: MAPEL, RANGE, DIMENSI, EKSKUL, BANK KALIMAT
   * ========================================================= */
  App.page('mapel', {
    title: 'Master Mata Pelajaran', allow: admin, sub: 'Daftar mapel sekolah. Aktif per level diatur koordinator level.',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Mapel',
        load: async () => ({ rows: S.mapel.slice() }),
        header: () => '<div class="banner info">' + icon('info') + '<div><b>Kelompok</b>: UMUM (muatan pelajaran), SENI (tampil di bawah "Seni (Pilihan)"), MULOK (muatan lokal). Mapel baru otomatis <b>nonaktif</b> di semua level — aktifkan lewat menu Mapel Level. Contoh: tambah "Al-Qur\'an" sebagai MULOK.</div></div>',
        title: m => m.rows.length + ' mapel',
        frozen: 1, allowAdd: true, newRow: () => ({ kelompok: 'MULOK', aktif: 'Y', urutan: '30' }),
        columns: () => [
          { key: 'nama', title: 'Nama mata pelajaran', width: 320, required: true },
          { key: 'singkatan', title: 'Singkatan', sub: 'untuk grafik', width: 110, upper: true },
          { key: 'kelompok', title: 'Kelompok', width: 120, type: 'select', options: ['UMUM', 'SENI', 'MULOK'], upper: true },
          { key: 'urutan', title: 'Urutan', width: 80, type: 'num', min: 0, max: 999 },
          { key: 'aktif', title: 'Aktif', width: 76, type: 'select', options: ['Y', 'N'], upper: true, center: true }
        ],
        tools: (m, grid) => [{ label: 'Tambah mapel', icon: 'plus', onClick: () => grid.addRow() }],
        save: async rows => { const r = await API.call('mapel.simpan', { rows: rows }); await App.boot(S.ta); App.renderNav(); return { rows: S.mapel.slice() }; }
      });
    }
  });

  App.page('range', {
    title: 'Range Nilai & Frasa', allow: admin, sub: 'Menentukan predikat dan kalimat deskripsi capaian',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Range nilai',
        load: async () => ({ rows: S.range.slice().sort((a, b) => Number(b.batas) - Number(a.batas)) }),
        header: () => '<div class="banner info">' + icon('info') + '<div>Nilai ≥ <b>batas</b> memakai baris tersebut. <b>Frasa tinggi</b> dipakai untuk TP nilai tertinggi, <b>frasa rendah</b> untuk TP nilai terendah. Contoh hasil: <i>Ananda Ajeng <u>sangat menguasai dalam</u> membaca…, serta <u>membutuhkan bimbingan dalam</u> menulis…</i></div></div>',
        frozen: 0, allowAdd: true,
        columns: () => [
          { key: 'batas', title: 'Batas bawah', width: 110, type: 'num', min: 0, max: 100, required: true },
          { key: 'predikat', title: 'Predikat', width: 160 },
          { key: 'frasa_tinggi', title: 'Frasa tinggi', width: 320, required: true },
          { key: 'frasa_rendah', title: 'Frasa rendah', sub: '- = pakai frasa tinggi', width: 320 }
        ],
        tools: (m, grid) => [{ label: 'Tambah baris', icon: 'plus', onClick: () => grid.addRow() }],
        save: async (rows, meta, grid) => { S.range = await API.call('range.simpan', { rows: grid.rows }); return { rows: S.range.slice() }; }
      });
    }
  });

  App.page('dimensi', {
    title: 'Dimensi Kokurikuler', allow: admin, sub: 'Dimensi profil lulusan (DPL1–DPL8) dan sub-dimensinya',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Dimensi',
        load: async () => ({ rows: S.dimensi.slice() }),
        frozen: 2,
        columns: () => [{ key: 'kode', title: 'Kode', width: 70, type: 'ro', center: true }, { key: 'nama', title: 'Nama dimensi', width: 260, required: true }]
          .concat([1, 2, 3, 4, 5].map(i => ({ key: 'sub' + i, title: 'Sub-dimensi ' + i, width: 300, edWidth: 600 }))),
        save: async rows => { S.dimensi = await API.call('dimensi.simpan', { rows: rows }); return { rows: S.dimensi.slice() }; }
      });
    }
  });

  App.page('ekskul-master', {
    title: 'Ekstrakurikuler', allow: () => admin() || !!S.user.koorlev || !!S.kelasId, sub: 'Daftar ekskul, deskripsinya, dan ekskul aktif per level',
    render: async (body, ctx, api) => {
      const pengelola = admin() || !!S.user.koorlev;
      const levels = admin() ? [1, 2, 3, 4, 5, 6] : [S.user.koorlev];
      const warn = '<div class="banner warn">' + icon('alert') + '<div><b>Perhatian:</b> deskripsi ekskul dipakai bersama. Bila diubah, keterangan ekskul di rapor <b>seluruh siswa di semua kelas</b> yang mengikuti ekskul tersebut ikut berubah.' + (pengelola ? '' : ' Sebagai wali kelas, Anda hanya dapat mengubah kolom <b>Deskripsi</b>.') + '</div></div>';
      const lvCard = !pengelola ? '' : '<div class="card" style="margin-bottom:18px"><h3>Ekskul aktif per level</h3><p class="card-sub">Bila dimatikan, menu ekskul disembunyikan untuk wali kelas level tersebut dan bagian ekskul <b>tidak dicetak</b> di rapor.</p>' +
        '<div class="grid g-3">' + levels.map(l => '<label class="check" style="justify-content:space-between;border:1px solid var(--border);border-radius:14px;padding:6px 14px"><span>Kelas ' + l + '</span><span class="switch"><input type="checkbox" data-lv="' + l + '"' + (App.levelSet(l).ekskul_aktif === 'Y' ? ' checked' : '') + (roArsip() ? ' disabled' : '') + '><i></i></span></label>').join('') + '</div></div>';
      await App.gridPage(body, api, {
        label: 'Ekskul',
        load: async () => ({ rows: S.ekskul.slice() }),
        header: () => warn + lvCard,
        title: m => m.rows.length + ' ekskul',
        subtitle: () => 'Satu deskripsi per ekskul — dipakai untuk semua siswa yang mengikutinya.',
        frozen: 1, allowAdd: pengelola, newRow: () => ({ jenis: 'PILIHAN', aktif: 'Y' }),
        columns: () => [
          { key: 'nama', title: 'Nama ekskul', width: 200, required: true, readOnly: !pengelola },
          { key: 'jenis', title: 'Jenis', width: 110, type: 'select', options: ['WAJIB', 'PILIHAN'], upper: true, readOnly: !pengelola },
          { key: 'desk_A', title: 'Deskripsi', width: 620, edWidth: 700 },
          { key: 'aktif', title: 'Aktif', width: 76, type: 'select', options: ['Y', 'N'], upper: true, center: true, readOnly: !pengelola }
        ],
        after: (m, grid, b) => {
          $$('[data-lv]', b).forEach(cb => cb.onchange = async () => {
            const lv = Number(cb.dataset.lv);
            try {
              const r = await API.call('level.ekskulSet', { level: lv, aktif: cb.checked });
              const ls = S.levelSet.find(l => Number(l.level) === lv); if (ls) Object.assign(ls, r);
              API.invalidate(); App.renderNav();
              UI.toast('Ekskul kelas ' + lv + (cb.checked ? ' diaktifkan.' : ' dinonaktifkan.'));
            } catch (e) { cb.checked = !cb.checked; UI.toast(e.message, 'err'); }
          });
        },
        tools: (m, grid) => pengelola ? [{ label: 'Tambah ekskul', icon: 'plus', onClick: () => grid.addRow() }] : [],
        save: async rows => {
          await App.konfirmasiSimpan('Perubahan ekskul berlaku untuk <b>seluruh siswa di semua kelas</b> yang mengikuti ekskul tersebut. Lanjutkan menyimpan?');
          S.ekskul = await API.call('ekskul.simpan', { rows: rows }); return { rows: S.ekskul.slice() };
        }
      });
    }
  });

  App.page('bank', {
    title: 'Bank Kalimat Otomatis', allow: admin, sub: 'Sumber kalimat catatan wali kelas & saran kesehatan',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Bank kalimat',
        load: async () => ({ rows: await API.call('bank.list', {}) }),
        header: () => '<div class="banner info">' + icon('info') + '<div><b>Kunci</b> menentukan kapan kalimat dipakai; beberapa baris dengan kunci sama = variasi (dipilih tetap per siswa agar tidak seragam).<br>' +
          '<b>Catatan:</b> CAT_BUKA_A/B/C/D (rata-rata ≥90/≥80/≥70/&lt;70), CAT_KUAT, CAT_TINGKAT, CAT_SIKAP_SB/BSH/MB/BB, CAT_HADIR, CAT_PRESTASI, CAT_TUTUP_A/B. ' +
          '<b>Kesehatan:</b> KES_BAIK, KES_&lt;MATA|TELINGA|GIGI|KUKU&gt;_&lt;NILAI&gt; (mis. KES_TELINGA_PERLU DIBERSIHKAN), KES_LAINNYA, KES_PENUTUP.<br>' +
          '<b>Penanda:</b> {panggilan} {nama} {mapel_tinggi} {mapel_rendah} {prestasi} {lainnya}</div></div>',
        frozen: 1, allowAdd: true,
        columns: () => [{ key: 'kunci', title: 'Kunci', width: 260, upper: true, required: true }, { key: 'teks', title: 'Kalimat', width: 860, edWidth: 860, required: true }],
        tools: (m, grid) => [{ label: 'Tambah kalimat', icon: 'plus', onClick: () => grid.addRow() }],
        save: async (rows, meta, grid) => ({ rows: await API.call('bank.simpan', { rows: grid.rows }) })
      });
    }
  });

  App.page('log', {
    title: 'Log Aktivitas', allow: admin, sub: '400 aktivitas terakhir',
    render: async (body, ctx, api) => {
      const rows = await API.call('log.list', {});
      if (!api.alive()) return;
      body.innerHTML = '<div class="card"><div class="card-head"><h3>' + rows.length + ' aktivitas</h3><div class="search">' + icon('search') + '<input class="input" id="cari" placeholder="Cari user / aktivitas…" aria-label="Cari log"></div></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Waktu</th><th>User</th><th>Aktivitas</th><th>Detail</th></tr></thead><tbody>' +
        rows.map(r => '<tr data-q="' + esc((r.user + ' ' + r.aksi + ' ' + r.detail).toLowerCase()) + '"><td style="white-space:nowrap">' + esc(r.waktu) + '</td><td><b>' + esc(r.user) + '</b></td><td>' + esc(r.aksi) + '</td><td class="muted">' + esc(r.detail) + '</td></tr>').join('') + '</tbody></table></div></div>';
      $('#cari', body).oninput = UI.debounce(e => { const q = e.target.value.toLowerCase(); $$('tbody tr', body).forEach(tr => { tr.style.display = tr.dataset.q.indexOf(q) >= 0 ? '' : 'none'; }); }, 120);
    }
  });
})();
