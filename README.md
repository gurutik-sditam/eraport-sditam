# e-Raport SDIT Al-Multazam

Frontend aplikasi e-Raport Kurikulum Merdeka (HTML/CSS/JS murni) untuk GitHub Pages.
Backend: Google Apps Script (`Kode.gs`, tidak disertakan di repo ini) + Google Sheets.

- Konfigurasi: isi `GAS_URL` di `js/config.js` dengan URL Web App `/exec`.
- Panduan lengkap: lihat `PANDUAN-INSTALASI.md`.

Struktur:
```
index.html
css/style.css
img/            logo sekolah & Tut Wuri
js/config.js    ← URL backend
js/ui.js        ikon, toast, modal
js/api.js       fetch ke Apps Script
js/grid.js      tabel tempel-Excel
js/app.js       login, layout, router
js/pages-*.js   halaman
```
