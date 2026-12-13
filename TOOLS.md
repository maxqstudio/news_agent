# Referensi CLI

Gunakan awalan `node video/news_agent.mjs` untuk setiap baris. Kurung siku berarti opsional. ID berformat YYYY-MM-DD/HHMM dalam WIB. Gunakan petik tunggal PowerShell untuk teks dan URL. Keluaran utama JSON. Pesan diagnosis juga dapat muncul di terminal.

## Identitas dan preferensi

```text
setup
init 'Nama media' 'Judul layar' '#Tagar'
brand bio 'Ringkasan media'
brand profile 'C:\Media\profil.png'
brand cover 'C:\Media\sampul.jpg'
brand name 'Nama baru'
brand title 'Judul baru'
brand hashtags '#Tagar'
brand logo 'C:\Media\logo.png'
theme
theme template sorot
theme format 4:5
theme color accent '#E63946'
theme font heading Poppins
theme font body 'C:\Fonts\Merek.ttf'
theme logo kanan-atas
theme watermark kanan-atas 0.8
theme date footer
theme safezone reels
theme reset
theme preview
lexicon
lexicon 'BMKG' 'be em ka ge'
lexicon 'WIB' off
lexicon test 'Gempa terjadi pukul 09.15 WIB'
project
pref
pref voice Ardi
source 'RSS tambahan' 'https://www.antaranews.com/rss/dunia.xml'
searxng 'http://127.0.0.1:8080'
searxng off
organize
organize apply
doctor
help
```

Gunakan init sekali bila installer belum membuat proyek. setup menampilkan pengaturan. source tanpa argumen menampilkan daftar tambahan. pref menerima satu pasangan kunci dan nilai. voice memakai Gadis atau Ardi, fit memakai cover atau contain, subtitle memakai normal atau large. seconds adalah target 5–180 detik. audience, category, region, platform dan tone adalah arahan editorial. Preferensi disalin ketika edisi dibuat. category juga dipakai untuk kueri Google News bawaan.

theme mengatur tampilan video sekali per proyek. Template: klasik (tampilan v1.1), sorot (visual layar penuh, judul di bawah) dan kartu (latar terang, visual dalam kartu). Format: 9:16, 4:5, 1:1, 16:9. Warna: background, panel, accent, text, muted, line dalam #RRGGBB. Font: Arial, Inter, Montserrat, Poppins, Oswald, Bebas Neue, Plus Jakarta Sans, Roboto, Lato, Anton, Open Sans (font Google diunduh saat render) atau file TTF/OTF/WOFF yang disalin ke branding. Logo memakai brand logo, atau foto profil bila kosong. watermark menaruh logo transparan di pojok visual (kiri-atas, kanan-atas, kiri-bawah, kanan-bawah atau tidak; opasitas 0.1–1, bawaan 0.8). date menaruh tanggal di header, footer atau tidak sama sekali. safezone reels (bawaan untuk 9:16) mengikuti zona aman Reels Meta: judul dan subtitle berada di atas 35% bawah layar, catatan visual dan sumber di atas 20% bawah, sisi 6%, sehingga tidak tertutup nama halaman dan caption Facebook. Pada mode ini subtitle tampil di bagian bawah visual dan watermark selalu di pojok atas. safezone tidak memakai tata letak penuh tanpa zona aman. Ganti template mengembalikan warna dan font ke bawaan template itu. theme preview membuat `project/branding/theme-preview.png` dari sampul proyek dan melaporkan peringatan kontras. Tema disalin ke edisi saat dibuat; edisi yang dibuat sebelum tema dipilih memakai tema proyek saat render.

lexicon menyimpan ejaan lisan di `project/lexicon.json` dan menimpa bawaan `video/lexicon.json`. Pencocokan memakai kata utuh dan peka huruf besar. off mematikan entri. Ejaan lisan hanya untuk VO; subtitle dan layar tetap memakai teks narasi. Bila urutan kata TTS tidak bisa dipetakan, subtitle memakai teks TTS dan muncul peringatan saat render.

## Riset

| Perintah | Hasil |
| --- | --- |
| `discover [kata]` | Gabungan RSS, Google News, SearXNG (bila aktif), dan tren ID/US, maksimal 10 kandidat, token dan sumber gagal |
| `rank [token]` | Rincian skor dan tautan pembanding dalam snapshot |
| `dedup 'judul'` | Kandidat duplikat dari edisi sukses |
| `verify URL URL [URL ...]` | Perbandingan 2–5 halaman, tanggal, kutipan kerja dan angka |
| `find-footage 'topik' [URL]` | Kandidat web, SearXNG videos (bila aktif), YouTube, Google News dan halaman asli |
| `trending ID`, `trends US` | Tren pencarian regional |
| `scan [kata]`, `search 'topik' ID 1` | RSS atau berita satu hari (SearXNG bila aktif, fallback Google News) |
| `searx 'kata' [general|news|videos|images]` | Pencarian langsung lewat SearXNG lokal opsional |
| `web 'kata'`, `article URL`, `top URL 'selector'` | Pencarian web (SearXNG bila aktif, fallback DuckDuckGo), artikel, urutan daftar HTML |
| `search-video 'kata'`, `history [kata]` | Video atau riwayat edisi |

## Produksi

Jalur utama Hermes memakai orchestrator. Gunakan salah satu bentuk run sesuai permintaan pengguna.

```text
run 'topik atau URL' [tanggal HH00]
run --pick nomor token
resume ID
resume ID checked nomorThumbnail
logs ID
cancel ID
```

Run tanpa argumen menghasilkan shortlist. Setelah run dengan topik, ikuti next, isi data editorial memakai perintah di bawah, lalu resume. Hanya gunakan checked setelah memeriksa preview. Perubahan manifest memerlukan preview baru. Status dan log disimpan di folder edisi dalam workflow.json dan events.jsonl. Cancel berlaku di antara tahap dan mempertahankan file. Untuk edisi yang dikelola orchestrator gunakan resume sebagai pengganti render langsung.

Perintah tingkat rendah untuk input dan produksi manual

```text
slot [tanggal HH00]
build nomor token
start 'topik manual' [tanggal HH00]
show ID
feed ID nama URL status
story ID key judul URL terbit dipilih perkembangan bukti
video ID URL
photo ID URL
import ID file
inspect ID assets/file.mp4 1 3
clip ID assets/file.mp4 5 12
scene ID 1 judul kategori narasi penerbit URLartikel assets/file.mp4 kredit URLvisual 0 5
speaker ID 1 'Nama Narasumber' 'Jabatan' 2 6
speaker ID 1 hapus
visual ID 1 'Kategori' 'Catatan visual atau konteks arsip ≤150 karakter' 'Kredit singkat ≤85 karakter'
style ID 1 contain normal
caption ID 'Ringkasan'
claim ID 'BMKG mencatat gempa M5,6 pukul 09.15 WIB' 'https://www.bmkg.go.id/...' 'https://www.antaranews.com/...'
claim ID
claim ID hapus 2
validate ID
preview ID
thumbnail ID 1
render ID
qa ID
approve ID 'Hasil pemeriksaan manual'
```

speaker menampilkan lower-third nama (≤40 karakter) dan jabatan (≤60 karakter) narasumber pada adegan itu. Dua angka terakhir opsional: detik mulai dalam adegan (bawaan 0,5) dan durasi tampil (bawaan sampai akhir adegan). Preview selalu menampilkannya penuh. Nama narasumber yang belum ada di claim ledger memberi peringatan.

Claim ledger: setiap angka dan kutipan langsung dalam narasi wajib muncul di teks salah satu klaim, atau validate gagal. Nama berhuruf kapital yang belum tercatat dan klaim satu sumber hanya menjadi peringatan. Angka yang ditulis dengan kata tidak terdeteksi, jadi tulis angka dengan digit. Ledger masuk ke `sources.md`.

Pilih build **atau** start. Build hanya membuka edisi dari snapshot. Agent melanjutkan verifikasi, naskah, scene dan render. Perbarui key candidate-N dengan URL penerbit. Gunakan URL identik di story dan scene. Dua angka terakhir scene adalah offset lokal dan timecode asli dalam detik. Untuk foto boleh dihilangkan. Ulang nomor adegan untuk mengganti isinya. Isi `kategori` (`label`) maksimal 35 karakter dan gunakan `visual` untuk menaruh catatan/disclaimer visual kecil di bawah video/foto, bukan di header. Bahan kerja disimpan di `project/work/YYYY-MM-DD/HHMM/`, dan saat `approve` hanya `news.mp4` serta `description.txt` yang disalin ke `output/YYYY-MM-DD/HHMM/`.

## Pemulihan dan pemeliharaan

- `status [ID]` ringkas, `report ID` lengkap.
- `retry ID` mengulang QA jika MP4 sudah ada, atau melanjutkan render dengan cache VO.
- `revise ID 'alasan'` menyimpan render belum disetujui dalam review-UUID sebelum revisi. Gunakan style atau scene lalu retry.
- `draft ID 'naskah'` lalu `finish ID partial 'alasan'`. Status lain adalah failed dan no_update.
- `organize` memeriksa folder edisi lama yang masih mencampur bahan kerja di `output/`; `organize apply` memindahkan bahan kerja ke `project/work/` dan menyisakan `news.mp4` + `description.txt` di folder unggahan.
- `searxng` menampilkan status SearXNG lokal opsional. `searxng 'http://127.0.0.1:8080'` mengaktifkannya (aktifkan format `json` di konfigurasi SearXNG; HTTP hanya untuk localhost/loopback, HTTPS untuk host luar). `searxng off` menonaktifkannya kembali.
- `cleanup 7` menghitung snapshot lama. `cleanup 7 apply` menghapus hanya snapshot yang berumur lebih dari tujuh hari. Simpan token yang masih diperlukan sebelum pembersihan.
- `update` memperbarui checkout main yang bersih. Lihat [instalasi](INSTALL.md).
