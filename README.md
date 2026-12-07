# Memory Lane 📸

A memory wall for the batch: an endless, draggable wall of everyone's photos, a yearbook, childhood photos that flip over to show a graduation cap, and Snap, a little camera mascot who keeps you company.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/, host it anywhere (Vercel, Netlify, GitHub Pages)
```

It's a plain static site, with no server or database to run.

## What's in it

| | |
|---|---|
| **The wall** | Drag with momentum, pinch or ⌘/Ctrl-scroll to zoom, double-tap to zoom, arrow keys, `R` for a random face, `0` to go home. The wall repeats in every direction and only renders the cards on screen. |
| **Pile mode** | Tap Snap, the layers button, or `S`, and every card sweeps into one messy pile. Tap again and they fly back out. |
| **Snap** | A little instant-camera mascot. Its eyes follow your cursor; it blinks, waves, hops, comments in a typed speech bubble, nudges you when you're idle, and naps after a while. Its lines are in `src/lib/mascot.ts`. |
| **Yearbook** | Everyone in a grid with search and 3D tilt on hover. |
| **Profiles** | Tap anyone to open their page. If they have a childhood photo, tap the photo: it flips over in 3D, a graduation cap drops onto their head, and confetti pops. |
| **Intro** | Film frames flick through faces like a slot machine, then develop. |
| **Replay** | A full-screen roll call of everyone's portrait with slow pan-and-zoom and music. |
| **⌘K search** | Find anyone by name, nickname or registration number. `↵` opens their profile, `⇧↵` flies to them on the wall. |
| **Music** | A spinning vinyl player. The default track is generated live, so no audio files ship with the app. |
| **Viewfinder cursor** | Mouse and trackpad only: four camera focus brackets around a dot, gliding after the pointer. Over a card or button they spring out and lock onto its edges like autofocus, with a small "● VIEW", "FLIP" or "POKE" tag. Clicking squeezes them with a shutter flash, and dragging the wall tightens them. Buttons pull gently toward the cursor, and it stays visible on photos and in dark mode. Phones keep normal touch. |
| **Hover effects** | Cards tilt in 3D toward the mouse with a moving light glare, photos zoom slightly inside their frames, and names get an underline. |
| **Open / close** | Clicking a card lifts its photo off (leaving an empty slot) and flies it into the profile; closing flies it back into its slot. Replay grows as a circle from where you clicked and shrinks back into it. |
| **Light / dark** | Remembers your choice, otherwise follows the system setting. |

Everything animates with `transform`/`opacity` only, the wall camera bypasses React, and motion is turned off if the user has asked their system for reduced motion. It holds 60fps even with the CPU slowed 4×.

## Make it yours

**The class** comes from `src/assets/names.json` (`{ name, regd_number }`), and **portraits** come from `src/assets/Images`. A photo can be named by registration number (`23B91A0704.jpg`) or in the Google-Forms style (`IMG_123 - Uploader Name.jpg`), which is matched by name. **Childhood photos** go in `src/assets/childhoodImages/<regd>.*`.

After adding or changing photos, run:

```bash
python3 scripts/process-photos.py
```

This matches every photo to a student, keeps one per person, converts HEIC/PNG/WebP files to web-sized JPEGs in `public/people/`, writes `src/data/photos.json`, and prints a report (duplicates, students still missing a photo). It uses macOS `sips` and never touches the originals.

To seat the graduation cap exactly on a childhood photo, add the head position in `src/data/childhood.ts` (`cx`, `cy` = head centre, `head` = head width, `top` = top of the hair, all as fractions of the image).

Other settings are in `src/data/config.ts`: site name, batch, college and songs (put mp3/m4a files in `public/music/`).

## Stack

Vite, React 18, TypeScript, Tailwind CSS v4, Motion and lucide-react. Fonts: Instrument Serif, Inter Tight, Gochi Hand and JetBrains Mono (self-hosted through Fontsource).
