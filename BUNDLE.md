# Bundle siap-upload — repo publik Muse-Rendering/remotion-cartoon3d-ultra

Upload SEMUA file berikut ke root repo (struktur path persis), lalu workflow
"Render Cartoon 3D Ultra (15 worker paralel)" jalan otomatis saat push ke main
(atau jalankan manual dari tab Actions). Hasil akhir: artifact `video-final`
berisi `video.mp4` (15.000 detik, 450 frame, terverifikasi ffprobe di job merge).

## Daftar file
- `.github/workflows/render.yml`
- `.gitignore`
- `README.md`
- `package.json`
- `package-lock.json`
- `remotion.config.ts`
- `tsconfig.json`
- `src/index.ts`
- `src/Root.tsx`
- `src/Cartoon3DUltra.tsx`
- `src/scene.ts`
- `public/backsound.wav`
- `hyperframes/index.html`
- `scripts/build-scene.py`
- `BUNDLE.md` (file ini, boleh ikut)

JANGAN upload: `node_modules/`, `preview/`, `out/`.
