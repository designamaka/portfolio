# Phase 1 content notes

Pulled from https://chiamakaemmanuel.design on 1 December 2026. The sitemap lists six pages (home, about, four case studies) and the site's internal links point to no others.

Text is saved as it appears on the live site, typos included. Nothing below has been fixed yet unless it says so.

## What is here

| File | Contents |
| --- | --- |
| `site.json` | Name, role, links, meta tags, navigation labels |
| `home.json` | Home sections in live order |
| `about.json` | About sections in live order |
| `case-studies/*.mdx` | One file per case study |
| `assets/` | 69 images and videos by page, about 87 MB |
| `assets/manifest.json` | Where each file came from |

Alt text is blank. The live site has almost none, so I will write it during the build for you to check.

## Decisions made (1 December 2026)

- Testimonials are removed from the site. The old text and avatars are kept in `archive/`, unused.
- ChopBetter is presented as an AI product. Still open: the case study section "The generator rules, not a language model" says the opposite.
- The playground images are Chiamaka's own work.
- Contact form messages go to Chiamaka's email.
- UX Audit AI details come after the build starts. Its card waits as a clearly marked draft.
- The new design has to be far better than the current site.
- No colourful UI: black, white and grey, with colour only inside photos and screens. The shop and rabbit hole concepts were rejected.
- Current direction: follow the structure of the reference closely (top nav, short intro, collage, client strip, project tiles, archive, interactive footer), in black and white, with your own content. Navigation is Work, Playground, Gallery, About, Contact.
- Collage: cut-outs come from your photos and illustrations. The chrome chess queen is a 3D render made for this site.
- The home intro and section descriptions are new draft wording. Please edit anything that does not sound like you.

## Layout round (1 December 2026, evening)

- Text is on hold by request. Only labels needed for new things were added.
- Header reads "Amaka", with sun and moon buttons beside the socials.
- Collage is in colour: framed photo, four of your photos, a film camera (3D render), chess queen, "Gratitude" by Brandon Lake (the track your About page links to), a Ravo UI sticky note and a She Flourishes notebook.
- Sections have titles on top. Clients are a fixed grid. "The archive" became "UI designs".
- Playground: ChopBetter, UX Audit AI, Ravo UI. Reborn UI left out on purpose.
- UX Audit AI wording comes from your project brief; Ravo UI wording from its own site. Tools listed for both come from your earlier sessions. Please confirm them.
- Footer is a 3D shooting range (three.js, loaded only when you get near it).
- Still needed: a UX Audit AI screenshot and link, and the ChopBetter tools.

## Simplify round

- No card styling. Small section titles. Header is one row with a 16px "Amaka".
- Selected work is the staggered two column grid again.
- The 3D range is gone; the footer game is a small ten target aim trainer on a chess-style board.
- Hero is photographs only (yours, brightened and sharpened). Camera, queen, record, sticky note and notebook are removed.

## Build notes

- Gallery (replaced): the Dribbble shots were removed (kept in content/archive/dribbble and content/archive/dribbble-gallery.json; the footer still links to Dribbble). The gallery now holds 26 of the designer's own pieces from the Framer playground collage and the Figma file "Randoms" (game UI, Bloome game screens, isometric building, Meridian, Ovidia, Synth dashboard, dashboard cards, illustrations, icon sets, face shapes). Each is cut out with no frame and shown on its own background colour (`bg` in content/gallery/gallery.json; `fit: cover` only for full-bleed art). Tags: Mobile, Web, Dashboard, Illustrations. The grid is a six column bento with square cells; each design sits in the shape closest to its own width and height (4:3 features, 3:2, 2:1 strips, squares), see `blocks` in components/GalleryGrid.tsx. Figma exports were taken at 2x to 4x so nothing is upscaled. Removed on request: Liquid dashboard, Flow CRM dashboard, order tracking flow (blurry map photos). gallery/bento-grid-layout-templates.webp stays only for the Playground card.
- Changed in your text: "4 years" everywhere, "four years in" on About, a comma after "Hey, I'm Chiamaka" and after "I love learning". The home card for ChopBetter now says "with AI".
- Image alt text is newly written. Please skim it.
- Still needed: UX Audit AI details, ChopBetter tools, and a decision on the "not a language model" section.

## Original flags

### 1. Phones see an old version of your home page
Screens under 810px wide get stale content (checked at 390px). This is where the "3+ years" comes from, along with a different set of testimonials.

### 2. Years of experience
- Desktop intro and meta description: "4 years"
- Phone intro: "3+ years"
- About page: "three years in"

Plan: use 4 everywhere, including "four years in" on About.

### 3. Testimonials

| Name shown | Role | Where | Quote begins | Avatar |
| --- | --- | --- | --- | --- |
| Micheal Striker | Full Stack Engineer | Desktop | "Working with Chiamaka stands out" | Anime symbol |
| Anthony T. | Startup Founder | Desktop | "Chiamaka brought both creativity" | Cartoon |
| Blessing O. | Product Manager | Desktop | "…She takes feedback" | Blank silhouette |
| Micheal Striker | Backend Developer | Phone | "One thing I appreciated" | Blank silhouette |
| Maya Thompson | Startup Founder | Phone | "Chiamaka brought both creativity" | Blank silhouette |
| Blessing Osagie | Product Manager | Phone | "…She has a strong eye for detail" | Blank silhouette |

- Anthony T. and Maya Thompson carry nearly the same quote under different names.
- Blessing O. and Blessing Osagie have different quotes.
- Micheal Striker has two quotes and two job titles.
- Is the spelling "Micheal" or "Michael"?

All six are saved in `home.json`, marked `needs-confirmation`. I will only publish the ones you confirm.

### 4. Client logos
I found 16 clients, each with its own name and logo, and no repeat on screen at desktop width or at 390px. The page code does contain several copies of the list, one per screen size, which may be what you saw. If you saw a repeat on screen, tell me where.

### 5. ChopBetter: is it AI?
- Case study summary: "…meal planning and food budgeting with AI"
- Home card: the same line without "with AI"
- Case study section: "ChopBetter's plan builder isn't an AI model"
- A screenshot shows a "Smart Meal Intelligence Engine" badge

### 6. Broken resume link
"Download Resume" on About opens a Google Drive "Page not found". I used your resume link in `about.json`.

### 7. Possibly not yours, or placeholders
- `home/playground/mountain-trail-illustration.png`: is this your work?
- `home/playground/game-ui-screens.png`: your design, or a kit?
- `home/clients/toker-media.png`: a plain letter "T" on grey, is that the real logo?
- Micheal Striker's avatar is artwork from an anime, which you may not have the right to publish.

### 8. Project dates and status
Speedy is dated Jun 26, 2024 and still says "This product is in active development". Still true?

### 9. Repeated images
- Maketmasta uses the order management screen twice.
- The home playground code lists the hospital dashboard card twice (saved once).

## Needed for the build

1. **UX Audit AI** is not mentioned anywhere on the live site. I need its Figma Community link, a screenshot, a short description and the tools used.
2. **ChopBetter tools.** The site does not list what you built it with.
3. **Contact form.** Where should messages go? The simplest option is a form service or an email link.
4. **Templates and tool stack.** Your page list does not mention "Templates Created" or "Some of my favourite tools". Plan: keep both on About.

## Typos and wording (not changed)

Several sentences look like they lost a dash, for example "I love learning the kind that starts with a question".

| Where | Text |
| --- | --- |
| Home intro | "Hey, I'm Chiamaka a Product Designer" |
| Home intro | "polished" used twice in one sentence |
| About | "how systems work products, technology" |
| Testimonial | "timely and efficiently" (a quote, so only change with the author's OK) |
| PostHub | "the foundation PostHub had, which led PostHub to approach me" (meaning unclear) |
| PostHub | "Using a AI" |
| PostHub | "numerous opportunities emerges" |
| PostHub | "The product is needed to support sustainable habits" |
| Maketmasta | "2.Building a Vendor Workspace" |
| Speedy | "principle;Make" and "identity.During" |
| ChopBetter | "That's a real problem a plan that quietly ignores" |
| ChopBetter | "That combination a personal frustration" |
| ChopBetter | "exactly honour what they said budget" (missing break after "said") |
| ChopBetter | "not a feature of it one wrong price" |
| Names | "MaketMasta" and "Maketmasta", "Chopbetter" and "ChopBetter", "Posthub" and "PostHub", "PlaYGround" |

## Skipped on purpose

| Item | Why |
| --- | --- |
| Dotted background (`Rdc7t9…svg`) | Template decoration |
| Avatar mask shape (`ZsTAOu…svg`) | Template decoration |
| Grey silhouette avatar (`gsN36X…jpg`) | Placeholder |
| Figma logo used beside all three templates (`g1cUGq…png`) | Stand-in third-party logo |
| Two social share images (`drRSDt…`, `2pwSi6…`) | Screenshots of the template site, one says "3+ years" |
| Tool and social icons | Third-party marks built into the template |
| Header clock, weather and "DESIGNER" footer widget, "© 2026 - Copyright" | Template chrome |
| Hidden spam-trap form fields | Template plumbing |
| Photo alt text "Vintage Car Under Palm Trees" on all four photos | Template leftover |
| `?via=justinmfarrugia` on the Framer link | Someone else's referral code |

I did not skip anything as a stock photo. The four "Through my lens" photos look like your own phone shots.

## Links checked

Your resume, Dribbble, booking, ChopBetter, Maketmasta, TikTok and Spotify links load. Behance and the three Figma Community links refused my automated check, so please click those once yourself.

## For later

- The ChopBetter demo video is 41 MB. I will compress it for the web.
- This Mac has no GitHub (`gh`) or Vercel command line tool, so Phase 4 will need you to sign in once.

## Hero, step by step

- One section at a time. The hero is first.
- Font is Figtree across the site (not Inter, Geist or Plus Jakarta). Name, hero text and buttons are 14px.
- Phones: a "Menu" button replaces the name and opens Work, Playground, Gallery, About.
- Collage is the colourful one again, plus a pink kettlebell, headphones and a game controller (all 3D renders). Still wanted: a real gym photo.
- Later the same day: back to Inter, with Geist Mono for the nav links. Portrait has a white border. Kettlebell, controller, camera and headphones removed. No new rendered objects.
- Collage pulled closer. Empty white frame waiting for a gym photo (replace `gym(...)` in `lib/collage.ts`). Added a ChopBetter "market list" note.
- The market list became a print of the ChopBetter mascots (from the demo video) with the wordmark; the chrome queen became a tappable mate-in-one board.
- Gym photo added to the collage in black and white. Colour original kept in `archive/gym-original.jpg`.
- Market list is back; the ChopBetter mascot print is kept unused in `archive/`. Hero pieces now have their own hover effects.
- Hero intro rewritten (designer and engineer, shorter); the earlier version is kept in `home.json` as `previous`. The car photo is replaced by the Cebu, Philippines beach photo.
- Second intro paragraph is now about design itself, with no hobby list and no links (the collage already shows those).
- Palm road and golden hour photos left out of the hero (still on About). The hero board is shorter and shrinks with the window so it fits one desktop screen. The intro ends with the "curious about too many things" line again.
- On desktop the intro and board now fill the first screen exactly, so Clients starts below the fold.
- Hero intro wording approved.
- Clients keeps the shared heading and subheading; names are 14px tags sized to their names, wrapping across the full width, with a hover effect that leaves the others as they are.
- Client tag hover is a fill only. Section headings and their subheadings are 16px on every section.
- The Clients section is now headed "Brands", with the line underneath changed to match.
- Gaps between sections are 96px on laptop and 64px on phone.
- Hero intro text and its two buttons are 15px (16px was tried and rejected).
- Selected work tiles no longer show the year.
- Selected work tiles show only the project name. Case study pages have a left-aligned header with the summary and status note, no date, and larger section headings. All screenshots are shown exactly as designed (the grey border crop was tried and undone).
- Case study contents list is now a slim sticky bar under the header, not a side list.
- Case study status note sits under the summary in the header as a blue framed note, like the old site; no date or role is shown.
- Case study title is 26 to 34px and section headings 22px.
- The pull-out line in case studies (for example Capture, Create, Schedule, Learn) is 18px.
- The blue status note is 14px.
- Case study summaries are fuller, written only from each case study text (PostHub, Maketmasta, ChopBetter, Speedy). Title is 24 to 28px and the summary 15px. Please check the wording.
- Demo videos were too soft. ChopBetter is now 1920px wide (16 MB, re-encoded with avconvert Preset1920x1080 from the 41 MB original) and PostHub uses its original file (3.3 MB, 3422px). The older 1280px copies are in archive/video-small.
- Images now use quality 90 everywhere (the optimizer default of 75 was softening them). The ChopBetter demo video is soft in the original recording itself (checked at 3638px: the mouse cursor is visibly upscaled), so a sharper result needs a new recording.
- ChopBetter demo video is lightly sharpened (1920px, 9.5 MB) at the user request; the unsharpened 1920px version is in archive/video-small. The PostHub journal screenshot (06-journal-entries.png) still needs the user crisp version as a file.
- Next project block on case studies is a compact row: label, project name with an arrow, and a 4:3 thumbnail (280px wide on desktop) on the right, uncropped, with separate hover states: the words underline and the arrow moves, the picture zooms and gets an outline (a bigger tile took too much space and a tiny thumbnail looked weird).
- Case study header shows Role and Year (role is new frontmatter: Product Design, and Product Design & Engineering for ChopBetter; please confirm). Work tiles show the role under the title, no year. Speedy and Maketmasta images get a gentle on-screen brightness lift (CSS only, files untouched).
- Roles and years on case studies confirmed by the user (2 December 2026).
- Tile role sits on the right of the title row. On case study pages Role (left) and Year (right) are a thin row under the description and note, above the buttons.
- Roles updated by the user: PostHub and ChopBetter are Product Design + Design Systems; Maketmasta and Speedy stay Product Design. Role and Year sit close together on the left.
- Roles corrected by the user: PostHub is Product Design & Design Systems, ChopBetter is Product Design & Engineering (ampersand, not plus).
- Home work tiles now use brand colour and mark thumbnails with animation: PostHub purple with its arch logo and echo ripples, Maketmasta white with its cart logo and drifting brand-colour dots, Speedy red with its S mark and speed streaks, ChopBetter deep green with its three mascots (cut from the landing page video, saved as chopbetter/mascot-left, mid and right). Hover videos and screens are no longer used on home tiles.
- Home tiles reworked again, no big logos: PostHub (purple, small arch logo, one idea card fanning into X, LinkedIn and Instagram posts, platform names cycling as on its landing page), Maketmasta (navy, sales line drawing itself with order, payout and vendor approval alerts), Speedy (red route with a parcel passing Browse, Select, Confirm, Track), ChopBetter (green, egusi, ogbono, garri and pounded yam ticking onto a week). The cut-out mascots (chopbetter/mascot-*.png) are no longer used.
- Home tiles third round (after the fully illustrated second round was rejected as terrible): PostHub arch logo smaller with echo ripples, glow and float; Maketmasta cart logo smaller on white with drifting brand dots; Speedy S mark at 30% with speed streaks; ChopBetter a small market list whose boxes tick and items cross out, with colourful specks. No big text.
- Home tiles fourth round (PostHub then redone: the earlier liked version with the logo at 32% and echoes that stay between 0.8x and 1.1x of it, no extra small logos); Maketmasta a much smaller cart logo with small coloured squares popping; Speedy has no logo, just a parcel in a hurry with streaking lines; ChopBetter a pencil ticking and crossing out a market list, no dots.
- Home tiles fifth round: hover now shows the original PostHub video, Maketmasta screen, ChopBetter video and Speedy screen over the thumbnail again. PostHub is back to the first brand version (logo 52% with ripples). ChopBetter is a medium market list (38%) ticking and crossing out, no pencil. Maketmasta is only a small cart logo (17%) on white with a soft glow. Speedy is a small S (17%) with light streaks, no box.
- Home tiles sixth round: PostHub logo medium (34%) with ripples; Maketmasta logo cut into 10 parts (content/assets/maketmasta/logo/*, positions in lib/maketmasta-parts.ts) at 30% width: the cart slides in, wheels pop, then the circles with bag, laptop and phone drop on top, 5s loop; Speedy has no logo, a white map pin lands with ripples while light streaks rush by; ChopBetter list ticks every 0.7s on a 5s loop.
- Home tiles seventh round: PostHub logo 25%; Maketmasta logo 22% with a 3.4s loop (cart slides in, wheels pop, seven circles fall and bounce on, then everything leaves together); Speedy is only light lines rushing past (no pin, no logo); ChopBetter is a 7 day by 3 meal grid filling in colour day by day with a budget bar (the market list was dropped because it repeats the hero).
- Home tiles eighth round: ChopBetter is now its own headline (Plan smarter, eat better, spend less) in Plus Jakarta Sans on the light landing page background, key words highlighted yellow, lime and orange, small wordmark top left. The plate, grid, list and mascot ideas were dropped. A switched-off temporary page remains at app/dev/chop and an empty components/ChopOptions.tsx; both can be removed.
- ChopBetter tile final shape (2026-12-02): option C as they liked it, three ticked lines (plan smarter, eat better, spend less) with dark green tick circles, in Plus Jakarta Sans at about 5% of the tile width, on a lime to yellow to orange gradient. The white landing page version and wordmark were rejected.
- ChopBetter tile now on flat forest green (#0a4a26), no gradient: three ticked lines at small size (3.6% of tile width), yellow, lime and orange tick circles, aligned in two columns. Both the warm gradient and the white version were rejected.
- Home tiles ninth round: ChopBetter went back to the market list they preferred "like mad", now a different list each day (Monday, Tuesday, Wednesday) on forest green with a colour tape tab, ticks and cross-outs, and a small week strip lighting today. PostHub is flat PostHub purple (#7c3aed, sampled from its landing page) with a glass pill (transparent fill, glossy white border, white dot and white text) flipping through Instagram, Facebook, X, LinkedIn and TikTok every 0.7s, with the neighbours faded above and below. The logo is no longer on the PostHub tile.
- PostHub tile final shape: one pill only, flat transparent fill, glossy gradient BORDER only (the pill itself must not be glossy), no shadows, white dot and white text in DM Sans (the PostHub landing page font) rolling up through Instagram, Tiktok, X, Facebook and LinkedIn on flat #7c3aed.
- PostHub tile: pill narrowed to 35% of the tile (width only, height unchanged), background is a purple gradient (deep violet to PostHub purple with a lavender glow bottom right), and the text now rolls every 1.4s (7s loop, 4.6s on hover) because 0.7s was too fast.
- Speedy tile now shows its own eight illustrated category cards (cropped as whole cards from its home screen design, content/assets/speedy/cards) popping in one after another on its red; the earlier lines, pin and logo versions were rejected. PostHub background uses PostHub purples (#4c1d95, #c4a1f7, #a855f7, #7c3aed) with grain; the pill height stays at its original 10% of tile width (a taller pill was tried and undone).
- Speedy tile (latest): four belts of its own illustrations (icon part of each category card, cropped without labels into content/assets/speedy/icons) zipping across the red in opposite directions at different speeds. They rejected a plain grid of the cards because they wanted an idea, not a paste.
- Speedy tile put back to the plain moving lines on red at the user request (they asked to undo the cards, belts and icons completely). The cropped images in content/assets/speedy/cards and icons are now unused and can be deleted.
- PostHub tile background put back to the flat PostHub purple (#7c3aed) at the user request; the gradient, grain and drifting bands were removed. Pill stays at 35% width and original height.
- PostHub tile now has a subtle gradient from PostHub purples only: deeper #6428d4 top left, the button purple #7c3aed in the middle, and the arch purple #a855f7 as a faint glow bottom right. No grain, no motion.
- Speedy ideas page (temporary, at /dev/chop, uses components/SpeedyOptions.tsx and app/dev/chop/page.tsx): A one illustration at a time, B a dealt stack of cards, C illustrations flying out of the centre. Waiting for the user to pick a letter; the home tile is still the plain lines version.
- Work tile titles and roles are 14px. Speedy tile is now a flat white rectangle (small corner radius, not a pill) whose text rolls 01 Browse, 02 Select, 03 Confirm, 04 Track in Speedy red, with four progress segments filling beneath it, on Speedy red. The temporary Speedy ideas page is switched off (app/dev/chop and components/SpeedyOptions.tsx can be deleted).
- Speedy home tile now shows the image the user supplied (the All in One Convenience onboarding mockup, saved as content/assets/speedy/home-tile.webp) at rest; hover still reveals the restaurant flow screen. The rolling steps art is no longer used on the tile (BrandArt Speedy kept in code).
- Speedy image-on-tile change undone at the user request; the tile is the rolling steps label again, now smaller (label 42% of the tile width, 10.5% high (a bit bigger again after 36% was too small)). content/assets/speedy/home-tile.webp (their pasted image) is unused and can be deleted.
- Selected work subheading rewritten: "Four products, each one started as a messy question. Open one to follow how it became screens people actually use." Draft for the user to check. Speedy steps label is 42% of the tile width (a bit bigger again).
- The on-screen brightness lift for Speedy and Maketmasta images was removed (it washed out the Speedy cover phone screen to white). Images now show exactly as exported.
- Speedy case study: the first image (01-onboarding) was replaced with the crisp hand, phone and shopping cart illustration the user supplied. The old mockup is kept in content/archive/replaced. Alt text rewritten for the new picture.
- Selected work subheading, second draft: "Every product here began as a messy question. Open one to follow how it became screens people actually use." (they disliked the start of "Four products, each one started as...").
- Selected work subheading, third draft: "Open any of these products to follow how a question became screens people actually use." They asked me not to use the word messy in new copy again and not to put full stops after short sentences (one sentence is better).
- Selected work subheading is longer (one sentence, mentions that ChopBetter was also built) and every section intro now fills the container width (the 58ch limit in Shell was removed).
- Selected work subheading is now the user own wording, exactly: "Products I designed, each one starting with a question about how people really get things done, the decisions I made along the way and how it all turned into screens people actually use."
- Section subheadings are limited to 56ch wide (about half of the container); 75ch and the full width were too wide and 58ch too narrow.
- Selected work subheading shortened to two lines at the user request: "Products I designed, from how people really get things done to the decisions behind the screens they use."
- Playground (2026-12-02): subheading is "Things I have shipped, I designed them, then I stay for the part where they have to work" (same narrow width as other sections). Each item shows thumbnail, name, description and a Live link only (tools, case study link and status removed from the cards). "See the playground" opens /playground, which has a Back button (returns to where you came from on the site, else home), the same three cards and a Templates list (the three Figma Community templates, also still on About). I read "there will be no about page" as: items have no inner pages of their own, only the Live link; the About page itself was not removed, please confirm.
- Playground update: the three Figma templates are now cards in the same format (thumbnail, name, description, link) inside content/playground.json; templates link label is "Figma", products "Live". Only Bento Grid Layouts has a thumbnail (their Dribbble shot of it); SaaS Dashboard UI Kit and Testimonial Carousel show a placeholder until they supply images. Home shows the first three; /playground shows all six. Back button appears only with ?from=home (the See the playground link), not from the top menu. About page stays for now, to be removed later after they take some things out of it. components/TemplateList.tsx is unused.
- UX Audit AI now has its thumbnail (plugin panel screenshot the user supplied, content/assets/playground/ux-audit-ai.webp) and a Live link to its Figma Community plugin page (https://www.figma.com/community/plugin/1665076429840994540).
- Playground: UX Audit AI is now the first card (so first on the home page too). Subheading changed to: Things I have shipped, designed and found helpful.
- SaaS Dashboard UI Kit now has its thumbnail (the Figma Community cover the user supplied, content/assets/playground/saas-dashboard-ui-kit.webp). All six playground cards have thumbnails.
- Every section subheading now ends with a full stop (added automatically by the Shell component when missing).
- Home section renamed from UI designs to Gallery. Its filter tabs were removed (filters only show on the Gallery page, which shows all designs), and its link now reads View More (was All 47 designs).
- Gallery page is a bento board (six column grid, square cells, no corner radius, blocks of 6 and 5 tiles alternating sides). Hover labels with design names were removed from the gallery and the home gallery, and the lightbox no longer prints the name (only "1 of 47"). The playground Back button was removed entirely (components/BackLink.tsx is now an unused stub). The case study page title sits closer to its Selected Work link.
- The home Gallery preview tiles also have square corners now, matching the Gallery page.
- Gallery filter tabs no longer show counts (All, Mobile, Web, Dashboard, Components, Illustration only).
