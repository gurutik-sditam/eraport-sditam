# 📋 Panduan Instalasi — e-Raport SDIT Al-Multazam

Aplikasi ini terdiri dari **2 bagian**:

| Bagian | Berkas | Tempat |
|---|---|---|
| **Backend** (otak + database) | `Kode.gs` | Google Apps Script (akun Google sekolah) |
| **Frontend** (tampilan) | isi ZIP `e-raport-sdit` | GitHub Pages |

> Gunakan **akun Google sekolah** (misalnya sdit.almultazam.kng@gmail.com). Spreadsheet database, logo, TTD, stempel, dan PDF rapor akan tersimpan di Google Drive akun tersebut.

---

## TAHAP A — Backend (Google Apps Script)

1. Buka **https://script.google.com** → klik **Proyek baru**.
2. Ganti nama proyek (kiri atas) menjadi `e-Raport Backend`.
3. Klik ikon roda gigi **Setelan proyek**:
   - Ubah **Zona waktu** ke `(GMT+07:00) Jakarta`.
4. Kembali ke **Editor**. Hapus semua isi `Code.gs`, lalu **tempel seluruh isi `Kode.gs`**. Tekan **Ctrl+S**.
5. Jalankan setup **SEKALI SAJA**:
   - Pilih fungsi **`setupAppEnvironment`** di dropdown atas → klik **▶ Jalankan**.
   - Muncul jendela izin → **Tinjau izin** → pilih akun sekolah → **Lanjutan** → **Buka e-Raport Backend (tidak aman)** → **Izinkan**.
     *(Peringatan "tidak aman" muncul karena skrip buatan sendiri. Ini normal.)*
   - Tunggu sampai **Log eksekusi** menampilkan `✅ Setup selesai!`.
6. Cek Google Drive: ada folder **e-Raport SDIT Al-Multazam** berisi spreadsheet *Database*, folder *Aset*, *PDF Rapor*, *Backup*.
   - Semua akun (`admin`, `walas1a` … `walas6d`) memakai sandi **123456**. Sandi terlihat dan bisa diubah langsung di kolom **sandi** pada sheet **Pengguna**, atau lewat menu **Akun Pengguna**.
7. **Deploy sebagai Web App**:
   - Klik **Terapkan → Deployment baru** → ikon roda gigi → **Aplikasi web**.
   - **Jalankan sebagai:** `Saya`
   - **Yang memiliki akses:** `Siapa saja` (keamanan dijaga oleh login aplikasi sendiri)
   - Klik **Terapkan** → **salin URL** yang berakhiran **`/exec`**.
8. Uji: buka URL `/exec` itu di browser. Harus muncul teks seperti `{"success":true,"app":"e-Raport SDIT Al-Multazam",...}`.

> ⚠️ **Jangan** menjalankan `setupAppEnvironment` dua kali. Bila terlanjur, fungsi itu akan menolak sendiri dan tidak membuat data ganda.

---

## TAHAP B — Frontend (GitHub Pages)

1. Ekstrak ZIP **`e-raport-sdit.zip`**. Hasilnya folder `e-raport-sdit` berisi:
   ```
   e-raport-sdit/
   ├── index.html          ← harus terlihat paling atas
   ├── README.md
   ├── PANDUAN-INSTALASI.md
   ├── css/style.css
   ├── img/ (logo sekolah & Tut Wuri)
   └── js/ (config.js, app.js, grid.js, …)
   ```
2. Buka **`js/config.js`** dengan Notepad. Ganti alamat `GAS_URL` dengan URL `/exec` dari Tahap A langkah 7:
   ```js
   GAS_URL: 'https://script.google.com/macros/s/AKfy....../exec',
   ```
   Simpan.
3. Upload ke GitHub **lewat terminal** (jangan lewat tombol *Upload files* di web GitHub karena struktur folder `css/` dan `js/` bisa hilang).
   - **Folder yang di-`git init` adalah folder `e-raport-sdit` itu sendiri**, yaitu folder yang langsung berisi `index.html`. Jangan folder di atasnya.
   - Urutan perintah (dijalankan di dalam folder `e-raport-sdit`):
     ```bash
     git init
     git add .
     git commit -m "Upload pertama e-Raport"
     git branch -M main
     git remote add origin https://github.com/USERNAME/e-raport-sdit.git
     git push -u origin main
     ```
     Password saat push = **Personal Access Token** GitHub, bukan password akun.
4. Di GitHub: **Settings → Pages** → Source **Deploy from a branch** → Branch **main** / **(root)** → **Save**. Centang **Enforce HTTPS**.
5. Tunggu 1–2 menit, lalu buka `https://USERNAME.github.io/e-raport-sdit/`.

Bila butuh pendampingan langkah demi langkah (instal Git, membuat token, error saat push), minta panduan **deploy GitHub Pages** di percakapan dan kirim screenshot terminalnya.

---

## TAHAP C — Pengaturan Awal (oleh Admin)

Login sebagai **`admin`** dengan sandi **123456**.

1. **Profil Sekolah**: periksa identitas, nama & NIP kepala sekolah, serta rumus nilai akhir. Defaultnya rata-rata semua isian, sama seperti Excel.
2. **Tahun Ajaran**: isi **Tanggal rapor** dan **Tanggal identitas siswa** untuk semester aktif, lalu **Simpan tanggal**.
3. **Logo, TTD & Stempel**:
   - Klik **Pakai logo bawaan** untuk logo sekolah dan Tut Wuri.
   - Unggah **TTD kepala sekolah**, **stempel**, dan **TTD tiap wali kelas**. Sebaiknya PNG berlatar transparan: foto tanda tangan di kertas putih, lalu hapus latarnya, misalnya dengan remove.bg.
   - **Font nama sekolah (Renfrew)**: klik **Pilih berkas font**, ambil berkas Renfrew dari `C:\Windows\Fonts` (salin dulu ke Desktop bila tidak bisa dipilih langsung).
4. **Akun Pengguna**:
   - Ubah kolom **Nama lengkap** wali kelas, yang awalnya berisi "Wali Kelas 1 Abu Bakar…", menjadi nama asli bergelar. Isi juga **NIP**.
   - Kolom **Koorlev**: isi angka level (1–6) untuk wali kelas yang menjadi koordinator level. Bawaannya, wali kelas pertama di tiap level (`walas1a`, `walas2a`, …) sudah ditandai sebagai koorlev. Ubah bila perlu.
   - Kolom **Sandi** bisa diganti per akun. Tombol **Reset sandi** mengembalikan sandi ke 123456.
5. **Kelas & Wali Kelas**: ganti nama kelas bila perlu, lalu cek pasangan kelas–wali kelas.
6. (Opsional) **Range Nilai**, **Master Ekskul** (deskripsi A/B/C), **Bank Kalimat** (kalimat catatan otomatis).

### Untuk Koordinator Level (Koorlev)
1. **Mapel Level**: atur mapel Aktif `Y/N` dan **nama tampil**. Bawaannya: IPAS & TIK mati di kelas 1–2, Seni Tari & Teater mati, kelas 3–4 bernama "TIK", dan kelas 5–6 "TIK & KKA".
2. **TP / KD**: pilih mapel, lalu tempel TP dari Excel (kolom *Lingkup Materi / Deskripsi Bab*).
3. **Tema & Dimensi**: isi tema dan klik **2 kartu dimensi**.
4. **Ekstrakurikuler**: tambah/ubah daftar ekskul beserta **satu deskripsi** per ekskul, dan nyalakan/matikan ekskul untuk level. Bawaannya, ekskul mati untuk kelas 1–3.

### Untuk Wali Kelas
Wali kelas juga bisa membuka **Pengaturan Level → TP / KD** dan **Tema & Dimensi** (khusus level kelasnya) dan **Pengaturan Level → Ekstrakurikuler** (hanya kolom deskripsi). Sebelum menyimpan, aplikasi menampilkan peringatan karena perubahan berlaku untuk semua kelas di level itu, dan untuk deskripsi ekskul berlaku untuk seluruh sekolah.

**Data Siswa** → **Input Nilai** (per mapel) → **Kokurikuler** → **Ekskul** → **Kesehatan & Kehadiran** → **Prestasi** → **Catatan** → **Cetak & PDF** → **Kunci rapor** → **Buat PDF**.

**Cara tempel dari Excel:** blok sel di Excel → **Ctrl+C** → klik sel awal di tabel website → **Ctrl+V** → klik **Simpan** (atau **Ctrl+S**).

---

## Memperbarui Aplikasi

### Update versi ini (sandi terlihat, font sampul, ekskul 1 deskripsi)
Bila aplikasi **sudah terpasang** sebelumnya:
1. Apps Script: hapus isi lama, tempel **Kode.gs** baru, lalu **Ctrl+S**.
2. Pilih fungsi **`migrasiSandiManual`** → **▶ Jalankan** (sekali saja). Semua akun menjadi sandi **123456**, kolom **sandi** muncul di sheet Pengguna, dan sheet *SandiAwal* dihapus.
3. **Terapkan → Kelola deployment** → pensil → **Versi baru** → **Terapkan**.
4. Frontend: timpa isi folder `e-raport-sdit` dengan isi ZIP baru. **Jangan hapus folder `.git` dan jangan timpa `js/config.js`** (URL backend Anda ada di sana). Lalu jalankan perintah `git add .`, `git commit`, dan `git push` di bawah.

- **Backend berubah**: tempel `Kode.gs` baru → **Terapkan → Kelola deployment** → ikon pensil → **Versi: Versi baru** → **Terapkan**. URL `/exec` **tetap sama**.
- **Frontend berubah**: dari folder `e-raport-sdit` jalankan
  ```bash
  git add .
  git commit -m "Update"
  git push
  ```
  Lalu tekan **Ctrl+Shift+R** di browser.

---

## Pertanyaan Umum & Masalah

| Gejala | Penyebab & solusi |
|---|---|
| "GAS_URL belum diisi" | Isi `js/config.js` dengan URL `/exec`, lalu push ulang. |
| "Respons server tidak valid" | Web App belum di-deploy dengan akses **Siapa saja**, atau URL yang dipakai bukan `/exec`. |
| "Aplikasi belum di-setup" | `setupAppEnvironment` belum dijalankan. |
| Perubahan di spreadsheet (diedit manual) tidak langsung tampil | Ada cache ±15 menit. Sebaiknya ubah data lewat aplikasi. |
| Footer pink tidak berwarna saat dicetak | Di dialog cetak buka **Setelan lainnya** → centang **Grafis latar belakang**. |
| Ukuran halaman PDF dari server tidak pas A4 | Gunakan **Pratinjau dengan TTD & stempel digital** (muncul setelah rapor dikunci) → **Cetak (A4)** → tujuan **Simpan sebagai PDF**. |
| Guru lupa sandi | Lihat kolom **sandi** di sheet Pengguna, atau Admin → **Akun Pengguna** → **Reset sandi** (kembali ke 123456). |
| Akun terkunci "terlalu banyak percobaan" | Tunggu 10 menit, atau admin melakukan reset sandi. |
| Ganti semester / tahun | Admin → **Tahun Ajaran** → **Semester / tahun baru**. Semester 2: pilih rombel *Sama*. Tahun baru: pilih *Naik kelas* (kelas 6 otomatis lulus). Data lama tetap ada sebagai arsip. |

**Cadangan otomatis:** setiap hari pukul 01.00 spreadsheet disalin ke folder *Backup*. Sistem menyimpan 14 salinan terakhir.
