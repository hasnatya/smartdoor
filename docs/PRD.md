# PRD SmartDoor — Web Node.js dan RFID

Versi 1.0, 22 Oktober 2026. Pemilik proyek: Rico Firmansyah, NIM 24051204173.
Folder aktif: `C:\1.ace.worktrees\iot\smartdoor-web`.

## Tujuan

Mengelola kartu RFID dan akun pemilik, memeriksa izin akses ESP32, menyimpan log akses, serta menampilkan status prototipe pintu. Web mengikuti desain [SmartDoor di Figma](https://www.figma.com/design/e5MeMMQUOY1z8fcqdkntgb/Untitled?node-id=12-2).

## Lingkup dan peran

Admin dapat login, menambah kartu lewat pembaca RC522 atau UID manual, mengubah nama/pemilik, memblokir dan mengaktifkan kartu, membuat akun pengguna, membaca seluruh log, serta mengatur koneksi MQTT server.

User dapat login, melihat kartu yang terhubung ke akunnya dan membaca log yang tercatat atas kepemilikannya. Server membatasi akses ini, bukan hanya menyembunyikan menu pada browser. Alih kepemilikan kartu tidak memberikan akses ke log pemilik sebelumnya.

Tidak ada kontrol membuka servo dari web. Simulasi scan hanya memeriksa database dan mencatat log bertanda `simulation`.

## Arsitektur

Browser → HTTP Node.js → SQLite lokal. Node.js ↔ broker MQTT ↔ ESP32. ESP32 mengendalikan RC522, OLED, SG90, buzzer dan microswitch. Firmware dan skrip broker berada dalam folder proyek baru.

- Node.js 24+, HTTP dan SQLite bawaan Node; mqtt.js untuk komunikasi broker.
- Antarmuka HTML, CSS dan JavaScript; tidak memerlukan proses build frontend.
- HTTP lokal default `127.0.0.1:3001`; MQTT mengikuti `.env` yang disalin dari proyek lama.
- Aset ikon, ilustrasi dan font disimpan lokal. Tidak ada URL aset Figma sementara dalam frontend.
- Browser memperbarui ringkasan setiap 2 detik selama tab terlihat. Saat formulir digunakan, isian tidak ditimpa oleh polling.

## Halaman dan acuan Figma

| Halaman | Node desain | Perilaku |
|---|---|---|
| Login bersama | 149:1304 | Username, password, tampil/sembunyikan password, ingat username |
| Dashboard admin | 149:1369 | Total kartu, aktif/blokir, statistik hari ini, akses terbaru, komponen |
| Manajemen RFID | 149:1554 | Cari nama/UID, filter status, paginasi, edit, blokir/aktifkan |
| Riwayat admin | 149:1742 | Filter tanggal/hasil, paginasi, sumber ESP32/simulasi |
| Tambah pengguna | 149:2161 | Nama, akun opsional, tempel kartu dan konfirmasi; UID manual tersedia terpisah |
| Pengaturan perangkat | 149:1970 | MQTT broker/port/prefix/TLS, nama perangkat, heartbeat dan status |
| Dashboard user | 15:675 | Kartu pribadi, ringkasan, status pintu, aktivitas pribadi |
| Riwayat pribadi | 15:281 | Hanya log milik akun, filter tanggal/hasil |
| Ponsel | 149:996 dan varian iPhone | Kartu metrik dua kolom, daftar aktivitas, navigasi bawah |

Warna dasar `#ABE0FF`, panel putih, aksen `#2569D9`/`#42ACFB`, teks `#172E4D`, font Poppins. Nama, tanggal, jumlah kartu dan log berasal dari data aktual, bukan angka contoh Figma.

Penyesuaian operasional: status offline ditulis belum diketahui, bukan terkunci; status servo menunjukkan perintah, bukan hasil sensor kait. Wi-Fi pada firmware belum mendukung provisioning dari web sehingga kolomnya informatif. Ukuran OLED mengikuti perangkat fisik; web tidak mengunci label ke ukuran contoh desain.

## Data dan migrasi

Database aktif: `data/door.db`. Proses migrasi memakai SQLite backup dari `../door.db`, lalu menambah kolom tanpa menghapus baris. Saat migrasi ditemukan 0 kartu dan 1 catatan; data contoh browser tidak masuk database aktif.

| Tabel | Data |
|---|---|
| users | id, username unik, nama, hash password scrypt, role admin/user |
| cards | UID unik, nama, status aktif, user_id opsional, tanggal daftar |
| history | UID, nama saat kejadian, hasil, waktu WIB, sumber, event_id unik, alasan, user_id saat kejadian |
| settings | Konfigurasi koneksi MQTT server, nama perangkat |

Kartu lama yang tidak punya tanggal daftar tetap menampilkan tanggal belum tercatat. Log lama tanpa identitas akun tetap dapat dibaca admin; server tidak menebak pemilik historis. Riwayat disimpan saat kartu diblokir atau namanya diubah. Tidak tersedia penghapusan log dari UI.

Database lama tetap sebagai cadangan dan tidak dipakai bersama oleh dua backend. Untuk melanjutkan dari data lama yang berubah setelah migrasi, hentikan kedua server dan lakukan backup/migrasi lagi; jangan menimpa database baru yang sudah memiliki data tanpa membuat cadangan.

## Kontrak MQTT dan hardware

Prefix default `smartdoor/door1`; harus sama dengan firmware dan ACL broker.

| Topik | Arah | Isi dan aturan |
|---|---|---|
| access/request | ESP32 → Node | id dan uid; lookup kartu terdaftar dan aktif |
| access/decision | Node → ESP32 | id, uid, allowed, name; non-retained |
| access/event | ESP32 → Node | Hasil akses final; log hanya di sini, id unik mencegah duplikat |
| state | ESP32 → Node | door_closed, locked, alarm, reader_ready, oled_ready |
| availability | ESP32 → Node | online false membatalkan status langsung |
| enroll/command | Node → ESP32 | action start/cancel, id, ttl 60 detik |
| enroll/event | ESP32 → Node | id yang cocok dan UID captured; belum langsung tersimpan sampai admin konfirmasi |

Semua pesan retained diabaikan. UID valid terdiri dari 4, 7 atau 10 byte heksadesimal. Heartbeat lebih dari 16 detik dianggap offline. Pendaftaran membutuhkan heartbeat aktif, pintu tertutup, perintah kunci aktif dan tanpa alarm. Pendaftaran maksimal 60 detik, tidak membuka servo.

Log memakai waktu penerimaan server dalam WIB. Firmware belum menyimpan antrean audit permanen, sehingga putus koneksi dapat menyebabkan kejadian tidak sampai server. Alarm terbuka 5 menit, debounce 50 ms, penguncian ulang 500 ms dan batas keputusan 3 detik mengikuti firmware lama.

Jalankan satu backend whitelist saja untuk setiap prefix MQTT. Menjalankan server Python lama dan Node baru bersamaan dapat menghasilkan keputusan ganda, termasuk keputusan dari whitelist lama yang tidak mengenal blokir kartu.

## API

| Endpoint | Akses | Fungsi |
|---|---|---|
| POST /api/login, /api/logout | Publik/login | Sesi cookie HttpOnly, SameSite Strict |
| GET /api/me, /api/data | Login | Identitas, kartu/statistik/log terbatas sesuai peran |
| GET /api/history | Login | from, to, result 0/1, q, page; 8 baris/halaman |
| GET/POST /api/users | Admin | Daftar/buat akun user |
| POST /api/cards | Admin | Daftar UID manual |
| PATCH /api/cards/:uid | Admin | Nama, aktif dan akun pemilik |
| POST /api/scan | Admin | Simulasi tanpa gerakan servo |
| POST /api/enroll, /api/enroll/cancel, /api/enroll/save | Admin | Pendaftaran melalui ESP32 |
| GET/POST /api/settings | Admin | Konfigurasi server; password tidak dikirim kembali |
| POST /api/mqtt/reconnect | Admin | Hubungkan ulang broker |

## Autentikasi dan validasi

Admin pertama dibuat dari `.env` lokal dengan password yang disimpan sebagai hash scrypt. Setelah akun terbentuk, perubahan `.env` tidak otomatis mengganti password akun. Username baru 3–40 karakter; password user baru 8–128 karakter. Password, database dan config.h tidak disajikan sebagai aset web.

Sesi berada di memori, berakhir setelah 8 jam atau 7 hari jika opsi ingat akun dipilih; restart server mengakhiri sesi. Browser hanya menyimpan username untuk opsi ingat akun. Percobaan login dibatasi per alamat IP. API mutasi membutuhkan JSON dan origin yang sesuai. Server menggunakan query SQL berparameter dan membatasi ukuran request.

## Kriteria penerimaan

- Login admin/user dan logout berjalan; user tidak memperoleh akses API admin.
- Kartu invalid/duplikat ditolak; kartu aktif diterima dan kartu diblokir ditolak di API simulasi maupun MQTT.
- Hasil ESP32 tidak dicatat hanya berdasarkan permintaan izin; event duplikat tidak menggandakan log.
- Enrollment hanya menerima sesi yang cocok, belum lewat waktu dan telah ditangkap sebelum disimpan.
- Kartu, log dan pengaturan bertahan setelah restart; migrasi mempertahankan baris lama.
- Riwayat dan statistik user tidak bocor ke akun lain setelah alih kepemilikan.
- Layout desktop/ponsel sesuai pola Figma, semua kontrol inti bekerja dan tidak ada overflow halaman pada 440px.

## Batas verifikasi

Backend dan protokol diuji secara otomatis dengan SQLite sementara dan pengganti transport MQTT. Alur web diperiksa pada browser desktop/ponsel dengan database khusus pengujian. Koneksi ke ESP32 fisik, kalibrasi SG90, jenis OLED/buzzer dan upload/kompilasi Arduino perlu diuji pada perangkat. README memuat cara menjalankan web serta broker.

Sumber teknis: [Node SQLite](https://nodejs.org/docs/latest-v24.x/api/sqlite.html), [MQTT.js](https://github.com/mqttjs/MQTT.js). Firmware/config.h dan dokumentasi lama tetap menjadi acuan wiring fisik.
