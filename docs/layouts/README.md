# Contoh layout tema

Setiap gambar menampilkan satu template dalam empat format berurutan: 9:16, 4:5, 1:1 dan 16:9. Contoh memakai watermark kanan-atas, lower-third narasumber dan zona aman Reels untuk 9:16. Visualnya hanya ilustrasi.

| Template | Gaya | Contoh |
| --- | --- | --- |
| `klasik` | Header atas, judul besar, visual di tengah, subtitle dan kredit di bawah. Tampilan bawaan v1.1. | ![klasik](klasik.png) |
| `sorot` | Visual layar penuh dengan gradasi gelap, label berwarna dan judul di bagian bawah. | ![sorot](sorot.png) |
| `kartu` | Latar terang, visual di dalam kartu membulat, judul tebal di bawah visual. | ![kartu](kartu.png) |

Untuk melihat tema proyek sendiri dengan sampul dan logo proyek:

```powershell
node video/news_agent.mjs theme template sorot
node video/news_agent.mjs theme preview
```

Hasilnya ada di `project/branding/theme-preview.png`. Pilihan lain ada di [TOOLS.md](../../TOOLS.md) bagian `theme`.
