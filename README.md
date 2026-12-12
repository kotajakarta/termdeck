# TermDeck Android

Aplikasi Android mandiri (`id.termdeck.app`) untuk manajemen terminal SSH multi-server. Berjalan sepenuhnya di perangkat Android tanpa memerlukan server backend eksternal — menggunakan embedded Ktor HTTP/WebSocket server di `127.0.0.1`, klien SSH native (`SSHJ` + `BouncyCastle` + `EdDSA`), database terenkripsi `SQLCipher` (AES-256), dan UI React + `xterm.js` di dalam WebView.

## Fitur

- **Koneksi SSH & SFTP Native Mandiri**: mendukung login password dan private key (`RSA`, `Ed25519`, `ECDSA` + passphrase), verifikasi *Host Key* TOFU, *connection pooling*, PTY `xterm-256color`, jelajah folder SFTP + *fallback* `ls`, unggah gambar langsung dari galeri HP ke server, dan statistik node *live* (OS, uptime, load, CPU, RAM, disk).
- **Multi-tab & Split Terminal**: banyak sesi terminal sekaligus dengan tata letak 1 panel, 2 kolom, 2 baris, atau grid 2×2. Satu koneksi SSH dipakai bersama untuk semua tab ke server yang sama.
- **Path tersimpan (proyek) & Snippets**: lompat cepat ke folder proyek beserta perintah otomatis setelah masuk, plus snippets perintah sekali klik.
- **Layar Sentuh & Bilah Tombol Terminal**: sidebar *drawer* responsif dan Mobile Terminal Key Bar (`Esc`, `Tab`, sticky `Ctrl` & `Alt`, panah `↑↓←→` dengan dukungan `DECCKM`, `Home`, `End`, `PgUp`, `PgDn`, simbol cepat, tempel clipboard, unggah gambar, lompat path/proyek).
- **Sesi Tetap Hidup**: *foreground service* menjaga koneksi terminal tetap aktif saat berpindah aplikasi.
- **Vault SQLCipher AES-256**: seluruh data (server, path, kredensial, snippet) dienkripsi penuh dengan kunci turunan `scrypt` dari PIN di penyimpanan internal privat aplikasi.
- **In-App Updater**: cek rilis terbaru dan unduh APK langsung dari dalam aplikasi.

## Build APK

Kebutuhan: Linux dengan Node.js 18+ dan `curl`/`python3`.

```bash
./build-android.sh
```

Script `build-android.sh` mengurus seluruh proses secara otomatis:
1. Menjalankan unit test frontend dan mem-build UI ke `frontend/dist`, lalu menyalinnya ke `android/app/src/main/assets/webapp/`.
2. Menyiapkan OpenJDK 17, Gradle 8.7, dan Android SDK Platform 34 (diunduh otomatis ke `~/.local/share/termdeck-android-sdk` jika belum terpasang).
3. Menjalankan unit test JUnit Android (`testDebugUnitTest`).
4. Menghasilkan file APK siap pasang di `dist/termdeck-android.apk`.

## Struktur Repositori

```
build-android.sh        script build end-to-end (frontend + Android APK)
android/                aplikasi Kotlin Android (Ktor server, SSHJ, SQLCipher, WebView)
  app/src/main/java/id/termdeck/app/
    MainActivity.kt     WebView host & integrasi native Android
    TermDeckService.kt  foreground service agar koneksi SSH tetap hidup
    data/               SQLCipher Store, Vault/PIN, BackupCrypto, AndroidUpdater
    server/             embedded Ktor HTTP/WebSocket routes (127.0.0.1)
    ssh/                SSHJ connection pool & operasi PTY/SFTP
  app/src/test/         unit test JUnit Android
frontend/               UI React + TypeScript + xterm.js (di-embed ke assets/webapp)
  src/                  komponen UI, API client, layout, shell quoting, mobile keys
  tests/                unit test frontend
```

## Development & Pengujian

```bash
# Install dependency frontend
npm --prefix frontend install

# Jalankan typecheck & unit test frontend
npx --prefix frontend tsc --noEmit
npm --prefix frontend test

# Build & test Android APK
./build-android.sh
```
