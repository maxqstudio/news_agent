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
project
pref
pref voice Ardi
source 'RSS tambahan' 'https://www.antaranews.com/rss/dunia.xml'
doctor
help
```

Gunakan init sekali bila installer belum membuat proyek. setup menampilkan pengaturan. source tanpa argumen menampilkan daftar tambahan. pref menerima satu pasangan kunci dan nilai. voice memakai Gadis atau Ardi, fit memakai cover atau contain, subtitle memakai normal atau large. seconds adalah target 5–180 detik. audience, category, region, platform dan tone adalah arahan editorial. Preferensi disalin ketika edisi dibuat. category juga dipakai untuk kueri Google News bawaan.

## Riset

| Perintah | Hasil |
| --- | --- |
| `discover [kata]` | Gabungan RSS, Google News dan tren ID/US, maksimal 10 kandidat, token dan sumber gagal |
| `rank [token]` | Rincian skor dan tautan pembanding dalam snapshot |
| `dedup 'judul'` | Kandidat duplikat dari edisi sukses |
| `verify URL URL [URL ...]` | Perbandingan 2–5 halaman, tanggal, kutipan kerja dan angka |
| `find-footage 'topik' [URL]` | Kandidat web, YouTube, Google News dan halaman asli |
| `trending ID`, `trends US` | Tren pencarian regional |
| `scan [kata]`, `search 'topik' ID 1` | RSS atau Google News satu hari |
| `web 'kata'`, `article URL`, `top URL 'selector'` | Pencarian, artikel, urutan daftar HTML |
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
scene ID 1 judul label narasi penerbit URLartikel assets/file.mp4 kredit URLvisual 0 5
style ID 1 contain normal
caption ID 'Ringkasan'
validate ID
preview ID
thumbnail ID 1
render ID
qa ID
approve ID 'Hasil pemeriksaan manual'
```

Pilih build **atau** start. Build hanya membuka edisi dari snapshot. Agent melanjutkan verifikasi, naskah, scene dan render. Perbarui key candidate-N dengan URL penerbit. Gunakan URL identik di story dan scene. Dua angka terakhir scene adalah offset lokal dan timecode asli dalam detik. Untuk foto boleh dihilangkan. Ulang nomor adegan untuk mengganti isinya.

## Pemulihan dan pemeliharaan

- `status [ID]` ringkas, `report ID` lengkap.
- `retry ID` mengulang QA jika MP4 sudah ada, atau melanjutkan render dengan cache VO.
- `revise ID 'alasan'` menyimpan render belum disetujui dalam review-UUID sebelum revisi. Gunakan style atau scene lalu retry.
- `draft ID 'naskah'` lalu `finish ID partial 'alasan'`. Status lain adalah failed dan no_update.
- `cleanup 7` menghitung snapshot lama. `cleanup 7 apply` menghapus hanya snapshot yang berumur lebih dari tujuh hari. Simpan token yang masih diperlukan sebelum pembersihan.
- `update` memperbarui checkout main yang bersih. Lihat [instalasi](INSTALL.md).
