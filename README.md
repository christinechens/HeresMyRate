# Rate Card Calculator

A guided quiz that calculates fair rate cards for Indonesian content creators on Instagram and TikTok.

## Cara Menjalankan (How to Run)

### 1. Prerequisites
Pastikan Node.js (v18+) sudah terinstall di komputermu.
- Cek dengan: `node --version`
- Kalau belum, download di: https://nodejs.org

### 2. Install Dependencies
Buka terminal di folder ini, lalu jalankan:

```bash
npm install
```

Tunggu sampai selesai (sekitar 30 detik - 2 menit).

### 3. Jalankan App
```bash
npm run dev
```

Browser akan otomatis terbuka di `http://localhost:5173`.

### 4. Stop Server
Tekan `Ctrl + C` di terminal untuk menghentikan server.

---

## Build untuk Production
Kalau mau deploy:

```bash
npm run build
```

Output ada di folder `dist/` — bisa langsung di-upload ke Vercel, Netlify, GitHub Pages, dll.

---

## Struktur Folder
```
rate-card-app/
├── index.html          # HTML entry
├── package.json        # Dependencies
├── vite.config.js      # Vite config
└── src/
    ├── main.jsx        # React entry point
    └── App.jsx         # Main app (semua logic ada di sini)
```

---

## Fitur
- ✅ Guided quiz 7 langkah
- ✅ Auto-calculate Engagement Rate
- ✅ Niche multipliers
- ✅ Add-on modifiers (exclusivity, usage rights, dll)
- ✅ ROI justification untuk negosiasi
- ✅ Industry benchmark comparison
- ✅ PDF export (via browser print → Save as PDF)
- ✅ Donation section (QRIS placeholder)

---

## Edit & Customize
Semua kode utama ada di `src/App.jsx`. Edit file itu untuk:
- Ganti QRIS placeholder image dengan QRIS asli kamu (cari `QRIS_PLACEHOLDER`)
- Ubah CPM rates per platform (cari `BASE_CPM`)
- Tambah/edit niche atau add-on (cari `NICHES` atau `ADDONS`)
- Ubah benchmark industri (cari `benchmarks`)
