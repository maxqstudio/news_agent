# /news-agent help

Ketik satu perintah di chat Hermes dari folder proyek. /news_agent juga bisa digunakan.

| Perintah | Kegunaan |
| --- | --- |
| /news-agent help | Buka panduan ini tanpa membuat edisi |
| /news-agent help tools | Lihat seluruh sintaks teknis |
| /news-agent setup | Lengkapi branding dan preferensi |
| /news-agent theme | Pilih template layout atau atur warna, font, logo dan format sendiri |
| /news-agent discover | Cari hingga 10 kandidat berita |
| /news-agent trending | Lihat tren Indonesia dan dunia |
| /news-agent search banjir Jakarta | Riset topik tanpa memproduksi video |
| /news-agent run | Cari daftar pilihan berita (shortlist) dulu bila belum ada topik |
| /news-agent run banjir Jakarta | Mulai produksi topik yang disebut dan cari perkembangan terbarunya |
| /news-agent Banjir Jakarta Hari Ini | Langsung gunakan judul sebagai topik produksi dan cek update terbaru |
| /news-agent run https://... | Mulai dari tautan artikel asli |
| /news-agent build 3 | Produksi nomor 3 dari daftar yang sudah ditampilkan |
| /news-agent status | Lihat edisi dan tahap terakhir |
| /news-agent logs ID | Lihat 20 perubahan tahap terakhir |
| /news-agent resume ID | Lanjutkan dari tahap terakhir |
| /news-agent retry ID | Coba ulang setelah kendala diperbaiki |
| /news-agent preview ID | Lihat storyboard |
| /news-agent thumbnail ID 1 | Buat sampul dari adegan pertama |
| /news-agent report ID | Baca hasil QA, sumber dan daftar file |
| /news-agent cancel ID | Batalkan di antara tahap dan simpan bahan |

ID adalah tanggal dan slot WIB, misalnya 2026-12-13/0900. Bila hanya ada satu pekerjaan aktif, resume, retry dan cancel bisa tanpa ID. Cancel tidak menghentikan paksa render aktif.

Contoh bahasa biasa — “Buatkan video dari artikel ini” disertai tautan. Agent memulai riset, menyiapkan bahan, memeriksa preview dan hasil render, lalu menyerahkan file lokal. Jika hanya meminta pencarian, agent menunggu pilihan berita.
