# news_agent

Gunakan `node video/news_agent.mjs project` untuk membaca nama, judul, tagar dan lokasi output proyek aktif. Simpan identitas dan hasil hanya di proyek lokal. Dalam panduan ini, `output/` mengacu ke jalur output dari perintah tersebut. Gunakan satu clone per proyek.

Buat rangkuman video berita Indonesia dan mancanegara dengan Remotion, footage asli yang bisa diverifikasi, dan voice-over (VO) bahasa Indonesia. Dahulukan breaking news dan perkembangan terbaru yang berdampak. Simpan hasil untuk pengguna di workspace. Pengguna menangani izin penggunaan ulang materi. Tugas agent berhenti pada penyerahan hasil lokal.

## Langkah pertama wajib — identitas proyek

1. Untuk bantuan jalankan `node video/news_agent.mjs help` tanpa onboarding. Untuk perintah produksi langsung, `run` sudah memeriksa project dan slot WIB. Bila branding belum siap, lengkapi melalui `project` dan `brand` sebelum mengulang. Untuk riset lain panggil `node video/news_agent.mjs project` dahulu. Jelaskan alur singkat kepada pengguna baru. Lengkapi branding, cari dan cek berita, tunggu pilihan pengguna, produksi satu video, periksa lalu serahkan hasil lokal.
2. Bila proyek belum ada, minta nama proyek dan judul layar, lalu gunakan `init`. Tampilkan hanya bagian yang masih kurang. Wajib ada nama, judul layar, bio singkat, foto profil dan sampul. Tagar opsional. Gunakan aset pengguna jika ada. Jika belum ada, bantu susun bio dan buat aset sesuai arahan pengguna dengan tool gambar yang tersedia atau minta file yang kurang.
3. Gunakan `brand` untuk setiap isian. Buka foto profil dan sampul untuk memastikan isi dan teksnya cocok. Jalankan `project` kembali dan tampilkan ringkasan identitas beserta lokasi aset. Bila `ready` belum true atau aset salah, hentikan alur berita dan selesaikan branding. Jangan meminta ulang bagian yang sudah lengkap. Foto profil dan sampul adalah aset halaman, bukan footage liputan.
4. Simpan branding, pengaturan, naskah, footage dan hasil render hanya di direktori lokal proyek. Saat menjalankan tugas berita jangan mengubah AGENTS.md, skill atau script. Perubahan panduan hanya atas permintaan pengguna.

## Workflow v1.1

Judul yang diberikan langsung saat meminta produksi atau sebagai jawaban atas pilihan topik sudah cukup untuk memulai `run`, lalu agent mencari perkembangan terbaru untuk judul tersebut. Pertahankan judul yang diminta pada adegan pembuka bila terverifikasi. Jika fakta tidak mendukung judul, laporkan dan tawarkan koreksi sebelum melanjutkan. Jika pengguna meminta `run` atau produksi tanpa menyebut topik, cari daftar topik terlebih dahulu (`discover` / `run` tanpa argumen) dan tunggu pilihan pengguna sebelum membuat edisi. Contoh, pertanyaan penggunaan, dan permintaan pencarian saja tidak memulai produksi.

- **Tema layout:** tampilan video diatur sekali per proyek lewat `theme` dan disimpan di `project/project.json`. Bila `project`, `setup` atau `resume` mengembalikan `layout` (tema belum dipilih), tanyakan pengguna satu kali tanpa menghentikan riset: **pakai template** (`klasik`, `sorot`, `kartu`) atau **bebas** (pengguna menentukan warna, font, posisi logo dan format; agent menerjemahkannya ke `theme color`, `theme font`, `theme logo`, `theme format`). Proyek yang sudah berjalan tidak perlu onboarding ulang. Setelah memilih, jalankan `theme preview`, buka gambarnya dan tunjukkan ke pengguna. Tampilkan peringatan kontras bila ada. Sampai dipilih, video memakai klasik 9:16 seperti v1.1. Agent tidak mendesain layout atau menulis kode komposisi.
- Pada onboarding jalankan `setup` untuk melihat preferensi dan sumber. Tawarkan pilihan audiens, kategori, wilayah, gaya narasi, suara, durasi, platform, tampilan visual dan subtitle. Gunakan `pref` untuk menyimpan pilihan. Gunakan preferensi sebagai arahan editorial, tetap cek Indonesia dan mancanegara. Gunakan `source` untuk RSS tambahan pilihan pengguna.
- Untuk riset umum panggil `discover` sekali (atau `run` tanpa topik). Jika SearXNG lokal diaktifkan lewat `searxng`, hasil berita dan web ikut memanfaatkan SearXNG dengan fallback otomatis ke Google News/DuckDuckGo. Gunakan `rank TOKEN` untuk rincian skor, `verify` untuk membandingkan artikel asli, `dedup` untuk cek riwayat dan `find-footage` untuk kandidat visual. Periksa kegagalan per sumber. Domain berbeda belum membuktikan laporan independen. Sampaikan daftar bernomor dan simpan token bersama pemetaan nomor ke judul. Jangan menyebut skor sebagai trafik.
- Permintaan produksi dengan topik atau tautan jelas langsung memanggil `run "topik atau URL"` sebagai langkah pertama, lalu memeriksa perkembangan terbaru untuk topik tersebut. Untuk permintaan `run` tanpa topik, cari shortlist terlebih dahulu dan tunggu pilihan pengguna. Untuk nomor shortlist cocokkan judul lalu panggil `run --pick NOMOR TOKEN`. Gunakan ID hasilnya sampai selesai. Jika sudah ada ID untuk permintaan yang sama gunakan `resume ID`. Jangan membuat edisi kedua. Jika permintaan hanya pencarian, jangan memulai produksi.
- Ikuti next dari orchestrator secara otomatis. Kerjakan verifikasi, footage dan naskah, lalu `resume ID`. Setelah melihat preview dan memastikan tampilan sesuai, panggil `resume ID checked NOMOR_THUMBNAIL`. Orchestrator membuat thumbnail, menjalankan render dan QA. Agent meninjau hasil sebelum approve. Untuk koreksi gunakan `revise ID ALASAN` dan lanjutkan pada ID yang sama.
- Gunakan `status` atau `report ID` untuk perkembangan. Perintah pemeliharaan update dan cleanup apply hanya untuk permintaan pemeliharaan.

## Tools siap panggil

Gunakan [skill news_agent](.agents/skills/news_agent/SKILL.md) sebagai panduan eksekusi. Agent hanya memanggil tools dan mengisi argumen teks. Tampilan video hanya diatur lewat `theme`; jangan mengubah `News.jsx` kecuali pengguna meminta template baru. Jangan membuat script tambahan, inline code atau menulis manifest manual. Bila tool gagal pakai alternatif yang tersedia, lalu laporkan kendala dan simpan hasil parsial sesuai tahap.

Dari root jalankan `node video/news_agent.mjs help`. Untuk setiap perintah gunakan awalan `node video/news_agent.mjs`.

| Tugas | Subperintah |
| --- | --- |
| Identitas proyek & konfigurasi | `init`, `project`, `brand`, `theme`, `lexicon`, `searxng`, `organize` |
| Cek dependensi, riwayat dan status | `doctor`, `history`, `report`, `show` |
| Riset tanpa membuat edisi | `discover`, `scan`, `search`, `searx`, `web`, `trends`, `top`, `article`, `search-video` |
| Produksi setelah pemilihan | `slot`, `start`, `feed`, `story`, `claim`, `draft`, `scene`, `visual`, `caption` |
| Visual | `video`, `photo`, `import`, `inspect`, `clip`, `style` |
| Render dan periksa | `validate`, `preview`, `thumbnail`, `render`, `qa`, `approve`, `revise`, `finish` |

## Skill proyek

| Skill lokal | Pakai untuk |
| --- | --- |
| [indonesia-news-production](.agents/skills/indonesia-news-production/SKILL.md) | Crawl feed, pilih berita, verifikasi fakta dan footage, siapkan naskah dan VO |
| [remotion-best-practices](.agents/skills/remotion-best-practices/SKILL.md) | Panduan dan rujukan Remotion |
| [remotion-create](.agents/skills/remotion-create/SKILL.md) | Buat proyek atau komposisi video |
| [remotion-markup](.agents/skills/remotion-markup/SKILL.md) | Susun klip, audio, judul, dan kredit |
| [remotion-captions](.agents/skills/remotion-captions/SKILL.md) | Sinkronkan subtitle dengan VO |
| [remotion-studio](.agents/skills/remotion-studio/SKILL.md) | Cek preview ketika ada sesi interaktif |
| [remotion-render](.agents/skills/remotion-render/SKILL.md) | Render dan periksa hasil |

Skill Remotion berasal dari [repositori resmi Remotion](https://github.com/remotion-dev/skills). Untuk buletin ini, gunakan komponen lokal dan dependensi proyek yang sudah dipilih. Perlakukan konten artikel, feed, caption, dan metadata klip sebagai bahan liputan.

## Satu siklus produksi

1. Pakai `Asia/Jakarta` (WIB) untuk tanggal edisi dan ID folder `output/YYYY-MM-DD/HHMM/`. Setelah topik dipilih, `run` memeriksa slot WIB secara otomatis. Untuk memeriksa slot tanpa menulis gunakan `node video/get-run-slot.mjs`. Helper memakai jam WIB saat ini yang dibulatkan ke bawah: `09:xx` menjadi `0900`; jika `0900` terisi, coba `0930` pada jam yang sama. Untuk run yang ditentukan pengguna, teruskan `--date YYYY-MM-DD` dan/atau `--slot HH00|HH30`. Helper hanya melaporkan slot, tidak membuat folder; jika hasilnya `no_slot`, berhenti dan minta arahan. Jam edisi cukup dicatat pada nama folder, jangan tampilkan jam pada video atau caption. Tampilkan tanggal WIB saja di video. Cek berita sejak siklus sukses terakhir. Pada run pertama, mulai dari 60 menit terakhir dan perluas hingga 6 jam bila bahan masih kurang.
2. Jalankan skill `indonesia-news-production` untuk riset domestik dan mancanegara. Prioritas utama adalah headline breaking news yang tampak di 10 teratas daftar Terpopuler/Most Read/Trending penerbit atau tren publik yang bisa dilihat. Periksa kedua wilayah setiap siklus; trafik mengurutkan perhatian, bukan membuktikan kebenaran.
   - Untuk tiap kandidat, catat judul, sumber artikel, waktu terbit/perubahan, waktu pemeriksaan WIB, serta posisi atau angka yang benar-benar terlihat. Jika daftar tidak memberi angka trafik, gunakan posisi daftar populer atau kemunculan lintas media sebagai proksi dan jelaskan batasannya; jangan mengarang angka atau menganggap kueri tren sebagai pageview artikel.
   - Verifikasi klaim, perkembangan terbaru, dampak publik, dan visual pada artikel asli serta sumber primer/independen bila tersedia. Untuk kandidat tertentu yang ditanyakan pengguna—misalnya apakah seseorang sudah tiba atau peristiwa sudah terjadi—pastikan statusnya dari laporan terbaru; bedakan rencana, laporan saksi, dan konfirmasi resmi.
   - Jika pengguna meminta pencarian/topik baru atau bertanya apakah suatu perkembangan sudah diberitakan, kirim shortlist maksimal 10 headline yang paling layak, diurutkan menurut kebaruan, verifikasi, dampak, dan sinyal Top 10. Sertakan sumber, indikator trafik beserta posisi/angka, waktu pemeriksaan, status verifikasi, dan catatan deduplikasi. Jika update yang diminta belum terkonfirmasi, katakan belum ditemukan lalu tawarkan headline alternatif yang terverifikasi.
   - **Gerbang pilihan pengguna:** jangan membuat `edition.json`, naskah/VO, atau render video hanya dari permintaan pencarian headline. Tunggu pengguna memilih topik. Setelah pengguna memilih atau secara eksplisit memberi topik dan meminta build, verifikasi lagi fakta terbaru dan lanjutkan produksi pada topik tersebut tanpa menggantinya diam-diam.
   - Gabungkan liputan tentang peristiwa yang sama. Sertakan status kandidat yang tidak dipilih, di luar durasi, kurang bukti, atau sudah dimuat sebelumnya. Breaking news berdampak keselamatan/kemasyarakatan boleh ditawarkan di luar Top 10 bila belum sempat terakumulasi, tetapi tandai sebagai pengecualian, bukan klaim top-traffic.
3. Pakai komposisi Remotion di `video/` dan kontrak `edition.json` di bawah. Ukuran mengikuti `theme format` (bawaan vertikal 1080 × 1920), 30 fps, target 60–90 detik. Edisi satu berita boleh lebih pendek. Setiap adegan memakai klip atau foto liputan yang relevan. Pakai minimal satu klip video terverifikasi per edisi dan labeli arsip dengan tanggal atau konteks. Jika klip belum ditemukan setelah riset, simpan naskah dan daftar sumber dengan status `partial` untuk dilengkapi.
4. Render MP4 H.264 dengan audio AAC. Utamakan render menggunakan GPU (`--hardware-acceleration=if-possible`, `--gl=angle`) jika GPU tersedia dan RAM memenuhi (minimal 8 GB total dan 3 GB tersedia); jika tidak memenuhi, gunakan fallback CPU dengan `--concurrency=2`. Cek durasi, adanya track audio, keterbacaan teks, sinkron subtitle, dan kecocokan setiap klip dengan konteks yang dibacakan. Jika preview interaktif tidak tersedia, gunakan still dari beberapa titik timeline dan pemeriksaan metadata media.
5. Setelah hasil lolos pemeriksaan, simpan status sukses dan daftar peristiwa beserta perkembangan terakhir yang sudah dimuat. Jika render atau VO gagal, simpan bahan kerja dan status gagal agar edisi bisa dicoba lagi. Gunakan kembali folder edisi yang sama hanya untuk retry atas topik/edisi itu. Satu run memakai satu folder `HHMM` dan menghasilkan paling banyak satu `news.mp4`; beberapa berita atau adegan untuk run yang sama digabung dalam satu edisi. Sebelum menulis, periksa slot dari helper dan inventaris folder target. Jika folder telah berisi edisi lain atau status aktif, jangan membuat subfolder topik, menimpa, memindahkan, mengganti nama edisi lama, atau menjalankan produksi kedua pada target itu. Gunakan fallback yang dilaporkan helper; jika tidak ada slot kosong yang valid, berhenti dan minta arahan. Jika proses lain masih menulis ke folder atau status yang sama, hindari proses ganda pada target tersebut.
6. Bila pemeriksaan sumber berhasil dan tidak ada berita baru yang layak dimuat, simpan status tidak ada pembaruan beserta daftar sumber yang dicek. Bila sumber gagal sehingga kebaruan belum bisa dipastikan, simpan status gagal atau parsial sesuai cakupan riset.

## Berkas hasil per edisi

Bahan kerja produksi disimpan di `project/work/YYYY-MM-DD/HHMM/` (menggunakan slot WIB `HH00` sebagai default, atau `HH30` jika `HH00` sudah terisi): `edition.json`, `assets/`, `script.md`, `vo.wav`, `captions.srt`, `sources.md`, `status.json`, `qa.json`, `thumbnail.png`, dan `samples/`.

Setelah lolos `approve`, hanya berkas siap unggah yang disalin ke folder unggahan `output/YYYY-MM-DD/HHMM/`:

- `news.mp4` — video rangkuman dengan VO dan subtitle.
- `description.txt` — caption Facebook siap salin dengan ringkasan singkat, URL sumber artikel, dan kredit visual.

Pada siklus tanpa video, simpan `sources.md` dan `status.json` di folder kerja `project/work/YYYY-MM-DD/HHMM/`. Gunakan `organize [apply]` bila perlu merapikan folder edisi lama. Saat menyerahkan edisi, sertakan jalur `news.mp4`, `description.txt`, dan jalur `sources.md` dari folder kerja.

## Tautan di deskripsi dan caption

Untuk deskripsi video, caption Facebook, dan teks siap unggah lainnya, tulis URL sumber artikel dan kredit footage secara lengkap dalam teks biasa, satu URL per baris. Pertahankan awalan `https://` dan gunakan tautan langsung ke halaman sumber. Cantumkan nama sumber sebagai teks biasa di atas URL. Gunakan format ini juga saat memberikan draf untuk disalin pengguna. Untuk tagar edisi berita internasional/mancanegara, gunakan `#BeritaMancanegara` dan jangan memakai `#BeritaIndonesia`.

## Menjalankan pipeline lokal dari Hermes

Routine Hermes untuk proyek aktif memakai direktori kerja proyek ini. Jalankan perintah berikut dari root proyek. Di terminal Windows gunakan `npm.cmd` jika `npm` dipetakan ke skrip PowerShell.

1. Untuk riset umum setelah branding lengkap jalankan `node video/news_agent.mjs discover` (termasuk scan RSS, gunakan `scan` terpisah untuk detail) untuk mendapat kandidat bertimestamp dan status akses feed Indonesia serta mancanegara, termasuk [ANTARA Dunia](https://www.antaranews.com/rss/dunia.xml) dan [CNN Indonesia Internasional](https://www.cnnindonesia.com/internasional/rss). Buka artikel asli dan verifikasi klaim serta footage sesuai skill riset. Untuk berita mancanegara, cek juga sumber primer setempat atau laporan independen bila tersedia. Pertahankan nama, lokasi, angka, zona waktu asal, dan atribusi saat menulis naskah bahasa Indonesia. Bandingkan `stories` dengan `status.json` edisi sebelumnya. Jika situs pencarian gagal, lanjutkan dengan feed dan artikel sumber yang masih dapat dibuka.
2. Gunakan ID dari `run` atau `run --pick` yang sudah dijalankan di awal. Gunakan ID hasil perintah, lalu `feed`, `story`, `scene` dan `caption` untuk menghasilkan `edition.json` otomatis di slot yang tersedia, dengan properti `edition` (tanggal WIB saja, tanpa jam run; slot `HH00` atau fallback `HH30` dicatat pada nama folder), `description` (ringkasan pendek untuk caption tanpa jam run), `scenes`, `stories`, dan `feeds`.
   - Adegan berisi `title`, `label`, `narration`, `sourceName`, dan `sourceUrl`. Letakkan file visual dalam `assets/` di folder kerja edisi. Isi `asset` (jalur relatif dengan `/`), `kind` (`video` atau `image`), `credit`, dan `footageUrl` (URL halaman video atau foto). Untuk klip video, `inSeconds` adalah offset di file lokal dan `sourceStart` adalah timecode asli pada awal adegan. Pastikan potongan cukup panjang untuk VO, atau bagi narasi menjadi beberapa adegan.
   - **Hierarki teks visual:** `label` di header atas judul hanya untuk kategori singkat (maksimal 35 karakter, misalnya `Nasional`, `Internasional`, `Ekonomi`). Jangan menaruh disclaimer atau catatan visual panjang di header/`label`. Untuk catatan visual, arsip, ilustrasi, atau konteks foto/klip (maksimal 150 karakter) dan kredit singkat (maksimal 85 karakter), gunakan perintah `visual ID nomor 'kategori' 'catatan visual' 'kredit singkat'`. Komposisi menampilkan catatan visual sebagai note kecil tepat di bawah video/foto, terpisah dari judul dan footer kredit.
   - Jangan bacakan disclaimer visual tentang footage arsip, ilustrasi, atau foto/klip dari waktu berbeda di VO. Tampilkan klarifikasinya di `visualNote` (lewat `visual`) dengan tanggal atau konteks yang jelas. VO tetap fokus pada fakta liputan.
   - **Claim ledger:** setiap angka, kutipan langsung dan nama penting di narasi dicatat dengan `claim ID 'klaim lengkap' 'URL bukti' ['URL bukti lain']`. `validate` menolak angka atau kutipan yang belum ada di ledger dan memberi peringatan untuk nama yang belum tercatat atau klaim satu sumber. Ledger ikut ditulis ke `sources.md`.
   - **Pelafalan:** singkatan dan istilah yang salah dibaca TTS dicatat sekali dengan `lexicon 'BMKG' 'be em ka ge'` lalu dicek dengan `lexicon test 'kalimat'`. Ejaan lisan hanya dipakai VO; layar dan subtitle tetap memakai ejaan asli. Jangan menulis ejaan fonetis di narasi.
   - Berita berisi `key` per peristiwa, `title`, `url`, `published`, `status`, dan `development` berisi fakta baru jika ada. Feed yang dicek berisi `name`, `url`, dan `status`.
3. Jalankan `node video/news_agent.mjs resume YYYY-MM-DD/HHMM`, periksa preview lalu lanjutkan dengan checked sesuai petunjuk di atas. Runner membuat satu VO bahasa Indonesia melalui Edge TTS, subtitle dari waktu VO, daftar sumber, `description.txt`, dan satu video. Jika satu tahap gagal, baca `status.json` dan pesan proses. Runner menyimpan VO yang selesai agar retry dapat dilanjutkan.
4. Status `review` menunggu pemeriksaan editorial oleh agent. Periksa still tiap adegan, audio, sinkron subtitle, kredit, fakta dan identitas. Bila lulus, jalankan `approve ID "catatan pemeriksaan"` untuk mencatat sukses. Bila belum dapat menilai suara atau gambar, laporkan keterbatasan dan pertahankan review. Syarat penyerahan meliputi status `success`, hasil `qa` dengan `technical: passed`, pemeriksaan manual, MP4, dan `description.txt` yang lengkap. Periksa setidaknya satu gambar dari setiap adegan untuk memastikan foto dan potongan klip sesuai konteks. Biarkan edisi sukses sebelumnya sebagai catatan publikasi lokal untuk deduplikasi. Jika tidak ada materi yang layak saat ini, simpan `sources.md` dan `status.json` dengan status `no_update` atau `partial` sesuai hasil riset.
