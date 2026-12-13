# Pemulihan

- **Perintah belum terlihat di Hermes** — buka root checkout sebagai workspace, mulai sesi baru dan cek skill news_agent. Gunakan `node video/news_agent.mjs help` untuk melihat CLI.
- **Branding belum lengkap** — cek project dan doctor. Periksa file lokal dan format PNG, JPEG atau WebP. Pastikan FFprobe tersedia.
- **Pencarian parsial** — cek failures, feed penerbit dan situs resmi. DuckDuckGo dapat dibatasi. Fallback Google News hanya mencakup berita. Jangan menyimpulkan tidak ada perkembangan dari sumber gagal.
- **Token kedaluwarsa atau hilang** — periksa judul sebelumnya dan lakukan discovery ulang. Jangan gunakan nomor lama untuk daftar baru.
- **Slot penuh** — minta waktu lain. Jangan menimpa edisi. Jika terkunci periksa proses yang memiliki PID pada .news_agent.lock sebelum menangani lock tertinggal.
- **VO atau render gagal** — lihat report ID, cek koneksi Edge TTS, durasi footage serta ruang disk. Perbaiki lalu retry pada ID yang sama.
- **QA gagal** — periksa qa.json. Bila harus memperbaiki gambar atau teks gunakan revise, scene atau style lalu retry. Edisi sukses tetap disimpan.
- **Update gagal** — simpan perubahan Git lokal dan periksa branch main. Hindari reset paksa. Jalankan setup ulang setelah dependensi pulih.
