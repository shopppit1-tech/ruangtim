# Ruang Tim Web

Aplikasi web Ruang Tim berbasis React, TypeScript, Vite, dan Firebase Web SDK, mengikuti skema Firestore dari aplikasi Android. Fitur: login Google, buat/gabung ruang dengan kode, ringkasan, chat/perintah, status penyelesaian tugas, daftar anggota, dan PWA.

## Menyiapkan Firebase

Project dan database sumber: `gen-lang-client-0671663296` dan `ai-studio-android-timkerja-6d412130-4133-44d1-b8fb-972596244da9`. Repo Android menyimpan `firestore.rules`, schema, dan database ID, tetapi tidak menyimpan `apiKey`/`appId` Firebase Web. Gunakan konfigurasi Web App yang sudah terdaftar di Firebase Console (Project settings → General → Your apps → Web App `ai-studio-applet-webapp` → SDK setup/configuration); jangan gunakan App ID Android sebagai App ID Web.

1. Salin `.env.example` menjadi `.env.local`.
2. Isi `VITE_FIREBASE_API_KEY` dan `VITE_FIREBASE_APP_ID` dari SDK config Web App. Nilai `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_AUTH_DOMAIN`, dan `VITE_FIRESTORE_DATABASE_ID` harus menunjuk ke project/database di atas.
3. Firebase Console → Authentication → Sign-in method: aktifkan Google dan pilih email dukungan yang benar.
4. Authentication → Settings → Authorized domains: tambahkan `localhost` untuk lokal, domain Preview yang dipakai, serta domain hosting yang digunakan.
5. Firestore → pilih database bernama `ai-studio-android-timkerja-6d412130-4133-44d1-b8fb-972596244da9`. Tinjau dan pasang `firestore.rules` pada database tersebut. Jangan mengganti rules database lain. Aturan membatasi roster berdasarkan keanggotaan; email hanya disimpan pada dokumen profil privat pemilik akun.

File `.env.local` diabaikan Git. Jangan commit `.env`, token, service-account key, atau data anggota.

## Jalankan

```sh
pnpm install
pnpm dev
```

Build pemeriksaan:

```sh
pnpm build
```

## Kode undangan dan migrasi Android

Kode baru dibuat acak 60-bit (awalan `TK` + 12 karakter). Aplikasi web tidak lagi membuat undangan global `UTAMA` dan menolak kode itu. Rules yang disediakan juga menolak pembacaan/join melalui `UTAMA`; alias tetap dapat ditulis oleh klien Android lama saat membuat tim, tetapi tidak memberikan akses. Anggota baru sebaiknya memakai `joinCode` unik yang tampil pada halaman Anggota. Klien Android lama yang biasanya masuk dengan satu ketukan dapat memakai opsi alternatif dan memasukkan kode unik tersebut. Terapkan rules pada database bersama hanya setelah memeriksa perilaku klien lama dan database target.

## PWA

Saat situs dibuka lewat HTTPS di browser yang mendukung instalasi, pilih **Pasang app** di layar atau menu browser. Di iPhone/iPad, buka melalui Safari → Bagikan → **Tambahkan ke Layar Utama**. Setelah terpasang, Ruang Tim terbuka dalam tampilan `standalone`; service worker menyimpan shell/aset aplikasi untuk membuka antarmuka lebih cepat dan memperbarui build otomatis. Login, chat, dan Firestore memerlukan jaringan; PWA ini bukan salinan data offline penuh. Ikon sumber ada di `public/icons/`; manifest dihasilkan oleh Vite PWA plugin.
