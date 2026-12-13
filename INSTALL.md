# Instalasi Windows x64

Pasang Git, Node.js 24, dan Hermes Desktop. Gunakan satu clone untuk setiap proyek.

```powershell
git clone https://github.com/maxqstudio/news_agent.git
Set-Location news_agent
.\setup.ps1 -Name "Nama media" -Title "Judul layar"
```

Opsional: bila menjalankan SearXNG lokal (dengan format `json` aktif), teruskan `-SearxngUrl "http://127.0.0.1:8080"` saat setup atau jalankan `node video/news_agent.mjs searxng 'http://127.0.0.1:8080'` kapan saja (`searxng off` untuk menonaktifkan).

Tanpa parameter, installer meminta nama bila konfigurasi belum ada. Installer memakai npm ci, skill Remotion dari revisi skills-lock.json dan yt-dlp yang diperiksa SHA256. Remotion mengunduh browser saat pertama kali dipakai.

Buka direktori ini sebagai workspace Hermes, lalu ketik `/news_agent setup`. Lengkapi bio, foto profil, dan sampul. `node video/news_agent.mjs setup` menunjukkan lokasi proyek dan kebutuhan yang belum lengkap. Lihat [perintah](TOOLS.md).

Untuk meneruskan proyek lama, salin project/ secara pribadi sebelum setup. Pada legacyRoot salin juga branding/ dan output/ di root. Untuk proyek baru, biarkan installer membuat folder kosong. Saat tidak ada produksi aktif gunakan `node video/news_agent.mjs update` pada main yang bersih. Perintah ini memakai git pull --ff-only lalu memasang ulang dependensi. Buat cadangan proyek sendiri sebelum pindah PC.
