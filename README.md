# chiamakaemmanuel.design

Next.js (App Router), TypeScript, Tailwind and Motion.

```bash
npm install
npm run dev
```

## Add a UI design to the gallery

1. Drop the image into `content/gallery/`
2. Add one line to `content/gallery/gallery.json`

```json
{ "file": "my-shot.png", "title": "My shot", "tags": ["Mobile"] }
```

The gallery is a bento board: each design sits in the shape closest to its own width and height (see `components/GalleryGrid.tsx`). There are no filters.

## Add a product to Playground

Add an entry to `content/playground.json`. `image` is a path such as `assets/chopbetter/cover.png`.
Remove `"draft": true` once the details are real.

## Edit words

- Home: `content/home.json`
- About: `content/about.json`
- Links and meta tags: `content/site.json`
- Case studies: `content/case-studies/*.mdx`

## Contact form

Without any setup, sending opens the visitor's email app with the message filled in.
To have messages arrive in your inbox directly, add `RESEND_API_KEY` in Vercel
(sign up at resend.com with the address that should receive them).

## The collage

The pieces and their positions live in `lib/collage.ts`. Images are in `content/assets/collage/`.
Drop in a new cut-out (transparent PNG) and add one `piece(...)` line.

## Deploy

`npm run build` makes the optimised images first (`scripts/media.mjs`, from `content/`), then builds the site. On Vercel the default
Next.js settings work as they are. The footer game's gunshot sound is CC0 (BigSoundBank, Joseph Sardin), so no credit line is needed.
