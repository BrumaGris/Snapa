# BigPrint images

Put the three **PNG image exports** from the `BigPrint-img` layer in this directory:

- `BigPrint-desktop.png` — desktop frame (1920 × 1080), photo area 915 × 1020 CSS pixels; export at 2× (1830 × 2040) if the original permits.
- `BigPrint-tablet.png` — tablet frame (768 × 1024), photo area 728 × 504 CSS pixels; export at 2× (1456 × 1008).
- `BigPrint-mobile.png` — mobile frame (375 × 812), photo area 355 × 370 CSS pixels; export at 2× (710 × 740).

Export **only the photo rectangle** from each design, not the whole frame with text. Keep exactly these names and `.png` extension (case-sensitive for deployment). The site loads the corresponding file via `<picture>`; missing versions temporarily fall back to another available size, and finally to the existing Slider photo. No source-code changes needed after adding the three files.
