# Takes

Chethan P's portfolio, played like a film. React + Vite on Vercel, content in Supabase, every word editable at `/admin`. All free tiers.

```
npm install
npm run dev        # http://localhost:5173  (demo mode until you add Supabase keys)
```

Demo mode: no keys needed. `/admin` passcode is `chethan` and edits save to your browser only.

## Deploy

The full step by step guide, including live numbers, Goonj voice-over, keep-awake and troubleshooting, is in **DEPLOY.md**. The short version:

### Quick deploy (about 15 minutes, all free)

### 1. GitHub
Create a new empty repo, then from this folder:
```
git init && git add . && git commit -m "Takes"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

### 2. Supabase (free project)
1. supabase.com > New project. Pick a region near India (Mumbai). Save the database password somewhere.
2. **SQL Editor > New query**: paste all of `supabase/schema.sql`, Run.
3. **Authentication > Users > Add user**: your email + a password, tick *Auto confirm user*.
4. SQL Editor again: `insert into public.admins (email) values ('your@email.com');`
5. **Authentication > Sign In / Providers**: turn off *Allow new users to sign up*.
6. **Project Settings > API**: copy the *Project URL*, the *anon public* key and the *service_role* key.

### 3. Vercel (Hobby, free)
1. vercel.com > Add New > Project > import the GitHub repo. Framework: Vite (auto detected).
2. Environment Variables:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | Project URL |
| `VITE_SUPABASE_ANON_KEY` | anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (server only, optional cache for live numbers) |
| `YOUTUBE_API_KEY` | optional, live YouTube views |
| `IG_ACCESS_TOKEN`, `IG_USER_ID` | optional, live Instagram numbers |

3. Deploy. Open `https://<site>/admin`, sign in with the Supabase user, go to **Backup > Reset** once. That loads the starting content into Supabase. From now on every edit is live for everyone.

### 4. Keep Supabase awake
Free Supabase projects pause after 7 quiet days. In GitHub > repo Settings > Secrets and variables > Actions, add `SUPABASE_URL` and `SUPABASE_ANON_KEY`. The workflow in `.github/workflows/keepalive.yml` pings it twice a week.

## Changing jobs (no code)
1. `/admin > Experience`: open your current job, type its **End** (for example `Nov 2026`), Save.
2. Add the new job with **End** empty. Save.

That is it. Everything that says `{role}` or `{company}` updates: the headline (leave it empty in Profile and it writes itself), the opening line, the Pilot edit's "Current job" clip, the Selected Work edit order (current first), the screenplay (career in story order), the tab title and search description.
If you want a story chapter for the move, add one in **Chapters**, pick the *Your photo* or *Pull quote* illustration, and add it to any edit in **Edits**.

## What /admin covers
Profile, Chapters (text, illustration, label, photo, voice-over), Bloopers, Projects, Experience, Education, Toolkit, Channels, Live numbers, Footage, Passions, Edits (which clips play in which order), **Words** (every other line on the site and the screenplay), Settings (app name, tab title, loader lines, accent, featured edit) and Backup.

Tokens you can type anywhere: `{role} {company} {age} {years} {yearsWords} {name} {city} {location} {status} {chapters} {projects} {edits} {editsWords}`. Capitalised word versions exist too, like `{YearsWords}`. Wrap words in `*stars*` for the accent italic.

Your age is never typed anywhere: it comes from Profile > Date of birth and goes up on your birthday at midnight in Settings > Home time zone (India by default), for every visitor.

## The cinema (`/cinema`)
A separate, end-to-end movie night built from your content:
box office (poster, showtimes, seat map, a downloadable ticket) → phones notice → a parody certificate → academy-leader countdown → **an animated short film of the whole story** → **interval**, where the visitor picks which scenes play in part two → present day → rolling credits (with the visitor's name) → post-credits scene.

- Every chapter gets an animated set chosen by its illustration (`diary`, `wifi`, `km`, `badge`, `cams`, `sea`, `hack`, `boss`), so new chapters join the film by themselves. Featured projects become the "Things I built" choice.
- Voice-overs and captions are the same ones the edits use. The score is synthesised live in the browser.
- **Watch together**: "Watch with friends" makes a party link. Friends pick seats next to each other, the host's playback is mirrored for everyone, reactions float on every screen, and guests vote at the interval. It uses Supabase Realtime (free tier, no tables). In demo mode it works across tabs of one browser.
- Edit every line in `/admin > Cinema`.

## Read it as… (`/read/...`)
The same story in seven formats: screenplay, newspaper, comic, interview, letter (addressed to the visitor by name if they booked a ticket), radio (plays the voice-overs back to back, screen off, lock-screen controls) and a printable résumé. Quotes are always your own sentences from the chapters.

## Extras: the out-of-the-box layer
Everything below runs in the visitor's browser, costs nothing and needs no setup unless noted.

- **⌘K palette** anywhere: jump to any chapter, project, format or tool; export the current edit.
- **Cut it for a job** (`/cut`): paste a job description, get a short edit of the matching projects, chapter and skills, with an honest "not in the story yet" list and a share link (`/edit/cut?r=…&for=Acme`).
- **`/for/acme`** links: the home screen, the letter and the export dialog address that company.
- **Previously on Takes**: returning visitors get a TV-style recap and New badges on edits with new content.
- **Control room** (phone icon): pair a phone by QR as a remote and second screen (`/remote/CODE`), director's voice commands, clap to cut, conduct by hand (MediaPipe, on-device), tilt, feel the edit (vibration), silent film mode.
- **Pop-out player** (Document Picture-in-Picture, Chrome and Edge) and **exports for editors**: FCPXML, EDL, SRT and a recorded WebM.
- **The Making Of** (`/edit/making`): the site's own source code and git history as an edit. `npm run build` refreshes `src/data/buildlog.json`.
- **Cinema**: a trailer cut from the film, a theme song made from the visitor's name, a cameo in the present-day scene, silent film mode, a reaction heatmap, a hidden golden reel after the credits.
- **Multiverse** (`/multiverse`): a dial of what-if versions of chapters, labelled as fiction. Edit in `/admin > Multiverse`.
- **Editing lab** (`/lab`): the Kuleshov experiment. **Press kit** (`/press`), **business card** (`/card`, vCard download, print on card stock), **résumé QR codes** that open the edit at the right second, **podcast feed** (`/feed.xml`).
- **Awards and the golden reel hunt** (five reels), **screensaver** after 90 s idle, **a tab that talks** when you switch away, a **console greeting** (`takes.help()`), **live from the set** (your note plus your latest GitHub push).
- Optional settings in `/admin > Settings`: on-set note, booking link (Cal.com), background music (YouTube link, off until the visitor turns it on).
- Optional database bits: run `supabase/extras.sql` once for the time capsule inbox (`/admin > Time capsule`) and a shared reaction heatmap. Without it, capsules go by email and the heatmap is per browser.

## Voice-over (free, Apache 2.0)
Kokoro-82M speaks every chapter and every project one sentence at a time, so captions switch exactly when the voice does. Default voice is `am_michael` (clear English, male); Hindi sentences use `hm_omega`. `--engine goonj` switches back to the Indian English Goonj voices.

Every project has a narration script. Type your own in `/admin > Projects > Narration`, or leave it empty and Takes writes one from the project's fields in the same voice as your chapters, so future projects are narrated the moment you save them.

1. `/admin > Backup > Download JSON`.
2. Open `tools/goonj_voiceover.ipynb` in Google Colab (free T4 GPU), upload the JSON, pick a voice (`am_michael`, `am_fenrir`, `bm_george`, ...), run all, download `voice.zip`.
3. Unzip into `public/voice/`, commit, push. Vercel redeploys.
4. That's it: the site reads `public/voice/voice-pack.json` on load and links every chapter and project to its file. (`/admin > Backup > Import a voice pack` still works if you want the links saved in Supabase too.)

Or upload a single MP3 on any chapter in `/admin > Chapters > Voice-over`. Visitors can switch voice-over off in the editor's Details panel. Regenerate after editing chapter text: `--only ch-id1,ch-id2` redoes just those.

**Easiest, on your own computer (any CPU, no GPU, no Hugging Face):** `pip install kokoro-onnx soundfile` and have `ffmpeg` installed, then `npm run voice -- --content takes-content.json --voice am_michael`. The model downloads once from GitHub (about 350 MB) and all chapters and projects take about four minutes. Push `public/voice` and the site links the new files by itself: no admin import needed.

`tools/pronounce.json` decides how things are *said* without changing a single caption: Hinglish phrases are spoken by the Hindi voice from the Devanagari you give, and acronyms are spelled out (`DSATM` → "D S A T M"). Add a line there whenever a word comes out wrong, then regenerate.

## SEO and AI search
Every build reads the live content and writes the title, description, social cards, JSON-LD (Person, ProfilePage, projects) and a readable copy of the whole portfolio into `index.html`, plus `robots.txt`, `sitemap.xml` and `llms.txt`. Set `SITE_URL` in Vercel if you use a custom domain. Content edits reach search engines on the next deploy: add a Vercel deploy hook (see DEPLOY.md, section 12).

## Layout
```
api/stats.js             Vercel function: live YouTube, GitHub, Instagram numbers
supabase/schema.sql      tables, row level security, media bucket
tools/                   Goonj voice-over script and Colab notebook
public/voice/            generated voice-over MP3s
src/data/seed.json       starting content (what Reset loads)
src/lib/tokens.jsx       {company} style tokens, current job logic
src/lib/content.jsx      Supabase or demo storage, admin API
src/components/admin/    the CMS
```
