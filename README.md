# news_agent 1.2

Perangkat produksi berita Indonesia dan mancanegara untuk Hermes. Agent memakai perintah siap panggil untuk riset, pengelolaan footage, VO bahasa Indonesia, subtitle, render Remotion dan pemeriksaan hasil.

## Contoh percakapan Hermes

Ketik satu permintaan setiap kali. Gunakan nomor dari shortlist yang benar-benar muncul.

```text
/news-agent help
/news-agent setup
/news-agent discover
/news-agent build 3
/news-agent status
```

Untuk topik yang sudah jelas, ketik `/news-agent run topik pilihan` atau minta Hermes membuat video dari tautan. [Panduan chat](HELP.md) juga tersedia lewat /news_agent. Orchestrator menyimpan tahap dan memandu Hermes. LLM menangani verifikasi sumber, narasi dan review. CLI sendiri berhenti ketika memerlukan penilaian editorial. Jika sesi terputus, jalankan `/news-agent resume ID`.

[Contoh layout](docs/layouts/README.md) · [Instalasi](INSTALL.md) · [Perintah](TOOLS.md) · [Alur dan skor](WORKFLOW.md) · [Pemulihan](TROUBLESHOOTING.md) · [Perubahan](CHANGELOG.md) · [Kontribusi](CONTRIBUTING.md) · [Keamanan](SECURITY.md)

## Mulai di Windows x64

Siapkan Git, Node.js 24 dan Hermes Desktop. Buka PowerShell lalu jalankan perintah berikut. Ganti nama dan judul sesuai proyek.

```powershell
git clone https://github.com/maxqstudio/news_agent.git
cd news_agent
.\setup.ps1 -Name "Nama media" -Title "Judul layar"
```

Installer memasang dependensi di video/, mengambil skill Remotion sesuai skills-lock.json, mengunduh yt-dlp dengan verifikasi SHA256, dan membuat konfigurasi lokal. Jalankan ulang setup tanpa parameter untuk memasang dependensi pada proyek yang sudah ada. Internet diperlukan untuk instalasi, pencarian, unduh media dan Edge TTS.

## Mulai dari branding

Buka folder repo sebagai workspace Hermes. Panggil skill dengan pesan berikut.

> /news_agent Bantu lengkapi branding proyek ini dan jelaskan alur kerjanya.

Agent memeriksa nama, judul layar, bio, foto profil dan sampul. Berikan gambar lokal PNG, JPEG atau WebP. Tagar opsional. Jika ingin mengisi sendiri, jalankan dari root repo.

```powershell
node video/news_agent.mjs brand bio "Rangkuman berita Indonesia dan dunia."
node video/news_agent.mjs brand profile "C:\Media\profil.png"
node video/news_agent.mjs brand cover "C:\Media\sampul.jpg"
node video/news_agent.mjs project
```

Setelah kedua gambar diperiksa dan status ready bernilai true, lanjutkan di Hermes.

1. Minta hingga 10 headline terkini. Agent membandingkan feed, tren publik dan artikel asli.
2. Pilih topik. Agent memeriksa ulang faktanya dan menyiapkan footage, naskah, VO dan subtitle.
3. Agent merender satu MP4 vertikal, memeriksa hasil dan menyerahkan video, caption serta sumber. Jika klip terverifikasi belum ada, edisi disimpan sebagai parsial.

## Pindah PC

Pakai satu clone per proyek. Git hanya menyimpan tools, skill dan panduan. Untuk proyek baru ulangi setup dengan nama baru. Untuk melanjutkan proyek lama, salin sendiri folder lokal `project/` ke clone baru sebelum menjalankan setup tanpa parameter. Jika konfigurasi lama memakai `legacyRoot`, salin juga `branding/` dan `output/` di root. Akun Hermes dan jadwal diatur di masing-masing mesin.

| Lokasi | Isi |
| --- | --- |
| `project/project.json` | Nama, judul layar, bio, tagar dan referensi gambar |
| `project/branding/` | Profil dan sampul halaman |
| `project/lexicon.json` | Kamus pelafalan VO proyek (opsional) |
| `project/searxng.json` | URL SearXNG lokal opsional (nonaktif secara default) |
| `project/work/YYYY-MM-DD/HHMM/` | Bahan kerja edisi, naskah, VO, subtitle, sumber, dan QA |
| `project/output/YYYY-MM-DD/HHMM/` | File siap unggah (`news.mp4` dan `description.txt`) |
| `.agents/skills/` | Skill proyek dan referensi Remotion |
| `video/` | CLI dan komposisi video |

Lihat [alur kerja](AGENTS.md) dan [panduan perintah](.agents/skills/news_agent/SKILL.md). Gunakan `node video/news_agent.mjs help` untuk sintaks dan `node video/news_agent.mjs doctor` untuk inventaris dependensi.
