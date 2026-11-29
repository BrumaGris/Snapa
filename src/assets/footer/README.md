# Footer images

The Footer background is the full-bleed photo fill on the `Footer` frame,
with the red tint layered on top in CSS (`Footer-overlay`).

Export **only the photo fill** (the `IMAGE` fill of each `Footer` frame, with
its Figma grade applied), not the whole frame with text, and not the gradient
overlay:

- `Footer-bg-desktop.png` — Desktop frame (1920 × 1080). Export at 2× if the
  source permits.
- `Footer-bg-tablet.png` — Tablet frame (768 × 1024).
- `Footer-bg-mobile.png` — Mobile frame (375 × 812).

Keep exactly these names and the `.png` extension (case-sensitive for
deployment). Missing versions fall back to the next available size and finally
to the dark CSS background.
