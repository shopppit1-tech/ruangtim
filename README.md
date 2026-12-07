
## Pasang sebagai aplikasi (PWA)

Saat situs dibuka lewat HTTPS di browser yang mendukung instalasi, pilih **Pasang app** di layar atau menu browser. Di iPhone/iPad, buka melalui Safari → Bagikan → **Tambahkan ke Layar Utama**. Setelah terpasang, Ruang Tim terbuka dalam tampilan `standalone`; service worker menyimpan shell/aset aplikasi untuk membuka antarmuka lebih cepat dan memperbarui build otomatis. Login, chat, dan Firestore memerlukan jaringan; PWA ini bukan salinan data offline penuh. Pastikan ikon `public/icons/icon-192.png` dan `icon-512.png` serta `manifest.webmanifest` yang dihasilkan Vite PWA plugin ikut dipaketkan.
