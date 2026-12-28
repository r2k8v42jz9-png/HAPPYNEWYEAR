# A Little Place for You ♡

Eight scenes, one continuous story: opening → envelope → letter → rose → memories → snow globe → midnight → the end.

**Everything you will want to edit is in one file: [`src/data/content.ts`](src/data/content.ts).**

## See it on your computer

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. To jump straight to a scene while editing, add its number: `http://localhost:3000/#5` is the gallery (1 opening, 2 envelope, 3 letter, 4 rose, 5 memories, 6 snow globe, 7 midnight, 8 the end).

## Add photographs

1. Export them as **JPG** (HEIC files from an iPhone do not display in every browser). On a Mac: open in Preview → File → Export → JPEG. Around 2000 px on the long side is plenty.
2. **Remove the location first.** The original file can be downloaded by anyone with the link, including its hidden GPS data. On iPhone: Share → *Options* → turn off *Location*. On a Mac, in Photos: File → Export, with *Location Information* unticked.
3. Save them as `public/images/memories/photo-01.jpg`, `photo-02.jpg`, and so on.
4. In `content.ts`, under `memories.photos`, fill in the caption and date:

   ```ts
   { src: "/images/memories/photo-01.jpg", caption: "the evening it rained", date: "June 2026" },
   ```

- **Order:** the list order is the display order.
- **More photos:** copy a line, change the number.
- **Face cropped?** Add `focus: "50% 20%"` (left–right, top–bottom). The full photo always shows when tapped.
- **Unused slots:** delete their lines, or set `showEmptySlots: false`.

## The snow globe

Two hand-sculpted figures of you, 195 cm and 170 cm, waltz inside it in real time.

- **Words:** the eight star messages and the ending are under `globe` in `content.ts`. Keep exactly eight messages.
- **Touch:** tap a star to read it, tap the glass to come closer, drag sideways to look around.
- **Older phones:** if 3D is unavailable or too slow, a film of the same dance plays instead. With *Reduce Motion* on, a still picture is shown.
- **Changing the figures** (optional, needs Python with `numpy` and `Pillow`): faces and hair are in `tools/globe/head.py`, bodies and clothes in `tools/globe/body.py`. Run `python3 tools/globe/sculpt.py` to rebuild them. The fallback film and picture are not rebuilt by this.

## Put it online, free

### 1. GitHub

Create an account at github.com, then a new repository. **Choose Private**, since it will hold your photos. Leave it empty (no README). Then, in Terminal, inside this folder:

```bash
git init -b main
git rev-parse --show-toplevel
```

The second command must print *this* folder. If it prints your home folder, stop: you are in the wrong place, and would upload far more than this project.

```bash
git add .
git commit -m "A little place"
git remote add origin https://github.com/YOUR-NAME/YOUR-REPOSITORY.git
git push -u origin main
```

### 2. Vercel

1. Sign up at vercel.com with GitHub, on the free **Hobby** plan.
2. **Add New → Project**, import the repository.
3. Pick the project name carefully: it becomes the address (`that-name.vercel.app`). Avoid full names; something hard to guess is better.
4. Change no settings. Press **Deploy**.

Open the `.vercel.app` address on your own iPhone and go through it once before you send it.

### Updating it later

Edit, check with `npm run dev`, then:

```bash
git add .
git commit -m "Update"
git push
```

Vercel republishes by itself in about a minute.

### QR code

```bash
npm run qr -- https://your-address.vercel.app
```

This saves `qr-code.png` (for printing) and `qr-code.svg` in this folder. It is made on your computer, so the link is not given to a QR website. Scan it with your own phone before printing.

## Privacy, honestly

The site asks search engines not to index it, and has no analytics or tracking. It is **not password-protected**: anyone who has the link can open it, and the photo files can be opened directly. Share the link only with her.

## How it is built

| | |
|---|---|
| `src/data/content.ts` | all words and image paths |
| `src/components/Experience.tsx` | the running order, light, petals per scene, swipe / keys / back button |
| `src/components/*Scene.tsx`, `Envelope`, `LoveLetter`, … | one file per scene |
| `src/components/Atmosphere.tsx` | the petals and gold dust that continue through every transition |
| `src/lib/globe` | the snow globe: dancers, waltz, winter, glass |
| `src/styles/globals.css` | colours, type, paper, stars |
| `public/images/scene`, `public/videos` | the rose, wax seal, petals and the globe’s fallback film: original 3D renders made for this project |

Next.js · TypeScript · Tailwind CSS · Motion · Three.js. With *Reduce Motion* on, petals, fireworks, the bloom and the waltz are replaced by still images.
