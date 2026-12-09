# Mendi hero video for the website

Current cover cut: 10.8 seconds. The 9.6-second scenario ends on “When should each dose be taken?”, followed by a 1.2-second fade back to the opening search screen. 1902×1290, 30 fps. The original black device rims and transparent space around/between all three phones are retained. The PNG source hero is unchanged.

Canonical output folder: `/Users/kate/Desktop/mukha-design-portfolio/assets/images/mendi/`.

- `mendi-case-hero-motion.webm`: VP9 lossless encoding with alpha, about 3.4 MiB. Use for Chromium/Firefox.
- `mendi-case-hero-motion.mov`: HEVC with Alpha, about 3.2 MiB. Use for Safari/WebKit.
- `mendi-case-hero-motion.poster.png`: poster/fallback with alpha.

Use a `<video autoplay muted loop playsinline preload="metadata">`, `width:100%;height:auto`, and the transparent poster. Choose HEVC with Alpha on Safari/iOS, WebM elsewhere; a browser may support HEVC color decoding without supporting its alpha plane, so `canPlayType('video/mp4')` alone is not a sufficient alpha test. Production hosting should serve video byte ranges for seeking. No deployment was performed.

For pixel-sharp rendering, avoid enlarging beyond the available native pixel dimensions. On a DPR=2 display, 1902 video pixels correspond to 951 CSS pixels across the entire composition; the original 1901-pixel screenshot has essentially the same display-size limit. Changing CSS size changes apparent sharpness independently of the encoding quality.

Quality validation:
- Fresh animation capture at 3× (1179×2556), downsampled once into the left display of the 1902×1290 composition.
- Pre-compression compositions saved as PNG. WebM encoded from those PNGs, not from an already-compressed MOV.
- Compared decoded final-frame RGB against its matching pre-compression PNG on opaque pixels. WebM PSNR 57.50 dB / mean absolute RGB error 0.012 of 255; HEVC PSNR 50.57 dB / mean absolute RGB error 0.497 of 255. Color subsampling/conversion prevents claiming pixel-identical RGB despite the lossless VP9 encoding setting.
- Sampled the fade in both decoded files. Gap alpha stays 0, the display stays opaque, and the WebM opening and closing frames match exactly.
- The MOV explicitly tags BT.709 primaries and matrix with the sRGB transfer curve. Schedule frames use the muted dosage label and dark button fill from the Figma reference.
- Local Chrome playback confirmed at 1902×1290, 10.8 seconds, without a video error. Native decoded HEVC alpha checked; no physical Safari-device playback test was performed.
- Metrics are in `quality-report.json`. These measurements describe the sampled final frame and do not guarantee that all frames or every presentation/browser scaling mode are identical to PNG.

Preview/comparison: `/case-motion/video/preview.html`. “Стык цикла” plays from the hold before the fade. Video/reference frame controls and selectable background colors are also available. The preview loads the small file into a Blob so it can seek even on the basic local preview server without Range support. That preview behavior is not required on normal production hosting.

To rebuild after capturing the current timeline:
1. `python3 case-motion/export-portfolio.py` — HEVC-alpha master and pre-compression PNGs.
2. Use bundled Python with Pillow to run `case-motion/export-web.py` — WebM and decoded-alpha check. FFmpeg is expected under `/private/tmp/mendi-video-tools/imageio_ffmpeg/binaries/` (install imageio-ffmpeg there if the temporary tool folder has been cleared).
