# SmartDoor — Node.js

Proyek aktif web SmartDoor milik Rico Firmansyah (24051204173). UI mengikuti Figma: login, dashboard admin/user, kartu RFID, riwayat, pendaftaran dan pengaturan perangkat. Backend memakai Node.js 24+, SQLite bawaan dan mqtt.js.

## Menjalankan

```powershell
cd C:\1.ace.worktrees\iot\smartdoor-web
npm install
npm start
```

Buka **http://localhost:3001**. `.env` lokal sudah disalin dari proyek sebelumnya. Login admin memakai `ADMIN_USERNAME` dan `ADMIN_PASSWORD` lama; password tidak dicetak di dokumentasi. Akun pertama dibuat saat startup; setelah itu data login tersimpan sebagai hash di SQLite.

Untuk instalasi baru di komputer lain, salin `.env.example` ke `.env`, isi password dan konfigurasi broker sebelum `npm start`. Jangan menyalin atau membagikan kredensial asli lewat Git.

Database `data/door.db` merupakan hasil migrasi aman dari `../door.db`. Database lama tetap ada sebagai cadangan. Data contoh yang dipakai dalam screenshot pengujian tidak dimasukkan ke database aktif.

## Kartu dan akun

1. Login admin, pilih **Tambah Pengguna** dan isi nama pemilik.
2. Jika pemilik perlu login web, buka **Buat akun web pengguna**, buat akun lalu pilih akun tersebut pada formulir kartu. Kartu tanpa akun tetap bisa dipakai di pintu.
3. Saat ESP32 online dan pintu tertutup/terkunci, klik **Tambahkan Kartu**, tempel kartu ke RC522, lalu konfirmasi **Simpan kartu**.
4. Tanpa hardware, gunakan **Pendaftaran UID manual dan simulasi**. Log simulasi tidak membuka servo.
5. **Manajemen RFID** menyediakan pencarian, filter, edit nama/akun, blokir dan aktivasi ulang.
6. User login dengan akun yang dibuat admin dan hanya membaca kartu serta riwayatnya. Log milik pemilik sebelumnya tidak berpindah ketika kartu dialihkan.

## MQTT dan ESP32

Hentikan backend Python lama sebelum menghubungkan Node ke prefix MQTT yang sama. Dua backend dapat menjawab permintaan dengan whitelist berbeda.

Broker Mosquitto harus terpasang. Terminal terpisah:

```powershell
cd C:\1.ace.worktrees\iot\smartdoor-web
python .\start_broker.py
```

Skrip ini mengikuti konfigurasi `.env` untuk membuat ACL dan menjalankan Mosquitto lokal. Bila executable belum terpasang, pasang Mosquitto beserta utility `mosquitto_passwd.exe` terlebih dahulu. Broker tidak dijalankan otomatis oleh web.

Firmware berada di `firmware/SmartDoor/SmartDoor.ino`. Kredensial Wi-Fi dan MQTT ada di `config.h`. Prefix, username dan password harus cocok dengan broker. ESP32 memakai IPv4 LAN laptop untuk `MQTT_HOST`, bukan localhost. Web boleh memakai localhost ketika broker berjalan pada komputer yang sama.

Halaman **Pengaturan Perangkat** menyimpan koneksi MQTT sisi Node di SQLite dan menghubungkan ulang klien. Perubahan itu tidak mengganti konfigurasi broker, ACL maupun firmware. Kolom password kosong mempertahankan password yang sudah tersimpan. Wi-Fi ESP32 tetap diatur pada firmware karena protokol lama belum mendukung provisioning jarak jauh.

Heartbeat yang tidak diterima selama 16 detik menghasilkan status offline dan posisi pintu belum diketahui. Jangan menafsirkan UI offline sebagai pintu terkunci. Status servo adalah perintah posisi. Prototipe memakai UID RFID dan SG90, sehingga cocok untuk demonstrasi tugas dan memerlukan kalibrasi perangkat fisik.

## Struktur

```text
server.js              HTTP API, autentikasi, otorisasi dan aset statis
store.js               SQLite, migrasi, hash password dan log
mqtt.js                Protokol akses dan enrollment ESP32
public/                HTML, CSS, JavaScript, aset Figma/font lokal
data/door.db           Data operasional (diabaikan Git)
firmware/SmartDoor/    Firmware, config.h lokal dan logika pintu
start_broker.py        Launcher Mosquitto yang sudah digunakan proyek lama
docs/PRD.md            Spesifikasi terbaru dan API
tests/                 Pengujian Node dengan database sementara
```

## Verifikasi

```powershell
npm test
```

Tes memeriksa migrasi data lama, validasi UID/password, kartu blokir, deduplikasi event, retained MQTT, sesi enrollment, login/logout, origin request, filter log dan isolasi akun termasuk alih kepemilikan kartu. Pengujian tidak memakai atau mengubah database aktif.

Screenshot browser desktop/mobile ada di `test-artifacts/` dan menggunakan data khusus pengujian. Pengujian hardware, kalibrasi servo dan kompilasi/upload Arduino tetap memerlukan lingkungan serta perangkat fisik.

Dokumentasi wiring dan catatan proyek lama tetap tersedia di `../README.md` dan `../RESUME_LENGKAP_SMART_DOOR_RFID.md`; bagian kode web Python di sana merupakan arsip. PRD terbaru: [docs/PRD.md](docs/PRD.md).

Hasil verifikasi 22 Oktober 2026: 7 tes Node lulus, tes C++ logika pintu lulus, alur admin/user dan layout 440px diuji di browser. Server aktif port 3001 lolos pemeriksaan login/logout dan data migrasi (0 kartu, 1 log). ESP32 saat pemeriksaan belum online; transport MQTT fisik dan kompilasi/upload lengkap Arduino belum diverifikasi.
# smartdoor
