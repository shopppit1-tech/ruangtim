# Rencana Implementasi — Ruang Tim Web

## Tujuan dan cakupan
Membangun padanan web responsif untuk aplikasi Android Ruang-tim dengan login Google melalui Firebase Auth dan sinkronisasi langsung ke Cloud Firestore yang sama: Firebase Project ID `gen-lang-client-0671663296`, Firestore Database ID `ai-studio-android-timkerja-6d412130-4133-44d1-b8fb-972596244da9`. Mengikuti koleksi dan kontrak data dari `firebase-blueprint.json` serta aturan Firestore yang disediakan repo Android. Tidak mengubah data Android yang sudah ada. Konfigurasi web Firebase yang belum ada (API key dan Web App ID) disediakan sebagai environment placeholders; tidak memalsukan sesi atau data.

## Perilaku produk
- Login Google dan profil Firebase Auth; profil privat dibaca/ditulis hanya di `/users/{uid}`. Pilihan tim aktif disimpan di profil akun masing-masing.
- Buat ruang tim, bergabung menggunakan kode, melihat/beralih ruang tim, mengelola roster, peran dan sasaran karyawan sesuai hak pemilik.
- Chat tim real-time, perintah kerja prioritas normal/mendesak, status siap/selesai, catatan laporan dan ringkasan progres.
- Semua operasi mengikuti koleksi/field serta batas validasi di skema Android. Data profil tiap akun terpisah menurut UID; isi ruang kerja (pesan, perintah dan progres) sengaja dibagikan hanya kepada anggota tim yang berwenang, bukan dicampur ke histori privat akun lain.
- Pemberitahuan aktivitas ditampilkan di aplikasi selama sesi aktif; tidak mengklaim push notification native tanpa konfigurasi browser tambahan.

## Pendekatan teknis
- React + TypeScript + Vite; Firebase JS SDK di browser untuk Google Auth dan Firestore real-time. Firebase client config dibaca dari `VITE_FIREBASE_*`, database ID menggunakan nilai proyek yang sudah diberikan.
- Google sign-in memakai Firebase Auth popup dengan penanganan kegagalan dan instruksi untuk authorized domains / fallback yang sesuai. Pengguna yang belum terautentikasi tidak dapat membaca/menulis data.
- Lapisan `src/lib/firebase.ts` menginisialisasi Firebase, `src/lib/team-repository.ts` membungkus operasi Firestore agar konsisten dengan Android, `src/types/` memuat model domain, dan hooks/context mengelola sesi serta snapshot real-time.
- Repository publik tidak memuat token, kredensial server, maupun Firebase API key/app ID yang belum diberikan. README menjelaskan pendaftaran Web App di Firebase Console, pengisian env, pengaktifan Google provider dan authorized domains. Salinan security rules Android disertakan sebagai referensi, bukan dideploy otomatis.
- Struktur utama: `src/components/` komponen UI; `src/features/auth`, `src/features/team`, `src/features/chat`, `src/features/tasks` alur domain; `src/lib/` adapter Firebase; `public/manus-routes.json` route manifest; root `README.md`, `.env.example`, `firestore.rules`, dan konfigurasi build.

## Arah desain
Tiga arah yang dipertimbangkan (probabilitas ekor rendah sesuai brief tanpa arahan visual eksplisit): **Papan Komando Hangat** 0,06 — operasional, terracotta, kartu tugas tegas; **Ruang Fokus Hutan** 0,04 — hijau teduh dan bidang lapang; **Sinyal Malam** 0,03 — dark mode biru tinta dengan aksen kuning. Dipilih: **Papan Komando Hangat**, karena status dan prioritas tugas perlu cepat terbaca serta ramah bagi tim lintas perangkat.

- **Design Movement:** workspace editorial kontemporer; terasa seperti papan operasi harian, bukan panel admin generik.
- **Core Principles:** hierarki tugas lebih kuat daripada dekorasi; chat mudah dipindai; peran/status selalu eksplisit; nyaman dipakai dari layar ponsel sampai desktop.
- **Color Philosophy:** latar gading hangat menjaga fokus lama, tinta gelap memberi kontras, terracotta menjadi warna brand dan urgensi, hijau/indigo dibatasi untuk status selesai/siap.
- **Layout Paradigm:** desktop memakai rail navigasi kiri dan kolom konten yang dominan; pada ponsel rail menjadi tab bawah dan header tim tetap ringkas.
- **Signature Elements:** mark wordmark berbentuk dua ruang yang saling terkunci; strip aksen untuk perintah prioritas; label status kapsul dengan ikon dan hitungan progres.
- **Interaction Philosophy:** aksi kerja utama dekat dengan konteksnya; konfirmasi jelas dan tidak memindahkan pengguna dari percakapan; keadaan loading/kosong/error selalu dijelaskan.
- **Animation:** transisi 150–220 ms untuk tab, dialog, dan indikator status; tidak menganimasikan seluruh feed; hormati `prefers-reduced-motion`.
- **Typography System:** Plus Jakarta Sans untuk UI, bobot 400/500 untuk isi, 600 untuk judul, 700 hanya untuk nama/aksi utama; ukuran responsif dengan line-height lapang.
- **Brand Essence:** ruang kerja real-time untuk pemilik dan karyawan yang menyatukan chat, perintah, dan progres di tempat yang sama; **jelas, sigap, bersahabat**.
- **Brand Voice:** singkat, langsung, suportif. Contoh: “Tugas baru untuk tim” dan “Semua anggota sudah tahu langkah berikutnya.”
- **Wordmark & Logo:** SVG buatan sendiri berupa dua panel sudut membulat yang bertemu membentuk huruf R/ruang percakapan, plus wordmark “Ruang Tim”.
- **Signature Brand Color:** terracotta `#B94E35`.

## Keputusan/ketergantungan yang diketahui
Source Android tidak menyertakan Firebase Web App config. Untuk menjalankan Google Auth pada origin web, pemilik perlu mendaftarkan Web App di Firebase Console, mengisi API key/app ID pada `.env`, mengaktifkan provider Google, serta mengizinkan domain preview/publik. README akan menerangkan langkah ini; seluruh identifier project/database non-secret yang diberikan dapat dipakai, sedangkan nilai yang hilang tetap placeholder.

## Tambahan setelah permintaan PWA
Aplikasi juga disiapkan sebagai PWA yang dapat dipasang dari browser: manifest milik aplikasi, ikon 192/512 px, service worker auto-update dengan cache application shell, dan tombol instal yang menangani prompt browser serta petunjuk Add to Home Screen iOS. Mode manifest proyek diatur `application_owned` supaya manifest aplikasi tetap menjadi sumber utama. Penggunaan Firestore/auth tetap memerlukan koneksi dan tidak dijanjikan offline penuh; service worker meng-cache shell/build assets saja.
