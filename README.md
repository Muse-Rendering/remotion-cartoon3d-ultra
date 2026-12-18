# 🎬 Remotion Cartoon 3D Ultra

Video kartun 3D **ultra realistic** 15 detik (1080×1920, 30fps, 450 frame) —
karakter berambut spike hitam-abu, kacamata putih, headphone putih berjalan di
lanskap Kawah Ijen (danau turquoise, rumput/bunga rimbun, kerikil detail,
golden hour) dan menemukan **kristal sulfur bercahaya** di akhir.

Scene dibangun prosedural dengan **Three.js** di dalam **Remotion**, dirender
paralel **15 worker GitHub Actions** (repo publik, WebGL software `--gl=swangle`),
lalu digabung + backsound prosedural bebas hak cipta dan diverifikasi ffprobe
tepat 15.000 detik.

## Render
- Otomatis: push ke `main` atau jalankan workflow **Render Cartoon 3D Ultra**
  manual dari tab Actions. Hasil akhir ada di artifact `video-final`.
- Lokal: `npm ci && npm run render`

Dikelola Zombie untuk DIVERGENT CoZ · akun rendering Muse-Rendering.
