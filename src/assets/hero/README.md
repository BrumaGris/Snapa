# Исходная графика Hero

`hero-logo.svg` экспортирован из Figma-узла 6033:198 без изменения вектора:
viewBox 0 0 41 31, цвет #FFFDFF. HeroHeader автоматически подключает этот файл.

Исходные PNG сохранены и подключены как фоновые изображения без интерфейса:

- `hero-desktop.png` — Desktop, 1920 × 1080 (Figma 6010:735).
- `hero-tablet.png` — Tablet, 768 × 1024 (Figma 6010:835).
- `hero-mobile.png` — Mobile, 375 × 812 (Figma 6010:836).
- `hero-logo.svg` — исходный вектор Hero-logo 6033:198 (41 × 31).

Размеры оригиналов сохранены; искусственное увеличение и снимки фреймов вместо
фотографий не используются. HeroMedia переключает изображения через picture по
тем же брейкпоинтам, что и CSS. Vite формирует URL с учётом base GitHub Pages.
Также поддерживаются AVIF, WebP, JPG и JPEG с теми же именами.

Шрифт General Sans Medium скачан с официального Fontshare:
https://api.fontshare.com/v2/fonts/download/general-sans
Локальные WOFF2 и лицензия FFL находятся в public/fonts.
