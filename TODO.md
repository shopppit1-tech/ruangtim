# TODO — Ruang Tim Web

## Login Google dan profil akun privat
- [ ] Pengguna masuk/keluar menggunakan Firebase Authentication dengan provider Google; aplikasi menampilkan sesi hanya setelah Firebase mengonfirmasi pengguna dan tidak memakai akun/demo palsu.
- [ ] Profil menggunakan dokumen `/users/{uid}` sesuai skema Android (`userId`, `displayName`, `email`, `photoUrl`, `activeTeamId`, `createdAt`, `updatedAt`); hanya akun dengan UID yang sama yang dapat membaca/mengubah profil dan pilihan tim aktifnya.
- [ ] Aplikasi memakai project Firebase `gen-lang-client-0671663296` dan Firestore database `ai-studio-android-timkerja-6d412130-4133-44d1-b8fb-972596244da9`; konfigurasi Web yang belum tersedia dibaca dari environment, bukan dikarang atau ditanam sebagai rahasia.

## Ruang kerja tim dan undangan
- [ ] Pengguna dapat membuat tim dengan nama 2–60 karakter, target anggota 1–100 (default 10), pemilik sebagai anggota pertama/role `BOSS`, serta kode undangan 4–16 karakter A–Z/angka.
- [ ] Pengguna dapat mencari dan bergabung melalui koleksi `teamInvites/{joinCode}`, menjadi `EMPLOYEE`, memperbarui `memberUids`/dokumen anggota dan `activeTeamId`, serta beralih di antara tim tempat akunnya menjadi anggota.
- [ ] Profil anggota yang ditampilkan dalam tim tidak mengekspos email; kapasitas tim mengikuti aturan Firestore yang sudah ada (maksimum 50 UID).
- [ ] Pemilik dapat mengubah nama/sasaran tim dan mengelola roster/peran sesuai izin; anggota hanya dapat memperbarui profilnya sendiri atau keluar sesuai rules.

## Chat tim real-time dan perintah kerja
- [ ] Chat disimpan pada `/teams/{teamId}/messages` dan tampil real-time untuk anggota tim; pesan dibatasi 1–1500 karakter, menampilkan pengirim/waktu, dan dapat mengutip balasan.
- [ ] Pemilik dapat mengirim perintah bertipe `COMMAND` dengan prioritas `NORMAL` atau `URGENT`; penerima melihat konteks perintah dan indikator prioritas.
- [ ] Anggota dapat menyatakan `READY` dan melaporkan `DONE`; setiap respons menggunakan ID `{commandId}_{uid}` di `/teams/{teamId}/taskResponses`, menyimpan nama/status/waktu dan catatan selesai maksimal 1000 karakter, serta menerbitkan pesan `STATUS_UPDATE` yang merujuk perintah.
- [ ] Ringkasan progres menunjukkan jumlah siap dan selesai dibanding target, serta daftar respons per anggota; tindakan mengikuti hak/aturan tim dan tidak merusak dokumen Android yang sudah ada.

## Antarmuka, bantuan konfigurasi dan repository
- [ ] UI Bahasa Indonesia responsif untuk desktop dan ponsel, dengan tab ruang kerja/chat/tugas/anggota yang jelas, state loading/kosong/error, dan pemberitahuan aktivitas di dalam aplikasi tanpa mengklaim push native.
- [ ] README menerangkan mendaftarkan Firebase Web App di project yang sama, mengisi `VITE_FIREBASE_API_KEY` dan `VITE_FIREBASE_APP_ID` serta nilai project/database, mengaktifkan Google provider, dan menambahkan domain Preview/publik ke Authorized domains.
- [ ] `.env.example` hanya berisi placeholder dan ID non-secret yang memang diberikan; `.env*` lokal, token, kredensial server, dan data pengguna tidak masuk repo publik.
- [ ] Source, aturan Firestore yang disertakan sebagai referensi dan manifest route web terstruktur; aplikasi dapat dipasang/dibangun dan preview server menyajikan route manifest valid.
- [ ] Setelah isi siap, repository `shopppit1-tech/ruangtim` dibuat/diisi sebagai repo publik sesuai otorisasi pengguna; laporkan bila alur platform atau izin GitHub membutuhkan tindakan pemilik.

## Progressive Web App
- [ ] Aplikasi memiliki manifest installable dengan nama Ruang Tim, `display: standalone`, tema terracotta, ikon PNG 192×192 dan 512×512, serta service worker yang meng-cache shell/aset aplikasi dan memperbarui versi dengan aman.
- [ ] UI menyediakan prompt instal saat browser mendukungnya dan petunjuk iOS Add to Home Screen; mode manifest Webdev memakai `application_owned` agar manifest aplikasi menjadi sumber utama. Instalasi tidak mengklaim data Firestore bisa dipakai penuh saat offline.
