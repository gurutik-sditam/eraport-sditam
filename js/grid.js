/* =========================================================
 * Grid: tabel bergaya spreadsheet — bisa copy/paste dari Excel
 * Fitur: seleksi blok (mouse/shift), panah/Tab/Enter, ketik langsung,
 * Ctrl+C / Ctrl+X / Ctrl+V, Delete, Ctrl+Z / Ctrl+Y, Ctrl+D (isi ke bawah),
 * validasi per sel, penanda sel berubah, tambah baris otomatis saat paste.
 * ========================================================= */
(function () {
  const esc = UI.esc;
  let uid = 0;

  function parseTSV(text) {
    text = String(text || '').replace(/\r\n?/g, '\n');
    if (text.endsWith('\n')) text = text.slice(0, -1);
    if (text === '') return [];
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"' && cell === '') q = true;
      else if (ch === '\t') { row.push(cell); cell = ''; }
      else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    row.push(cell); rows.push(row);
    return rows;
  }
  const normOpts = o => (o || []).map(x => (typeof x === 'object' ? { v: String(x.v), l: String(x.l == null ? x.v : x.l), d: x.d || '' } : { v: String(x), l: String(x), d: '' }));

  class Grid {
    constructor(host, opt) {
      this.host = host;
      this.opt = opt;
      this.cols = opt.columns;
      this.readOnly = !!opt.readOnly;
      this.allowAdd = !!opt.allowAdd && !this.readOnly;
      this.frozen = opt.frozen || 0;
      this.onChange = opt.onChange || function () { };
      this.dlId = 'xgdl' + (++uid);
      this.editing = false;
      this._load(opt.rows || []);
      this.render();
    }

    /* ---------- data ---------- */
    _load(rows) {
      this.rows = rows.map(r => Object.assign({}, r));
      this.orig = rows.map(r => Object.assign({}, r));
      this.dirtyCells = new Set();
      this.errors = {};
      this.undoStack = []; this.redoStack = [];
      // pertahankan posisi sel aktif (mis. setelah simpan otomatis) agar ketikan tidak pindah baris
      const ok = p => p && p.r < this.rows.length && p.c < this.cols.length;
      if (!ok(this.act)) { const c0 = this.firstEditable(); this.act = { r: 0, c: c0 }; }
      if (!ok(this.anc)) this.anc = Object.assign({}, this.act);
      this.validateAll();
    }
    setRows(rows) { this._load(rows); this.renderBody(); this.paint(); this.onChange(this); }
    firstEditable() { for (let c = 0; c < this.cols.length; c++) if (this.colEditable(c)) return c; return 0; }
    colEditable(c) { const col = this.cols[c]; return !this.readOnly && col.type !== 'ro' && col.type !== 'calc' && !col.readOnly; }
    editable(r, c) { const col = this.cols[c]; return this.colEditable(c) && (!col.editable || col.editable(this.rows[r])); }
    opts(col, row) { return normOpts(typeof col.options === 'function' ? col.options(row) : col.options); }
    disp(r, c) {
      const col = this.cols[c], row = this.rows[r];
      if (col.type === 'calc') return col.compute ? (col.compute(row) ?? '') : '';
      const v = row[col.key];
      if (col.display) return col.display(v, row) ?? '';
      if (col.type === 'select') { const o = this.opts(col, row).find(x => x.v === String(v == null ? '' : v)); return o ? o.l : (v == null ? '' : v); }
      return v == null ? '' : v;
    }
    normalize(col, v, row) {
      let s = v == null ? '' : String(v);
      if (!col.multiline) s = s.replace(/\r?\n/g, ' ');
      s = s.trim();
      if (col.upper) s = s.toUpperCase();
      if (col.type === 'num' && s !== '') { const t = s.replace(',', '.'); if (!isNaN(Number(t))) s = String(Number(t)); }
      if (col.type === 'dec' && s !== '') s = s.replace('.', ',');
      if (col.type === 'select' && s !== '') {
        const opts = this.opts(col, row), low = s.toLowerCase();
        let o = opts.find(x => x.v.toLowerCase() === low) || opts.find(x => x.l.toLowerCase() === low);
        if (!o && low.length >= 3) o = opts.find(x => x.l.toLowerCase().startsWith(low)) || opts.find(x => x.l.toLowerCase().indexOf(low) >= 0);
        if (o) s = o.v;
      }
      if (col.parse) s = col.parse(s, row);
      return s;
    }
    validate(r, c) {
      const col = this.cols[c], row = this.rows[r];
      const key = r + ':' + c;
      if (!this.colEditable(c)) { delete this.errors[key]; return; }
      // baris yang kosong seluruhnya tidak dianggap salah (dipakai di Data Siswa)
      if (this.opt.skipEmptyRows && this.rowKosong(r)) { delete this.errors[key]; return; }
      const v = String(row[col.key] == null ? '' : row[col.key]);
      let e = null;
      if (v === '') { if (col.required) e = 'Wajib diisi'; }
      else if (col.allow && col.allow.indexOf(v) >= 0) e = null;
      else if (col.type === 'num') {
        const n = Number(v);
        if (isNaN(n)) e = 'Harus angka';
        else if (col.min != null && n < col.min) e = 'Minimal ' + col.min;
        else if (col.max != null && n > col.max) e = 'Maksimal ' + col.max;
      } else if (col.type === 'dec') { if (isNaN(Number(v.replace(',', '.')))) e = 'Harus angka'; }
      else if (col.type === 'select') { if (!this.opts(col, row).some(o => o.v === v)) e = 'Pilihan tidak dikenal'; }
      if (!e && col.validate) e = col.validate(v, row) || null;
      if (e) this.errors[key] = e; else delete this.errors[key];
    }
    rowKosong(r) {
      const row = this.rows[r];
      return this.cols.every((col, i) => !this.colEditable(i) || String(row[col.key] == null ? '' : row[col.key]).trim() === '');
    }
    validateAll() { this.errors = {}; for (let r = 0; r < this.rows.length; r++) for (let c = 0; c < this.cols.length; c++) this.validate(r, c); }
    errorCount() { return Object.keys(this.errors).length; }
    dirtyRowIdx() { const s = new Set(); this.dirtyCells.forEach(k => s.add(Number(k.split(':')[0]))); return Array.from(s).sort((a, b) => a - b); }
    changedRows() { return this.dirtyRowIdx().map(i => this.rows[i]); }
    isDirty() { return this.dirtyCells.size > 0; }
    markSaved(rows) { this.setRows(rows || this.rows); }

    /* ---------- render ---------- */
    render() {
      const cols = this.cols;
      this.fzLeft = []; let left = 44;
      cols.forEach((c, i) => { this.fzLeft[i] = left; left += (c.width || 110); });
      this.totalW = left;
      this.fzW = this.frozen ? this.fzLeft[this.frozen - 1] + (cols[this.frozen - 1].width || 110) : 44;
      const th = cols.map((c, i) => {
        const fz = i < this.frozen;
        return '<th data-c="' + i + '" class="' + (fz ? 'fz ' : '') + (i === this.frozen - 1 ? 'fz-last ' : '') + (c.sub ? 'has-sub' : '') + '" style="' + (fz ? 'left:' + this.fzLeft[i] + 'px' : '') + '" title="' + esc(c.tip || c.title) + '">' +
          esc(c.title) + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</th>';
      }).join('');
      this.host.innerHTML =
        '<div class="xg-bar"><span class="ref"></span><span class="val"></span><span class="stat-txt"></span></div>' +
        '<div class="xg" tabindex="0" role="grid" aria-label="' + esc(this.opt.label || 'Tabel isian') + '" style="' + (this.opt.maxHeight ? 'max-height:' + this.opt.maxHeight : '') + '">' +
        '<table style="width:' + this.totalW + 'px"><colgroup><col style="width:44px">' + cols.map(c => '<col style="width:' + (c.width || 110) + 'px">').join('') + '</colgroup>' +
        '<thead><tr><th class="rn" title="Pilih semua">#</th>' + th + '</tr></thead><tbody></tbody></table>' +
        '<input class="xg-ed" type="text" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-controls="' + this.dlId + '"></div>' +
        '<textarea class="xg-clip" aria-hidden="true" tabindex="-1"></textarea>';
      this.wrap = this.host.querySelector('.xg');
      this.tbody = this.wrap.querySelector('tbody');
      this.ed = this.wrap.querySelector('.xg-ed');
      // Daftar pilihan buatan sendiri (teks tampil penuh, bisa dibaca sebelum dipilih)
      this.pop = document.createElement('div');
      this.pop.className = 'xg-pop'; this.pop.id = this.dlId; this.pop.setAttribute('role', 'listbox');
      document.body.appendChild(this.pop);
      this.pop.addEventListener('mousedown', e => {
        e.preventDefault();
        const it = e.target.closest('[data-i]'); if (!it) return;
        this.pilih(Number(it.dataset.i), true);
      });
      this.pop.addEventListener('mousemove', e => { const it = e.target.closest('[data-i]'); if (it) this.sorot(Number(it.dataset.i), false); });
      this.bar = this.host.querySelector('.xg-bar');
      this.clip = this.host.querySelector('.xg-clip');
      this.renderBody();
      this.bind();
      this.paint();
    }
    cellCls(r, c) {
      const col = this.cols[c];
      let cls = '';
      if (c < this.frozen) cls += 'fz ';
      if (c === this.frozen - 1) cls += 'fz-last ';
      if (col.type === 'calc') cls += 'calc ';
      else if (!this.editable(r, c)) cls += 'ro ';
      if (col.type === 'num' || col.type === 'dec' || col.center) cls += 'num ';
      if (this.punyaDaftar(col) && this.editable(r, c)) cls += 'pil ';
      if (this.dirtyCells.has(r + ':' + c)) cls += 'dirty ';
      if (this.errors[r + ':' + c]) cls += 'err ';
      return cls;
    }
    cellHtml(r, c) {
      const d = this.disp(r, c);
      const e = this.errors[r + ':' + c];
      return '<td data-c="' + c + '" class="' + this.cellCls(r, c) + '"' + (c < this.frozen ? ' style="left:' + this.fzLeft[c] + 'px"' : '') +
        ' title="' + esc(e ? '⚠ ' + e + ' — ' + d : d) + '">' + esc(d) + '</td>';
    }
    renderBody() {
      let h = '';
      for (let r = 0; r < this.rows.length; r++) {
        h += '<tr data-r="' + r + '"><th class="rn">' + (r + 1) + '</th>';
        for (let c = 0; c < this.cols.length; c++) h += this.cellHtml(r, c);
        h += '</tr>';
      }
      if (!this.rows.length) h = '<tr><td colspan="' + (this.cols.length + 1) + '" style="text-align:center;color:#8A9C96;height:80px">Belum ada data.' + (this.allowAdd ? ' Tempel (Ctrl+V) data dari Excel atau klik "Tambah baris".' : '') + '</td></tr>';
      this.tbody.innerHTML = h;
      this.painted = [];
    }
    td(r, c) { const tr = this.tbody.rows[r]; return tr ? tr.cells[c + 1] : null; }
    updateCell(r, c) {
      const td = this.td(r, c); if (!td) return;
      const d = this.disp(r, c), e = this.errors[r + ':' + c];
      td.textContent = d;
      td.className = this.cellCls(r, c);
      td.title = e ? '⚠ ' + e + ' — ' + d : d;
    }
    updateRow(r) { for (let c = 0; c < this.cols.length; c++) this.updateCell(r, c); }
    range() {
      return { r1: Math.min(this.anc.r, this.act.r), r2: Math.max(this.anc.r, this.act.r), c1: Math.min(this.anc.c, this.act.c), c2: Math.max(this.anc.c, this.act.c) };
    }
    paint() {
      (this.painted || []).forEach(td => td.classList.remove('sel', 'act'));
      this.painted = [];
      if (!this.rows.length) { this.updateBar(); return; }
      const g = this.range();
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) {
        const td = this.td(r, c); if (!td) continue;
        if (r !== this.act.r || c !== this.act.c) td.classList.add('sel');
        this.painted.push(td);
      }
      const a = this.td(this.act.r, this.act.c);
      if (a) { a.classList.add('act'); this.painted.push(a); }
      this.updateBar();
    }
    updateBar() {
      const ref = this.bar.querySelector('.ref'), val = this.bar.querySelector('.val'), st = this.bar.querySelector('.stat-txt');
      if (this.rows.length) {
        const col = this.cols[this.act.c];
        const row = this.rows[this.act.r] || {};
        const siapa = row.nama ? UI.namaRapi(row.nama) : 'Baris ' + (this.act.r + 1);
        ref.innerHTML = esc(col.title) + '<small>' + esc(siapa) + '</small>';
        const e = this.errors[this.act.r + ':' + this.act.c];
        val.textContent = (e ? '⚠ ' + e + ' — ' : '') + this.disp(this.act.r, this.act.c);
        val.style.color = e ? 'var(--danger)' : '';
      } else { ref.textContent = ''; val.textContent = ''; }
      const g = this.range(), n = (g.r2 - g.r1 + 1) * (g.c2 - g.c1 + 1);
      const parts = [];
      if (n > 1) parts.push(n + ' sel dipilih');
      if (this.dirtyCells.size) parts.push(this.dirtyRowIdx().length + ' baris diubah');
      if (this.errorCount()) parts.push(this.errorCount() + ' galat');
      st.textContent = parts.join(' · ');
    }
    ensureVisible(r, c) {
      const td = this.td(r, c); if (!td) return;
      const x = this.wrap, tr = td.getBoundingClientRect(), xr = x.getBoundingClientRect();
      const top = xr.top + 40;
      if (tr.top < top) x.scrollTop -= top - tr.top;
      else if (tr.bottom > xr.bottom - 12) x.scrollTop += tr.bottom - xr.bottom + 14;
      if (c >= this.frozen) {
        const lft = xr.left + this.fzW;
        if (tr.left < lft) x.scrollLeft -= lft - tr.left;
        else if (tr.right > xr.right - 12) x.scrollLeft += tr.right - xr.right + 14;
      }
    }

    /* ---------- interaksi ---------- */
    bind() {
      const w = this.wrap;
      w.addEventListener('mousedown', e => {
        if (e.target === this.ed) return;
        const th = e.target.closest('th');
        if (th && this.rows.length) {
          e.preventDefault();
          if (this.editing) this.commit();
          if (th.classList.contains('rn')) {
            const tr = th.parentNode;
            if (tr.parentNode.tagName === 'THEAD') { this.anc = { r: 0, c: 0 }; this.act = { r: this.rows.length - 1, c: this.cols.length - 1 }; }
            else { const r = Number(tr.dataset.r); this.anc = { r: r, c: 0 }; this.act = { r: r, c: this.cols.length - 1 }; }
          } else if (th.dataset.c != null) {
            const c = Number(th.dataset.c); this.anc = { r: 0, c: c }; this.act = { r: this.rows.length - 1, c: c };
          }
          this.paint(); w.focus({ preventScroll: true });
          return;
        }
        const td = e.target.closest('td[data-c]');
        if (!td) return;
        e.preventDefault();
        if (this.editing) this.commit();
        const r = Number(td.parentNode.dataset.r), c = Number(td.dataset.c);
        if (e.shiftKey) this.act = { r: r, c: c }; else { this.anc = { r: r, c: c }; this.act = { r: r, c: c }; }
        // kolom pilihan: klik sekali (tanpa menyeret) langsung membuka daftar
        this._klikDaftar = !e.shiftKey && this.punyaDaftar(this.cols[c]) && this.editable(r, c) ? { r: r, c: c } : null;
        this.dragging = true;
        this.paint();
        w.focus({ preventScroll: true });
      });
      w.addEventListener('mouseover', e => {
        if (!this.dragging) return;
        const td = e.target.closest('td[data-c]');
        if (!td) return;
        const r = Number(td.parentNode.dataset.r), c = Number(td.dataset.c);
        if (r !== this.act.r || c !== this.act.c) { this.act = { r: r, c: c }; this.paint(); }
      });
      this._up = () => {
        this.dragging = false;
        const k = this._klikDaftar; this._klikDaftar = null;
        if (k && k.r === this.act.r && k.c === this.act.c && k.r === this.anc.r && k.c === this.anc.c && !this.editing) setTimeout(() => this.startEdit(null), 0);
      };
      window.addEventListener('mouseup', this._up);
      w.addEventListener('dblclick', e => { if (e.target.closest('td[data-c]')) this.startEdit(null); });
      w.addEventListener('keydown', e => this.onKey(e));
      // saat tabel bergeser, daftar pilihan ikut pindah (bukan ditutup) — penting di layar laptop
      w.addEventListener('scroll', () => { if (this.popOpen) this.posisiDaftar(); }, { passive: true });
      this._rs = () => { if (this.popOpen) this.posisiDaftar(); };
      window.addEventListener('resize', this._rs);
      window.addEventListener('scroll', this._rs, { passive: true });
      w.addEventListener('paste', e => {
        if (this.editing) return;
        e.preventDefault();
        this.pasteText((e.clipboardData || window.clipboardData).getData('text'));
      });
      // --- kotak teks tersembunyi untuk salin/tempel (kompatibel browser lama) ---
      const clip = this.clip;
      const balik = () => { this.clipMode = null; this.wrap.focus({ preventScroll: true }); };
      clip.addEventListener('paste', e => {
        e.preventDefault();
        const t = (e.clipboardData || window.clipboardData).getData('text');
        balik();
        this.pasteText(t);
      });
      clip.addEventListener('input', () => {
        // cadangan bila event paste tidak membawa data: ambil dari isi kotak
        if (this.clipMode !== 'v' || !clip.value) return;
        const t = clip.value; clip.value = '';
        balik();
        this.pasteText(t);
      });
      clip.addEventListener('copy', e => {
        e.preventDefault();
        e.clipboardData.setData('text/plain', this.selText());
        balik(); UI.toast('Sel disalin', 'ok', 1000);
      });
      clip.addEventListener('cut', e => {
        e.preventDefault();
        e.clipboardData.setData('text/plain', this.selText());
        balik(); this.clearSel();
      });
      clip.addEventListener('keyup', () => { if (document.activeElement === clip) balik(); });
      clip.addEventListener('blur', () => { this.clipMode = null; });
      w.addEventListener('copy', e => { if (this.editing) return; e.preventDefault(); e.clipboardData.setData('text/plain', this.selText()); UI.toast('Sel disalin', 'ok', 1000); });
      w.addEventListener('cut', e => { if (this.editing) return; e.preventDefault(); e.clipboardData.setData('text/plain', this.selText()); this.clearSel(); });
      const ed = this.ed;
      ed.addEventListener('input', () => { if (this.popOpen) this.isiDaftar(ed.value); });
      ed.addEventListener('keydown', e => {
        if (this.popOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); e.stopPropagation(); this.sorot(this.hi + (e.key === 'ArrowDown' ? 1 : -1), true); return; }
        if (this.popOpen && e.key === 'Enter' && this.hi >= 0) { e.preventDefault(); e.stopPropagation(); this.pilih(this.hi, true); return; }
        if (e.key === 'Enter') { e.preventDefault(); this.commit(); this.move(e.shiftKey ? -1 : 1, 0); }
        else if (e.key === 'Tab') { e.preventDefault(); this.commit(); this.move(0, e.shiftKey ? -1 : 1); }
        else if (e.key === 'Escape') { e.preventDefault(); this.cancel(); }
        else if (this.typeMode && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); this.commit(); this.move(e.key === 'ArrowUp' ? -1 : 1, 0); }
        e.stopPropagation();
      });
      ed.addEventListener('blur', () => { if (this.editing) this.commit(true); });
      ed.addEventListener('paste', e => e.stopPropagation());
    }
    destroy() { window.removeEventListener('mouseup', this._up); window.removeEventListener('resize', this._rs); window.removeEventListener('scroll', this._rs); if (this.pop) this.pop.remove(); }
    punyaDaftar(col) { return col.type === 'select' || !!col.suggest; }
    /** Tampilkan daftar pilihan; bila ada ketikan, saring yang cocok. */
    isiDaftar(q) {
      const col = this.cols[this.act.c];
      const all = col.suggest ? normOpts(col.suggest) : this.opts(col, this.rows[this.act.r]);
      const cur = String(this.rows[this.act.r][col.key] == null ? '' : this.rows[this.act.r][col.key]);
      const t = String(q || '').trim().toLowerCase();
      this.popItems = t ? all.filter(o => o.l.toLowerCase().indexOf(t) >= 0 || o.v.toLowerCase() === t) : all;
      if (!this.popItems.length) this.popItems = all;
      this.pop.innerHTML = '<div class="xg-pop-h">' + esc(col.title) + (col.sub ? ' · ' + esc(col.sub) : '') + '</div>' +
        this.popItems.map((o, i) => '<div class="xg-opt' + (o.v === cur ? ' cur' : '') + '" role="option" data-i="' + i + '">' +
          '<span class="xg-opt-l">' + esc(o.l) + (o.d ? ' <small style="color:var(--muted);font-weight:500">— ' + esc(o.d) + '</small>' : '') + '</span>' + (o.v === cur ? '<span class="xg-opt-ok">✓</span>' : '') + '</div>').join('');
      let hi = this.popItems.findIndex(o => o.v === cur);
      if (t || hi < 0) hi = 0;
      this.sorot(hi, true);
    }
    sorot(i, gulir) {
      if (!this.popItems || !this.popItems.length) return;
      this.hi = Math.max(0, Math.min(this.popItems.length - 1, i));
      Array.from(this.pop.querySelectorAll('.xg-opt')).forEach((el, j) => {
        el.classList.toggle('on', j === this.hi);
        if (j === this.hi && gulir) el.scrollIntoView({ block: 'nearest' });
      });
    }
    pilih(i, lanjut) {
      const o = this.popItems && this.popItems[i]; if (!o) return;
      this.ed.value = o.l;
      this.commit();
      if (lanjut) this.move(1, 0);
    }
    bukaDaftar() {
      this.pop.style.display = 'block';
      this.popOpen = true;
      this.isiDaftar(this.typeMode ? this.ed.value : '');
      this.posisiDaftar();
      requestAnimationFrame(() => { if (this.popOpen) this.posisiDaftar(); });
    }
    /** Letakkan daftar tepat di bawah (atau di atas) sel aktif, mengikuti posisi terkini. */
    posisiDaftar() {
      const td = this.td(this.act.r, this.act.c); if (!td) return;
      const col = this.cols[this.act.c];
      const tr = td.getBoundingClientRect();
      // posisikan ulang kotak isian agar tetap menempel di sel
      const xr = this.wrap.getBoundingClientRect();
      this.ed.style.left = (tr.left - xr.left + this.wrap.scrollLeft) + 'px';
      this.ed.style.top = (tr.top - xr.top + this.wrap.scrollTop) + 'px';
      const w = Math.min(Math.max(tr.width, col.popWidth || (col.type === 'select' && col.edWidth ? col.edWidth : 300)), window.innerWidth - 24);
      this.pop.style.width = w + 'px';
      this.pop.style.left = Math.max(12, Math.min(tr.left, window.innerWidth - w - 12)) + 'px';
      const ph = this.pop.offsetHeight, bawah = window.innerHeight - tr.bottom - 8;
      this.pop.style.top = (bawah >= ph || bawah >= tr.top ? tr.bottom + 4 : Math.max(8, tr.top - ph - 4)) + 'px';
    }
    tutupDaftar() { if (this.pop) this.pop.style.display = 'none'; this.popOpen = false; this.hi = -1; }
    onKey(e) {
      if (this.editing) return;
      const k = e.key, ctrl = e.ctrlKey || e.metaKey;
      // Ctrl+V / Ctrl+C / Ctrl+X lewat kotak teks tersembunyi: berfungsi juga di Chrome lama (mis. Chrome 109 Windows 7)
      if (ctrl && !e.altKey && ['v', 'c', 'x'].indexOf(String(k).toLowerCase()) >= 0) {
        const kk = String(k).toLowerCase();
        if (kk !== 'v' && !this.rows.length) return;
        this.clipMode = kk;
        this.clip.value = kk === 'v' ? '' : this.selText();
        this.clip.focus({ preventScroll: true });
        this.clip.select();
        return; // biarkan browser menjalankan tempel/salin bawaan ke kotak tersembunyi
      }
      if (!this.rows.length) return;
      if (ctrl) {
        const kk = k.toLowerCase();
        if (kk === 'z') { e.preventDefault(); this.undo(); }
        else if (kk === 'y') { e.preventDefault(); this.redo(); }
        else if (kk === 'a') { e.preventDefault(); this.anc = { r: 0, c: 0 }; this.act = { r: this.rows.length - 1, c: this.cols.length - 1 }; this.paint(); }
        else if (kk === 'd') { e.preventDefault(); this.fillDown(); }
        return;
      }
      switch (k) {
        case 'ArrowUp': e.preventDefault(); this.move(-1, 0, e.shiftKey); break;
        case 'ArrowDown': e.preventDefault(); this.move(1, 0, e.shiftKey); break;
        case 'ArrowLeft': e.preventDefault(); this.move(0, -1, e.shiftKey); break;
        case 'ArrowRight': e.preventDefault(); this.move(0, 1, e.shiftKey); break;
        case 'Tab': e.preventDefault(); this.move(0, e.shiftKey ? -1 : 1); break;
        case 'Enter': e.preventDefault(); this.move(e.shiftKey ? -1 : 1, 0); break;
        case 'Home': e.preventDefault(); this.move(0, -this.cols.length, e.shiftKey); break;
        case 'End': e.preventDefault(); this.move(0, this.cols.length, e.shiftKey); break;
        case 'PageDown': e.preventDefault(); this.move(10, 0, e.shiftKey); break;
        case 'PageUp': e.preventDefault(); this.move(-10, 0, e.shiftKey); break;
        case 'Delete': case 'Backspace': e.preventDefault(); this.clearSel(); break;
        case 'F2': e.preventDefault(); this.startEdit(null); break;
        default:
          if (k.length === 1 && !e.altKey) { e.preventDefault(); this.startEdit(k); }
      }
    }
    move(dr, dc, extend) {
      const r = Math.max(0, Math.min(this.rows.length - 1, this.act.r + dr));
      const c = Math.max(0, Math.min(this.cols.length - 1, this.act.c + dc));
      this.act = { r: r, c: c };
      if (!extend) this.anc = { r: r, c: c };
      this.paint();
      this.ensureVisible(r, c);
    }
    startEdit(initial) {
      const r = this.act.r, c = this.act.c;
      if (!this.editable(r, c)) {
        if (this.readOnly) UI.toast(this.opt.roMsg || 'Data ini hanya dapat dilihat.', 'warn', 1800);
        else UI.toast('Kolom "' + this.cols[c].title + '" terisi otomatis / tidak dapat diubah.', 'warn', 1800);
        return;
      }
      const col = this.cols[c], td = this.td(r, c);
      this.ensureVisible(r, c);
      const tr = td.getBoundingClientRect(), xr = this.wrap.getBoundingClientRect();
      const ed = this.ed;
      ed.style.left = (tr.left - xr.left + this.wrap.scrollLeft) + 'px';
      ed.style.top = (tr.top - xr.top + this.wrap.scrollTop) + 'px';
      ed.style.width = Math.max(tr.width, col.edWidth || 0) + 'px';
      ed.style.height = tr.height + 'px';
      ed.value = initial != null ? initial : this.disp(r, c);
      ed.style.display = 'block';
      this.editing = true;
      this.typeMode = initial != null;
      ed.focus();
      if (initial == null) ed.select(); else ed.setSelectionRange(ed.value.length, ed.value.length);
      if (this.punyaDaftar(col)) this.bukaDaftar(); else this.tutupDaftar();
    }
    commit(fromBlur) {
      if (!this.editing) return;
      this.editing = false;
      this.ed.style.display = 'none';
      this.tutupDaftar();
      this.setCells([{ r: this.act.r, c: this.act.c, v: this.ed.value }]);
      if (!fromBlur) this.wrap.focus({ preventScroll: true });
    }
    cancel() { this.editing = false; this.ed.style.display = 'none'; this.tutupDaftar(); this.wrap.focus({ preventScroll: true }); }

    setCells(changes) {
      const batch = [];
      changes.forEach(ch => {
        if (ch.r >= this.rows.length || ch.c >= this.cols.length || !this.editable(ch.r, ch.c)) return;
        const col = this.cols[ch.c], row = this.rows[ch.r];
        const nv = this.normalize(col, ch.v, row);
        const ov = row[col.key] == null ? '' : String(row[col.key]);
        if (ov === nv) return;
        row[col.key] = nv;
        batch.push({ r: ch.r, c: ch.c, o: ov, n: nv });
      });
      if (!batch.length) return 0;
      this.undoStack.push(batch); this.redoStack = [];
      this.applied(batch);
      return batch.length;
    }
    applied(batch) {
      this.seq = (this.seq || 0) + 1;
      const rowsTouched = new Set();
      batch.forEach(b => {
        const col = this.cols[b.c];
        const orig = this.orig[b.r];
        const ov = orig ? String(orig[col.key] == null ? '' : orig[col.key]) : null;
        const k = b.r + ':' + b.c;
        if (orig && ov === String(this.rows[b.r][col.key])) this.dirtyCells.delete(k); else this.dirtyCells.add(k);
        rowsTouched.add(b.r);
      });
      rowsTouched.forEach(r => {
        if (this.opt.onRowChange) this.opt.onRowChange(this.rows[r], r);
        for (let c = 0; c < this.cols.length; c++) this.validate(r, c);
        this.updateRow(r);
      });
      this.paint();
      this.onChange(this);
    }
    undo() {
      const b = this.undoStack.pop(); if (!b) return;
      b.forEach(x => { this.rows[x.r][this.cols[x.c].key] = x.o; });
      this.redoStack.push(b);
      this.applied(b.map(x => ({ r: x.r, c: x.c })));
    }
    redo() {
      const b = this.redoStack.pop(); if (!b) return;
      b.forEach(x => { this.rows[x.r][this.cols[x.c].key] = x.n; });
      this.undoStack.push(b);
      this.applied(b.map(x => ({ r: x.r, c: x.c })));
    }
    clearSel() {
      const g = this.range(), ch = [];
      for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) ch.push({ r: r, c: c, v: '' });
      this.setCells(ch);
    }
    selText() {
      const g = this.range(), out = [];
      for (let r = g.r1; r <= g.r2; r++) {
        const line = [];
        for (let c = g.c1; c <= g.c2; c++) { let v = String(this.disp(r, c)); if (/[\t\n"]/.test(v)) v = '"' + v.replace(/"/g, '""') + '"'; line.push(v); }
        out.push(line.join('\t'));
      }
      return out.join('\n');
    }
    pasteText(text) {
      if (this.readOnly) { UI.toast(this.opt.roMsg || 'Data ini hanya dapat dilihat.', 'warn'); return; }
      const data = parseTSV(text);
      if (!data.length) return;
      const g = this.range();
      const ch = [];
      let added = 0, skipped = 0, maxLen = 0;
      if (data.length === 1 && data[0].length === 1 && (g.r2 > g.r1 || g.c2 > g.c1)) {
        for (let r = g.r1; r <= g.r2; r++) for (let c = g.c1; c <= g.c2; c++) ch.push({ r: r, c: c, v: data[0][0] });
        maxLen = g.c2 - g.c1 + 1;
      } else {
        for (let i = 0; i < data.length; i++) {
          const r = g.r1 + i;
          if (r >= this.rows.length) {
            if (this.allowAdd) { this.rows.push(this.opt.newRow ? this.opt.newRow(this.rows.length) : {}); added++; }
            else { if (data[i].some(v => String(v).trim() !== '')) skipped++; continue; }
          }
          maxLen = Math.max(maxLen, data[i].length);
          for (let j = 0; j < data[i].length; j++) { const c = g.c1 + j; if (c >= this.cols.length) break; ch.push({ r: r, c: c, v: data[i][j] }); }
        }
      }
      if (added) { this.renderBody(); }
      const n = this.setCells(ch);
      this.anc = { r: g.r1, c: g.c1 };
      this.act = { r: Math.min(this.rows.length - 1, data.length > 1 || maxLen > 1 ? g.r1 + Math.max(data.length, 1) - 1 : g.r2), c: Math.min(this.cols.length - 1, g.c1 + Math.max(maxLen, 1) - 1) };
      if (data.length === 1 && data[0].length === 1) this.act = { r: g.r2, c: g.c2 };
      this.paint();
      if (added && !n) this.onChange(this);
      const msg = n + ' sel ditempel' + (added ? ', ' + added + ' baris baru' : '') + (skipped ? ', ' + skipped + ' baris diabaikan (melebihi jumlah baris)' : '');
      UI.toast(msg + (this.errorCount() ? ' — periksa sel berwarna merah' : ''), skipped || this.errorCount() ? 'warn' : 'ok', 2600);
      if ((n || added) && this.opt.onPaste) this.opt.onPaste();
    }
    fillDown() {
      const g = this.range();
      if (g.r1 === g.r2) { UI.toast('Pilih beberapa baris (Shift + panah) lalu tekan Ctrl+D.', 'warn'); return; }
      const ch = [];
      for (let c = g.c1; c <= g.c2; c++) {
        const v = this.rows[g.r1][this.cols[c].key];
        for (let r = g.r1 + 1; r <= g.r2; r++) ch.push({ r: r, c: c, v: v });
      }
      this.setCells(ch);
    }
    /** Salin nilai baris pertama ke semua baris untuk kolom tertentu */
    fillFromFirst(keys) {
      if (!this.rows.length) return 0;
      const ch = [];
      keys.forEach(k => {
        const c = this.cols.findIndex(x => x.key === k); if (c < 0) return;
        const v = this.rows[0][k];
        for (let r = 1; r < this.rows.length; r++) ch.push({ r: r, c: c, v: v });
      });
      return this.setCells(ch);
    }
    /** Tandai keadaan 'snap' sebagai sudah tersimpan, tanpa membuang perubahan yang dibuat sesudahnya. */
    rebase(snap) {
      this.orig = snap.map(r => Object.assign({}, r));
      this.dirtyCells = new Set();
      for (let r = 0; r < this.rows.length; r++) for (let c = 0; c < this.cols.length; c++) {
        const k = this.cols[c].key, o = this.orig[r];
        if (!o || String(o[k] == null ? '' : o[k]) !== String(this.rows[r][k] == null ? '' : this.rows[r][k])) { if (this.colEditable(c)) this.dirtyCells.add(r + ':' + c); }
      }
      for (let r = 0; r < this.rows.length; r++) this.updateRow(r);
      this.paint();
      this.onChange(this);
    }
    addRow() {
      this.rows.push(this.opt.newRow ? this.opt.newRow(this.rows.length) : {});
      this.renderBody();
      this.act = { r: this.rows.length - 1, c: this.firstEditable() };
      this.anc = Object.assign({}, this.act);
      this.paint();
      this.ensureVisible(this.act.r, this.act.c);
      this.wrap.focus({ preventScroll: true });
    }
    setCol(key, fn) {
      const c = this.cols.findIndex(x => x.key === key); if (c < 0) return;
      const ch = [];
      for (let r = 0; r < this.rows.length; r++) ch.push({ r: r, c: c, v: fn(this.rows[r], r) });
      return this.setCells(ch);
    }
  }
  Grid.parseTSV = parseTSV;
  window.Grid = Grid;
})();
