# Architecture — Christmas QR Tree

## Design
- **Movement:** A storybook night-sky scene — deep midnight fir-green sky, warm gold starlight, falling snow. The tree is the hero, centred like a village-square Christmas tree.
- **Core principles:** The tree must feel hand-drawn and festive from the front; from above it must resolve into a *pure, honest* QR code (black modules on white, quiet zone intact) with no decoration over the code.
- **Color philosophy:** Dark evergreen night backdrop so every tree style's palette pops; the QR plate is deliberately plain white/black for camera reliability.
- **Layout paradigm:** Full-viewport stage with the tree centred; a frosted-glass control panel docks to the left on desktop and stacks below on mobile. No boxed card around the scene.
- **Signature elements:** Twinkling garland lights, glossy baubles with highlights, wrapped presents at the base, and the morph itself — baubles and lights fly from the branches into QR modules.
- **Interaction:** Pick a style and the tree re-grows in that palette; toggle baubles/snowfall live; press "View from top" and the tree dissolves into the QR code.
- **Animation:** Canvas-driven, 60fps. Morph uses staggered per-particle easing with arcing paths (~1.6s). Star pulses, lights twinkle, snow drifts.
- **Typography:** Fraunces (display serif) for headings, Inter for controls.
- **Brand essence:** "Your link, grown into a Christmas tree — then seen from above, it's a QR code." Warm, playful, magical.
- **Signature color:** Fir-gold `#f5c451` (the star).

## Technical architecture
- Single-page static React app (no server/db needed). Vite + Tailwind, canvas 2D for the tree.
- `client/src/lib/treeStyles.ts` — ten style definitions (palettes, bauble/garland colors, special effects flags).
- `client/src/lib/qr.ts` — builds the QR module matrix for a URL via the `qrcode` package (error-correction level M), and renders a clean downloadable PNG.
- `client/src/components/ChristmasTreeCanvas.tsx` — seeded particle system: front-view tree (tiered boughs, garland, baubles, star, presents, snowfall) whose particles morph into QR module positions in top view. At morph completion it draws a crisp module grid so the code stays scannable.
- `client/src/pages/Home.tsx` — layout, link input (default `https://www.youtube.com/`), style picker, baubles/snowfall toggles, view switch, download/copy actions.
- QR encodes exactly the URL in the link field; default is `https://www.youtube.com/`.
