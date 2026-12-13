---
name: news-agent
description: Perintah /news-agent untuk bantuan, membuat video berita dari topik atau URL, memantau dan melanjutkan produksi lokal.
---

# /news-agent

Untuk help atau tanpa argumen, tampilkan isi HELP.md di root proyek melalui `node video/news_agent.mjs help`. Untuk help tools jalankan `node video/news_agent.mjs help tools`. Jangan jalankan setup atau produksi untuk bantuan.

Untuk perintah lain ikuti AGENTS.md dan .agents/skills/news_agent/SKILL.md dari root proyek. Teruskan maksud dan argumen pengguna. Bila pengguna menjalankan `run` tanpa topik, cari shortlist berita terlebih dahulu dan tunggu pilihan pengguna sebelum memulai produksi. Bila pengguna menyebut judul/topik atau URL langsung, mulai produksi melalui orchestrator (`run`) lalu cari perkembangan terbaru dan kerjakan tahap editorial sampai selesai.
