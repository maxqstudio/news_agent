---
name: indonesia-news-production
description: Riset dan siapkan bahan untuk video rangkuman berita Indonesia dan mancanegara. Pakai untuk crawl RSS, memilih breaking news terbaru, mencocokkan footage asli, serta menyiapkan naskah, VO, subtitle, dan sumber.
---

# Produksi berita Indonesia dan mancanegara

## Ambil dan pilih berita

Mulai dari feed yang sudah diuji. Untuk menemukan headline dengan trafik tertinggi, cek juga daftar Terpopuler/Most Read/Trending penerbit dan tren pencarian atau sosial yang dapat dilihat publik. Gunakan indeks redaksi dan pencarian web untuk menemukan perkembangan terbaru atau menutup celah cakupan feed.

| Sumber | Akses |
| --- | --- |
| ANTARA Dunia | [RSS](https://www.antaranews.com/rss/dunia.xml) |
| CNN Indonesia Internasional | [RSS](https://www.cnnindonesia.com/internasional/rss) |
| ANTARA Terkini | [RSS](https://www.antaranews.com/rss/terkini.xml) |
| ANTARA Top News | [RSS](https://www.antaranews.com/rss/top-news.xml) |
| ANTARA Video | [RSS video](https://www.antaranews.com/rss/video.xml) |
| CNN Indonesia Nasional | [RSS](https://www.cnnindonesia.com/nasional/rss) |
| CNA Indonesia Terbaru | [RSS](https://www.cna.id/api/v1/rss-outbound-feed?_format=xml) |
| detikNews | [Indeks berita](https://news.detik.com/indeks) |

1. Ambil judul, penerbit, URL kanonis, waktu terbit, dan waktu pembaruan bila tersedia. Buka artikel asli untuk memeriksa detail dan timestamp. Pertahankan zona waktu asli dalam data dan tampilkan waktu publikasi dalam WIB. Tandai waktu yang belum bisa dipastikan. Untuk video dan caption, tampilkan tanggal WIB saja tanpa jam run; simpan jam run hanya pada folder edisi (`project/work/YYYY-MM-DD/HHMM/` untuk bahan kerja dan `output/YYYY-MM-DD/HHMM/` untuk file siap unggah `news.mp4` + `description.txt`, dengan slot `HH00` atau fallback `HH30` pada jam yang sama).
2. Kelompokkan berdasarkan kejadian, lokasi, dan perkembangan. Liputan dua media yang sama-sama bersumber dari satu kantor berita dihitung sebagai satu jalur konfirmasi. Bandingkan dengan edisi terakhir untuk mengetahui apa yang benar-benar berubah.
3. Utamakan kandidat terverifikasi yang menunjukkan trafik/atensi publik tertinggi, lalu urutkan berdasarkan kebaruan fakta dan dampak publik. Catat sumber sinyal, waktu pemeriksaan, serta angka atau posisi ranking yang benar-benar terlihat. Jika angka trafik tidak tersedia, tandai posisi daftar populer atau kemunculan lintas media sebagai proksi; jangan mengarang metrik. Trafik membantu menentukan prioritas, bukan membuktikan klaim. Breaking news berimpak tinggi boleh mengungguli ranking bila peristiwanya masih baru dan trafik belum sempat terakumulasi. Perubahan judul, unggahan ulang, dan liputan lanjutan tanpa fakta baru tidak menambah kebaruan.
4. Cocokkan klaim utama dengan sumber primer yang relevan atau dua laporan independen bila tersedia. Jika baru ada satu laporan yang kredibel, atribusikan secara eksplisit dan nyatakan informasi yang masih berkembang. Tahan klaim yang bukti atau konteksnya belum cukup. Catat juga kandidat yang tidak masuk video beserta alasannya.

## Siapkan footage asli

- Cari dari video yang tertaut di artikel, kanal resmi media, instansi terkait, atau unggahan asli yang konteksnya bisa dicek. Cocokkan waktu kejadian, lokasi, dan detail adegan dengan liputan. Untuk klaim visual yang belum pasti, cari versi paling awal dan bandingkan detail dengan sumber lain.
- Untuk tiap potongan, catat berita terkait, URL asli, pemilik atau pengunggah, waktu unggah jika tersedia, timecode masuk dan keluar, serta status `kejadian`, `arsip`, atau `ilustrasi`. Pertahankan kredit dan watermark. Tulis catatan arsip/ilustrasi/konteks visual lewat `visual` (`visualNote`, maksimal 150 karakter) agar tampil sebagai note kecil di bawah video/foto — jangan masukkan disclaimer panjang ke header/`label` kategori.
- Gunakan file yang pengguna sediakan atau file yang bisa diambil melalui akses yang tersedia. Jika feed video belum memberi hasil, cari juga di halaman video redaksi dan dokumentasi instansi dengan nama kejadian dan lokasi. Jika hanya dapat membuka halaman video tanpa file yang bisa dipakai, simpan tautannya dan cari aset lain. Pada segmen tanpa klip, gunakan foto liputan beratribusi. Edisi video tetap membutuhkan minimal satu klip terverifikasi.
- Beri setiap potongan satu fungsi yang jelas dalam naskah. Potong ke bagian relevan, jaga kesinambungan waktu dan konteks, serta turunkan audio latar selama VO.

## Tulis naskah dan buat VO

- Jadikan artikel asli dasar setiap segmen. Ambil fakta, angka, nama, kronologi, dan pernyataan penting langsung dari tautan berita. Parafrasekan narasi reporter menjadi bahasa lisan yang ringkas. Gunakan kutipan langsung yang pendek jika pilihan katanya penting dan sebutkan siapa yang mengucapkannya.
- Mulai dari fakta terbaru, lalu jelaskan dampak dan konteks seperlunya. Kaitkan angka yang berubah dengan sumber dan waktu. Sebutkan batas konfirmasi tanpa mengubah dugaan menjadi fakta. Sertakan URL rujukan pada segmen naskah dan di `sources.md`.
- Catat setiap angka, kutipan langsung dan nama penting yang dibacakan sebagai klaim dengan URL bukti (`claim`). Klaim dengan dua sumber independen lebih kuat; klaim satu sumber diatribusikan dalam narasi.
- Gunakan penyedia TTS yang tersedia dengan suara Bahasa Indonesia (`id-ID`) atau rekaman yang disediakan pengguna. Periksa cara baca nama, singkatan, lokasi, dan angka sebelum merender. Tulis ejaan fonetis hanya di kamus pelafalan (`lexicon`), bukan di narasi, agar subtitle tetap memakai ejaan asli. Cocokkan subtitle dengan naskah dan waktu VO yang benar-benar terdengar.
- Cocokkan setiap segmen dengan klip dan kreditnya. Serahkan data adegan, naskah, aset, VO, subtitle, dan daftar berita yang tersedia ke tahap perakitan Remotion.

## Render dan QA

- Setelah pass pertama, periksa durasi aktual VO/adegan di `props.json` dan `status.json` atau `ffprobe`; jangan mengandalkan perkiraan jumlah kata. Jika render melewati target 60–90 detik, ringkas narasi lalu jalankan ulang folder edisi yang sama agar VO, subtitle, dan video tetap sinkron.
- Periksa satu still dari tiap adegan, keterbacaan judul/kredit/subtitle, keberadaan track audio, serta keberhasilan decode MP4 dan VO sebelum menyerahkan hasil.
- **Mulai build/release berikutnya:** pastikan `description.txt` memuat **3–6 hashtag hasil riset** di baris paling akhir setelah `Kredit visual`. Riset hashtag terlebih dahulu (via `trends`, `search`, `web`, atau pencarian yang relevan) berdasarkan topik, entitas, lokasi, dan kategori berita — jangan memakai tagar asal tebak atau spam. Untuk edisi berita internasional/mancanegara, gunakan `#BeritaMancanegara` dan jangan memakai `#BeritaIndonesia`.
