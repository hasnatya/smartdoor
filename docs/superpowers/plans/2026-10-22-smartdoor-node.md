# SmartDoor Node.js Implementation Plan

**Goal:** Migrasikan web SmartDoor ke Node.js dengan kartu, log, MQTT dan tampilan Figma yang berfungsi.
**Architecture:** HTTP server Node.js, SQLite lokal, mqtt.js untuk protokol ESP32 yang sudah ada; frontend HTML/CSS/JavaScript tanpa framework.
**Tech Stack:** Node.js 24, node:sqlite, mqtt.js.
**Spec:** ../../PRD.md

## Constraints
- Proyek di C:/1.ace.worktrees/iot/smartdoor-web; data lama dipertahankan sebagai cadangan.
- MQTT menggunakan prefix dan kredensial lokal lama; tidak mengirim perintah membuka pintu dari dashboard.
- UID harus 4, 7, atau 10 byte; admin boleh mengubah kartu, user hanya membaca miliknya.
- Status offline tidak boleh digambarkan sebagai pintu tertutup/terkunci yang sudah terkonfirmasi.

## Tasks
- [x] Database + API: backup SQLite lama, migrasi kolom tanpa menghapus riwayat; autentikasi, kartu aktif/blokir, akun dan filter/paginasi log. Uji akses tanpa login, UID invalid/duplikat, kartu blokir dan isolasi user.
- [x] MQTT: port alur access/request, access/event dan enroll dari Python; uji retained diabaikan, idempotensi log, enrollment cocok ID, kedaluwarsa dan heartbeat offline.
- [x] UI: login, dashboard, RFID, riwayat, tambah pengguna, pengaturan dan area user; gunakan aset Figma lokal dan layout responsif. Verifikasi browser desktop/mobile dan alur data nyata.
- [x] Dokumen + handoff: PRD, README, direktori firmware/broker, petunjuk migrasi; npm test, smoke browser, screenshot dan final review.

## Review focus
Kartu diblokir tetap ditolak lewat MQTT; user tidak membaca data kartu lain; request MQTT bukan log akses final; migrasi tidak menghilangkan data lama; kredensial tidak masuk aset frontend.

## Decisions
Pengguna meminta langsung diselesaikan; lanjut tanpa gate persetujuan tambahan. Port 3001 memisahkan web baru dari server lama. Firmware tetap protokol yang sama. Pengaturan Wi-Fi ditampilkan sebagai informasi firmware karena firmware tidak menyediakan remote provisioning.

## Verification 2026-10-22
- npm test: 7/7 pass; checks include reassignment privacy and reopen persistence.
- C++ DoorState tests: PASS (debounce, timeout, alarm, close/reset, bounce, rollover).
- Browser: admin/user login, create account/card, block, denied simulation, private history, desktop/440px; required assets load.
- Production smoke: port 3001 login/logout and migrated 0 cards/1 log verified.
- Final review: fixed firmware typo and historical ownership snapshot; follow-up found no important remaining issues.
- Limits: physical ESP32/MQTT transport and full Arduino compilation/upload not verified; current hardware offline.
- Diff check: no Git repository; manually scoped files to requested new project plus legacy README/resume pointers.
