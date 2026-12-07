# Memory Lane 📸

A living memory wall for your batch: an endless, draggable wall of polaroids, plus an archive, a timeline, a yearbook, signatures, a story-mode replay and a built-in soundtrack.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, deploy anywhere (Vercel, Netlify, GitHub Pages)
```

## Features

| | |
|---|---|
| **Infinite wall** | Drag (with inertia), pinch or ⌘/Ctrl-scroll to zoom, arrow keys, `R` for a random memory, `0` to go back to the start. The wall repeats in every direction and only renders the cards on screen. |
| **Darkroom intro** | Four film frames, one per year, develop from negative to colour. |
| **Archive** | Masonry gallery with filters by kind of memory and by year, plus a sort toggle. |
| **Timeline** | Eight semesters, with sticky year headers and cards that animate in as you scroll. |
| **Yearbook** | Every classmate with a nickname, a quote and a "most likely to" line, an appearance count, and a strip of this month's birthdays. |
| **Profiles** | Photos each person is tagged in, plus "Sign the yearbook" notes in coloured ink. |
| **Memory viewer** | Keyboard navigation, reactions (❤️ 😂 🥹 🔥), comments ("Scribbles"), share link, download, and "Find on wall". |
| **Pin a memory** | Drag in a photo (resized on the device), add a caption, date, place and kind, and tag classmates. The wall then flies to the new card. |
| **Whispers** | Anonymous notes to one classmate or to the whole batch. No name is asked for and nothing about the sender is saved. Notes come on coloured paper with an optional hint ("sat two rows behind you"), can be hearted, and can be filtered by recipient. Each profile also shows the whispers sent to that person. The device that sent a note can unsend it. |
| **Signature Day** | Through your lens: take a photo with the built-in camera (3-second self-timer, front/back flip) or upload one, pick a film look (Warm 400, Golden hour, Faded, Mono), and sign your name across it in marker. Every name also gets written onto "the shirt" at the top of the page, with a countdown to `site.signatureDay`. |
| **Replay** | Full-screen story mode through every memory in date order, with slow pan-and-zoom and music. |
| **⌘K search** | Search people, memories and places. `↵` opens a result, `⇧↵` flies to it on the wall. Also opens with `/`. |
| **Music player** | Spinning vinyl and a playlist. The default track is generated live with Web Audio, so no audio files ship with the app. |
| **Paper / Darkroom themes** | Remembers your choice, otherwise follows the system setting. |
| **Deep links** | `#/memory/<id>`, `#/person/<id>`, `#/gallery` and so on can be shared directly. |

## Design & performance

The design is minimal: one neutral palette with a single accent colour (`src/index.css` tokens), a serif for headings, a sans for everything else, and handwriting only on actual signatures.

The motion is built to run at 60fps on phones:
- The wall camera is written straight to the DOM once per frame. React re-renders only when you cross into new territory, and those renders are low priority.
- No live background blur, no full-screen overlays that animate, and only `transform` and `opacity` are ever animated.
- Thumbnails are downsized, images decode off the main thread, and the next photo is loaded ahead of time.
- Momentum scrolling decays like iOS. The camera flies with easing, and there's double-tap to zoom.
- On phones, modals are bottom sheets you can swipe down to close, and you can swipe left and right between photos.
- All motion is turned off if the user has asked their system for reduced motion.

## Make it yours

**The class** comes from `src/assets/names.json` (`{ name, regd_number }`), and **portraits** come from `src/assets/Images`. A photo can be named by registration number (`23B91A0704.jpg`) or in the Google-Forms style (`IMG_123 - Uploader Name.jpg`), which is matched to the roster by name. Childhood photos go in `src/assets/childhoodImages/<regd>.*`. On that person's profile, tapping their photo flips it over to the childhood photo, and a graduation cap drops onto their head. To frame the face and seat the cap exactly, add the head position to `src/data/childhood.ts` (`cx`, `cy` = head centre, `head` = head width, `top` = top of the hair, all as fractions of the image). Photos without an entry use a sensible default.

After adding or changing photos, run:

```bash
python3 scripts/process-photos.py
```

This matches every photo to a student, keeps one portrait per person (a file named by registration number wins), converts HEIC/PNG/WebP files to web-sized JPEGs in `public/people/` (1200px, plus 480px thumbnails), writes `src/data/photos.json`, and prints a report of duplicates, ambiguous names and students still missing a photo. It uses macOS `sips` and never touches the originals. Students without a photo get an initials portrait.

Other settings:
- **`src/data/config.ts`**: site name, college, department, first and last day, Signature Day date, and songs.
- **`src/data/memories.ts`**: shared class memories and wall notes. Starts empty; until it has entries, Replay shows a roll call of everyone's portrait.
- **`src/data/community.ts`**: optional seed whispers and Signature Day posts. Starts empty.

## Sharing pins across the batch

Pins, signatures, reactions, whispers and Signature Day photos made by visitors are stored in IndexedDB on that person's device (`src/lib/store.ts`). To make them shared, replace `hydrate()` and `persist()` with calls to Supabase, Firebase or any other API, and upload images to storage (Cloudinary or Supabase Storage) instead of keeping data URLs.

## Stack

Vite, React 18, TypeScript, Tailwind CSS v4, Motion, lucide-react and idb-keyval. Fonts: Instrument Serif, Inter Tight, Gochi Hand and JetBrains Mono (self-hosted through Fontsource).

### A note on anonymity

Whispers never store a name. Once you add a backend, keep it that way: don't log IP addresses or user IDs next to whisper rows. Also plan for moderation, because anonymous messages on a class site can be misused. A simple option is a "report" flag plus an admin view.
