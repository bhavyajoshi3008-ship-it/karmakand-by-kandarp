# Karmakand by Kandarp — Website

A 4-page, mobile-first website for **Kandarp Pathak, Vasad** in English, Hindi and Gujarati, with a saffron manuscript theme.

| Page | What it shows |
|------|---------------|
| Introduction | Hero, 3D animated ceremonies carousel, About, Academic Qualifications showcase, why families trust us, main seva, WhatsApp enquiry form, contact |
| Karmakand | 48 services in 5 groups (Yajna, Shanti, Sanskar, Path/Katha/Pooja, Shraddha). Search and filter. |
| Jyotish | 10 Jyotish services, a rashi chakra, rashi name letters, and a kundali request form |
| Gallery | Photo & video grid with category/video filters and a full-screen viewer with video playback & swipe |

There is no build step. Open `index.html` in a browser, or upload the whole folder to any static host (Netlify, GitHub Pages, Firebase Hosting, cPanel and so on).

## Adding gallery photos & videos
1. Copy photos (`.jpg`, `.png`, `.webp`) or videos (`.mp4`, `.webm`) into the `gallery` folder. Each sub-folder is a category:
   `gallery\yagna\`, `gallery\shanti\`, `gallery\pooja\`, `gallery\sanskar\`, `gallery\shraddha\`, `gallery\katha\`, `gallery\jyotish\`
   (you can also make new folders, and optional video posters go in `gallery\posters\`).
2. Name each file the way you want its caption to read, e.g. `navchandi-yagna-vasad-2026.jpg`.
3. Double-click **`Update-Gallery.bat`**. It rebuilds `gallery/gallery-data.js` while preserving existing custom trilingual captions and video posters.
4. Upload the site again.

## Changing the phone number or default language
Edit `js/i18n.js` → `KK_CONFIG` (`phone`, `phoneDisplay`, `defaultLang`).
You can link straight to a language with `index.html?lang=gu` or `?lang=hi`.

## Editing services
All services, in all three languages, are in `js/services.js`.

## Files
- `index.html`: page shell, top bar, bottom navigation
- `css/style.css`: manuscript theme and glass icons
- `js/app.js`: routing, language switch, rendering, WhatsApp links, lightbox
- `js/i18n.js`: settings and all UI text (EN / HI / GU)
- `js/services.js`: service catalogue
- `js/icons.js`: Lucide icon subset (ISC licence) and WhatsApp glyph
