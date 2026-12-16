---
name: hemat-vercel
description: Audit dan perbaiki project Vercel Pak Choy supaya kuota Hobby (Fluid Active CPU, Image Optimization, Edge Requests, deploy 100/hari) tidak cepat habis. Pakai saat Pak Choy mengetik /hemat-vercel, mengeluh kuota/CPU Vercel hampir penuh, atau minta optimasi toko/web Next.js di Vercel.
---

# Hemat Vercel

Jawab Pak Choy singkat, bahasa Indonesia santai. Kerjakan berurutan, laporkan temuan + hasil.

## 0. Tentukan target
- Argumen = nama project/repo (mis. `bgy-store`, `bmedia`, `spmb`). Kalau kosong, cek pemakaian semua project dulu.
- Pakai MCP Vercel (`list_projects`, `get_project`, `list_deployments`, `get_runtime_logs`, `filter_project_envs`) bila tersedia. Kalau repo belum ada di sesi, tambahkan dengan `add_repo`.
- Ingat: kuota Hobby dihitung jendela 30 hari bergulir. BGY utama sudah di Cloudflare, jangan dipindah balik.

## 1. Cek dari luar (tanpa ubah apa pun)
Jalankan untuk halaman utama dan 1–2 halaman produk/detail:
```bash
curl -sI https://DOMAIN/ | grep -iE 'x-vercel-cache|cache-control|age'
```
- `x-vercel-cache: MISS` + `no-store` di setiap kunjungan = halaman dirender ulang tiap dibuka → boros CPU.
- `HIT`/`PRERENDER`/`STALE` = aman.

Hitung gambar optimizer:
```bash
curl -s https://DOMAIN/ | grep -oE '_next/image\?url=[^"]*' | grep -oE 'w=[0-9]+' | sort -t= -k2 -n | uniq -c
```
Lebar di atas 828 untuk kartu/thumbnail = boros.

Cari gambar asli yang besar (>100 KB): ambil semua URL gambar di HTML, `curl -sI` tiap URL, urutkan `content-length`.

## 2. Checklist kode (Next.js)
1. **Halaman publik statis/ISR**: `export const revalidate = 86400` (atau lebih), bukan `force-dynamic`. Jangan baca `cookies()`/`headers()` di halaman publik kecuali perlu. Edit admin cukup `revalidateTag`/`revalidatePath`.
2. **`unstable_cache` / fetch**: beri `revalidate` panjang + tag.
3. **Middleware**: batasi `matcher` hanya ke rute yang perlu (mis. `/admin/:path*`), jangan semua request.
4. **`next.config` images**:
   ```js
   deviceSizes: [360, 414, 480, 640, 828],
   imageSizes: [64, 96, 128, 160, 240, 320],
   minimumCacheTTL: 60 * 60 * 24 * 365,
   ```
5. **`<Image>`**: isi `sizes` sesuai lebar kartu, `quality={70}`, `loading="lazy"` untuk di bawah layar, `priority` hanya cover utama. Thumbnail kecil (<100px) boleh `unoptimized`.
6. **Gambar sumber**: ubah PNG/JPG besar jadi WebP lebar ≤800 px kualitas ~80 (Pillow: `im.save(out,'WEBP',quality=80,method=6)`). Jangan hapus file lama sebelum semua referensi diganti.
7. **API/cron**: hindari polling/cron tiap menit; gabungkan, cache hasilnya, atau pindah ke Supabase/Cloudflare.
8. **Route OG image**: beri `Cache-Control` panjang (mis. sehari).
9. **Bot**: cek `robots.txt`; blokir crawler AI/agresif bila log menunjukkan lonjakan.

## 3. Ubah & tayangkan
- Kerjakan di branch kerja, `npm ci` + `next build` harus lolos.
- **Satu push ke `main` saja** untuk semua perubahan (kuota 100 deploy/hari dipakai bersama). Jangan commit kosong / redeploy berulang.
- Setelah live, ulangi cek langkah 1 dan bandingkan sebelum/sesudah.
- Ganti `cover_path` produk lewat Supabase/MCP Kreacy, lalu `refresh_store`.

## 4. Kalau masih mepet
Urutan opsi: optimasi lagi → pindah halaman statis ke Cloudflare (gratis) → Cloudflare Workers Paid $5 → Helipod (Rupiah, isi saldo). Sebutkan biaya, jangan pindah tanpa persetujuan Pak Choy.

## 5. Laporan
Tabel singkat: temuan → perbaikan → hasil (angka sebelum/sesudah). Tutup dengan apa yang perlu dicek Pak Choy (grafik Usage Vercel besok).
