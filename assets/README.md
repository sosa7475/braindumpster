# Assets

Drop the following into this directory before shipping:

- `icon.png` (1024×1024) — app icon
- `adaptive-icon.png` (1024×1024) — Android adaptive foreground
- `splash.png` (1242×2436 or larger) — splash screen
- `favicon.png` (48×48) — web favicon
- `fonts/SpaceMono-Regular.ttf`
- `fonts/Fraunces-Regular.ttf`
- `fonts/Inter-Regular.ttf`

After dropping fonts, re-enable `useFonts` in `app/_layout.tsx` and update
`lib/theme.ts` to reference the brand families.

After dropping images, restore the `icon`, `splash.image`, `adaptiveIcon`, and
`web.favicon` fields in `app.json`.
