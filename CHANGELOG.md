# Perubahan

## 1.2.0

- Tema layout per proyek lewat `theme`: template klasik, sorot dan kartu; format 9:16, 4:5, 1:1 dan 16:9; warna, font Google atau file, serta posisi logo (`brand logo`). Watermark logo di pojok visual dengan opasitas, posisi tanggal (header, footer, tidak) dan zona aman Reels untuk 9:16 (subtitle di atas 35% bawah, sumber di atas 20% bawah) agar tidak terpotong UI Facebook. `theme preview` membuat contoh frame dengan peringatan kontras. Proyek lama tetap klasik 9:16 sampai tema dipilih, dan agent menanyakan template atau bebas saat run berikutnya.
- Lower-third nama dan jabatan narasumber per adegan lewat `speaker`, dengan waktu tampil opsional.
- Kamus pelafalan TTS lewat `lexicon`. Ejaan lisan hanya untuk VO, subtitle tetap memakai ejaan asli.
- Claim ledger lewat `claim`. Validate menolak angka dan kutipan narasi yang belum punya klaim dan URL bukti, termasuk pada edisi yang sedang berjalan. Ledger ditulis ke `sources.md`.
- Jalur FFmpeg/FFprobe mengikuti sistem operasi sehingga CLI dan tes bisa jalan di luar Windows.

## 1.1.0

- Alias Hermes /news-agent dengan bantuan singkat dan referensi tools.
- Run dari URL, topik atau pilihan bernomor. Checkpoint, log, resume, pembatalan antar tahap dan render setelah pemeriksaan storyboard.

## 1.0.0

- Onboarding dan preferensi per proyek, termasuk pilihan suara dan tampilan subtitle.
- Pencarian gabungan, snapshot shortlist, skor transparan, deduplikasi dan pembandingan sumber.
- Validasi, preview per adegan, thumbnail, deteksi layar hitam dan audio kosong.
- Revisi sebelum persetujuan, riwayat lokal, retry, laporan, pemeliharaan cache dan pembaruan Git.
