/* =========================================================
 * Halaman koordinator level (dan admin): mapel level, TP/KD,
 * tema & dimensi kokurikuler + ekskul level, progres level
 * ========================================================= */
(function () {
  const { icon, esc, $, $$ } = UI;
  const S = App.state;
  const bolehLevel = () => App.isAdmin() || !!S.user.koorlev;
  const bolehTp = () => bolehLevel() || !!S.kelasId;
  const roLevel = () => App.isArsip();

  function syncMapelLevel(level, mapel) {
    S.mapelLevel = S.mapelLevel.filter(m => Number(m.level) !== Number(level))
      .concat(mapel.map(m => ({ level: level, mapel_id: m.mapel_id, aktif: m.aktif, nama_tampil: m.nama_tampil })));
    App.renderNav();
  }

  /* ---------- Mapel level ---------- */
  App.page('lv-mapel', {
    title: c => 'Mapel Level ' + c.level, level: true, allow: bolehLevel,
    sub: () => 'Aktifkan / nonaktifkan mapel dan ganti nama tampil untuk level ini',
    render: async (body, ctx, api) => {
      await App.gridPage(body, api, {
        label: 'Mapel level',
        load: async () => { const d = await API.call('level.get', { level: ctx.level }); return Object.assign(d, { rows: d.mapel }); },
        readOnly: roLevel, roMsg: () => 'Tahun ajaran arsip hanya dapat dilihat.',
        header: () => '<div class="banner info">' + icon('info') + '<div>Mapel yang <b>nonaktif (N)</b> tidak muncul di input nilai maupun rapor kelas ' + ctx.level + '. <b>Nama tampil</b> boleh dikosongkan bila sama dengan nama master (contoh: kelas 3–4 "TIK", kelas 5–6 "TIK & KKA").</div></div>',
        title: d => 'Kelas ' + d.level + ' · ' + d.rows.filter(r => r.aktif === 'Y').length + ' mapel aktif',
        frozen: 1,
        columns: () => [
          { key: 'nama', title: 'Mapel (master)', width: 280, type: 'ro' },
          { key: 'kelompok', title: 'Kelompok', width: 100, type: 'ro', center: true },
          { key: 'aktif', title: 'Aktif', sub: 'Y / N', width: 80, type: 'select', options: [{ v: 'Y', l: 'Y' }, { v: 'N', l: 'N' }], upper: true, center: true },
          { key: 'nama_tampil', title: 'Nama tampil di rapor', sub: 'kosong = nama master', width: 280 },
          { key: 'jml_tp', title: 'Jumlah TP', width: 100, type: 'ro', center: true }
        ],
        save: async rows => {
          const d = await API.call('level.mapelSimpan', { level: ctx.level, rows: rows });
          syncMapelLevel(ctx.level, d.mapel);
          API.invalidate();
          return Object.assign(d, { rows: d.mapel });
        }
      });
    }
  });

  /* ---------- TP / KD ---------- */
  App.page('lv-tp', {
    title: c => 'TP / KD Level ' + c.level, level: true, allow: bolehTp,
    sub: () => 'Tujuan pembelajaran per mapel — muncul di deskripsi capaian rapor',
    render: async (body, ctx, api) => {
      const lv = await API.call('level.get', { level: ctx.level });
      if (!api.alive()) return;
      const mapel = lv.mapel.filter(m => m.aktif === 'Y');
      if (!mapel.length) { body.innerHTML = App.emptyCard('layers', 'Belum ada mapel aktif', 'Aktifkan mapel terlebih dahulu di menu <a href="#/lv-mapel">Mapel Level</a>.'); return; }
      const mid = mapel.some(m => m.mapel_id === ctx.params.mapel) ? ctx.params.mapel : mapel[0].mapel_id;
      const aktif = mapel.find(m => m.mapel_id === mid);
      body.innerHTML = '<div class="chips">' + mapel.map(m => '<a class="chip' + (m.mapel_id === mid ? ' on' : '') + '" href="#/lv-tp?mapel=' + m.mapel_id + '"><span class="dot ' + (m.jml_tp ? 'ok' : '') + '"></span>' + esc(m.nama_tampil || m.nama) + (m.jml_tp ? ' · ' + m.jml_tp : '') + '</a>').join('') + '</div><div data-in><div class="sk" style="height:420px"></div></div>';
      await App.gridPage($('[data-in]', body), api, {
        label: 'Tujuan pembelajaran',
        load: () => API.call('tp.get', { level: ctx.level, mapel_id: mid }),
        readOnly: roLevel, roMsg: () => 'Tahun ajaran arsip hanya dapat dilihat.',
        header: () => '<div class="banner warn">' + icon('alert') + '<div><b>Perhatian:</b> TP di halaman ini dipakai bersama oleh <b>seluruh kelas ' + ctx.level + '</b>. Perubahan yang Anda simpan langsung mengubah deskripsi rapor di semua kelas level ' + ctx.level + '. Koordinasikan dengan koordinator level dan wali kelas lain.</div></div>' +
          '<div class="banner info">' + icon('info') + '<div>Berlaku untuk <b>semua kelas di level ' + ctx.level + '</b>. Tulis TP diawali kata kerja, mis. <i>“membaca, menulis, menghafal surat Ad-Duha serta hadits kutamaan memberi”</i>. Kalimat rapor: <i>Ananda … sangat menguasai dalam <u>[TP tertinggi]</u>, serta membutuhkan bimbingan dalam <u>[TP terendah]</u>.</i></div></div>',
        title: () => aktif.nama_tampil || aktif.nama,
        subtitle: () => 'Salin kolom TP dari Excel lalu tempel di baris 1. Maksimal 18 TP.',
        frozen: 1,
        columns: () => [
          { key: 'no', title: 'No', width: 70, type: 'ro', center: true, display: v => 'TP ' + v },
          { key: 'deskripsi', title: 'Lingkup materi / Tujuan pembelajaran', width: 900, edWidth: 900 }
        ],
        save: async rows => {
          await App.konfirmasiSimpan('Perubahan TP <b>' + esc(aktif.nama_tampil || aktif.nama) + '</b> akan berlaku untuk <b>semua rombel kelas ' + ctx.level + '</b>, termasuk deskripsi rapor yang sudah ada. Lanjutkan menyimpan?');
          const d = await API.call('tp.simpan', { level: ctx.level, mapel_id: mid, rows: rows.map(r => ({ no: r.no, deskripsi: r.deskripsi })) });
          API.invalidate();
          return d;
        },
        afterSave: (res) => {
          const n = res.rows.filter(r => r.deskripsi).length;
          const chip = $('.chip.on', body);
          if (chip) chip.innerHTML = '<span class="dot ' + (n ? 'ok' : '') + '"></span>' + esc(aktif.nama_tampil || aktif.nama) + (n ? ' · ' + n : '');
        }
      });
    }
  });

  /* ---------- Tema, dimensi kokurikuler & ekskul level ---------- */
  App.page('lv-koku', {
    title: c => 'Tema & Dimensi Kokurikuler Level ' + c.level, level: true, allow: bolehTp,
    sub: () => 'Tema dan 2 dimensi berlaku otomatis untuk semua kelas di level ini',
    render: async (body, ctx, api) => {
      const d = await API.call('level.get', { level: ctx.level });
      if (!api.alive()) return;
      const set = d.set;
      const ro = roLevel();
      const pengelola = App.isAdmin() || S.user.koorlev === ctx.level;
      let pilih = [set.dpl1, set.dpl2].filter(Boolean);
      body.innerHTML =
        '<div class="banner warn">' + icon('alert') + '<div><b>Perhatian:</b> tema dan 2 dimensi ini dipakai bersama oleh <b>semua rombel kelas ' + ctx.level + '</b>. Bila diubah, deskripsi kokurikuler di rapor seluruh kelas ' + ctx.level + ' ikut berubah. Koordinasikan dengan koordinator level dan wali kelas lain.</div></div>' +
        '<div class="grid g-main">' +
        '<div class="card"><h3>Pilih 2 dimensi profil lulusan</h3><p class="card-sub">Klik kartu untuk memilih. Urutan pilihan = Dimensi 1 lalu Dimensi 2.</p>' +
        '<div class="grid g-2" id="dims">' + S.dimensi.map(x => '<div class="dim-card" role="button" tabindex="0" data-k="' + x.kode + '"><b><span class="badge" data-n style="margin-right:6px;display:none"></span>' + esc(x.nama) + '</b><ol>' + [1, 2, 3, 4, 5].filter(i => x['sub' + i]).map(i => '<li>' + esc(x['sub' + i]) + '</li>').join('') + '</ol></div>').join('') + '</div></div>' +
        '<div class="grid" style="align-content:start">' +
        '<div class="card"><h3>Tema kokurikuler</h3><p class="card-sub">Diisi manual, tampil di deskripsi rapor.</p><div class="field"><label for="tema">Tema</label><input class="input" id="tema" value="' + esc(set.tema) + '" placeholder="contoh: Aku Cinta Lingkungan"' + (ro ? ' disabled' : '') + '></div>' +
        '<div class="field"><label>Dimensi terpilih</label><div id="terpilih" class="small"></div></div></div>' +
        (pengelola ? '<div class="card"><h3>Ekstrakurikuler</h3><p class="card-sub">Bila dimatikan, menu ekskul disembunyikan dan bagian ekskul tidak dicetak di rapor level ini.</p>' +
        '<label class="check" style="justify-content:space-between"><span>Ekskul aktif untuk kelas ' + ctx.level + '</span><span class="switch"><input type="checkbox" id="eks"' + (set.ekskul_aktif === 'Y' ? ' checked' : '') + (ro ? ' disabled' : '') + '><i></i></span></label></div>' : '') +
        (ro ? '' : '<button class="btn btn-primary" id="simpan">' + icon('save') + 'Simpan pengaturan level</button>') +
        '</div></div>';
      const paint = () => {
        $$('.dim-card', body).forEach(c => {
          const i = pilih.indexOf(c.dataset.k);
          c.classList.toggle('on', i >= 0);
          const n = $('[data-n]', c); n.style.display = i >= 0 ? 'inline-flex' : 'none'; n.textContent = 'Dimensi ' + (i + 1);
        });
        const nm = k => (S.dimensi.find(x => x.kode === k) || {}).nama || '-';
        $('#terpilih', body).innerHTML = pilih.length ? pilih.map((k, i) => '<div class="list-item" style="padding:6px 0"><span class="badge lime">' + (i + 1) + '</span><div class="li-main"><b>' + esc(nm(k)) + '</b></div></div>').join('') : '<span class="muted">Belum ada dimensi dipilih.</span>';
      };
      paint();
      const toggle = k => {
        if (ro) return;
        const i = pilih.indexOf(k);
        if (i >= 0) pilih.splice(i, 1);
        else { if (pilih.length >= 2) pilih.shift(); pilih.push(k); }
        paint(); dirty = true;
      };
      let dirty = false;
      $$('.dim-card', body).forEach(c => { c.onclick = () => toggle(c.dataset.k); c.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(c.dataset.k); } }; });
      $('#tema', body).oninput = () => { dirty = true; };
      const eksEl = $('#eks', body);
      if (eksEl) eksEl.onchange = () => { dirty = true; };
      api.setGuard(() => dirty);
      const sb = $('#simpan', body);
      if (sb) sb.onclick = async () => {
        if (pilih.length !== 2) return UI.toast('Pilih tepat 2 dimensi.', 'warn');
        if (!(await UI.confirm('Tema & dimensi kokurikuler akan berlaku untuk <b>semua rombel kelas ' + ctx.level + '</b>, dan deskripsi kokurikuler di rapor mereka ikut berubah. Lanjutkan menyimpan?', { ok: 'Ya, simpan' }))) return;
        await UI.busy(sb, async () => {
          try {
            const r = await API.call('level.setSimpan', { level: ctx.level, tema: $('#tema', body).value, dpl1: pilih[0], dpl2: pilih[1], ekskul_aktif: eksEl ? (eksEl.checked ? 'Y' : 'N') : set.ekskul_aktif });
            const ls = S.levelSet.find(l => Number(l.level) === Number(ctx.level));
            if (ls) Object.assign(ls, r);
            dirty = false;
            API.invalidate();
            App.renderNav();
            UI.toast('Pengaturan level ' + ctx.level + ' tersimpan.');
          } catch (e) { UI.toast(e.message, 'err'); }
        }, 'Menyimpan…');
      };
    }
  });

  /* ---------- Progres level (koorlev) ---------- */
  App.page('lv-progres', {
    title: c => 'Progres Level ' + c.level, allow: () => !!S.user.koorlev,
    sub: () => 'Pantau kelengkapan pengisian 4 kelas di level Anda',
    render: (body, ctx, api) => App.dashSekolah(body, ctx, api, S.user.koorlev)
  });
})();
