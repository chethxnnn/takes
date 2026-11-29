# Takes: the complete deployment guide

Everything here is free: GitHub, Vercel Hobby, Supabase Free, Google Colab, Goonj (Apache 2.0). Budget about 45 minutes the first time. No coding anywhere: after this, every change happens in `/admin`.

**What runs where**

| Piece | Where | What it does |
|---|---|---|
| The site and `/admin` | Vercel | React app, served from a global CDN |
| `/api/stats` | Vercel (serverless function) | Fetches live YouTube, GitHub and Instagram numbers, hides the keys |
| Content | Supabase (Postgres) | One row per CMS section, readable by everyone, writable only by you |
| Uploads | Supabase Storage, bucket `media` | Photos, screenshots, voice-over MP3s you upload in `/admin` |
| Admin sign in | Supabase Auth | Your email and password; sign ups switched off |
| Voice-over | Google Colab, once | Goonj turns chapter text into MP3s; they live in `public/voice/` |
| Keep awake | GitHub Actions | Pings Supabase twice a week so the free project never pauses |

**Free tier limits that matter**: Supabase gives 500 MB database and 1 GB storage (this site uses a few MB), and pauses a project after 7 days without traffic (the keep-awake workflow prevents that). Vercel Hobby is for personal, non commercial sites, which a portfolio is.

---

## 0. Before you start

Install on your computer:
- **Node.js 20 or newer** (nodejs.org, LTS). Check: `node -v`
- **Git** (git-scm.com). Check: `git --version`

Accounts (sign in with GitHub everywhere to keep it simple):
- github.com
- vercel.com (Hobby plan)
- supabase.com (Free plan)
- Optional: Google account (Colab for voice-over, YouTube API key), huggingface.co (if Goonj asks for access)

## 1. Run it on your computer first

```bash
# unzip takes-v2.zip, then:
cd takes-portfolio
npm install
npm run dev
```

Open http://localhost:5173. This is **demo mode**: the content comes from `src/data/seed.json`, and `/admin` (passcode `chethan`) saves to your browser only. Click around so you know what you are deploying. Stop it with `Ctrl + C`.

> `npm install` may report "vulnerabilities". Those are in development tools, not in the site visitors load. Do not run `npm audit fix --force`, it can break the build.

## 2. Put it on GitHub

1. github.com > **New repository**. Name it, for example `takes`. Public or private both work. Do **not** tick "Add a README" (the project has one).
2. In the project folder:

```bash
git init
git add .
git commit -m "Takes"
git branch -M main
git remote add origin https://github.com/<your-username>/takes.git
git push -u origin main
```

`.gitignore` already keeps `node_modules`, builds and `.env` files out of the repo.

## 3. Supabase: database, storage, admin login

### 3.1 Create the project
1. supabase.com > **New project**.
2. Name: `takes`. Database password: generate one and save it in a password manager (you will rarely need it).
3. Region: **South Asia (Mumbai)** for visitors in India.
4. Wait about a minute for it to finish setting up.

### 3.2 Create the tables and the media bucket
1. Left sidebar > **SQL Editor** > **New query**.
2. Open `supabase/schema.sql` from the project, copy everything, paste, click **Run**.
3. You should see "Success. No rows returned".

This creates:
- `sections`: your content. Only admins can write (row level security); after `hardening.sql`, only admins can read it raw, and visitors get the cleaned `public_sections`.
- `admins`: the list of emails allowed to edit. Not readable from the browser at all.
- `stats_cache`: a cache for live numbers, only the server can touch it.
- Storage bucket `media`: public to read, only admins can upload.

4. Do the same with `supabase/extras.sql` (time capsule, reactions, audience wall, name filter), then `supabase/hardening.sql`. All three are safe to run again.

`hardening.sql` locks things down for a public site:
- Visitors read `public_sections`, a cleaned copy: items you hide in the admin and the profile email never reach the browser. The raw `sections` table is admins only.
- Admin access requires two-step sign-in as soon as you set it up (step 3.4b).
- Anonymous writes (reactions, time capsule, audience wall) are limited per visitor and per day. Visitor addresses are never stored, only a daily salted hash.

### 3.3 Create your admin user
1. Sidebar > **Authentication** > **Users** > **Add user** > **Create new user**.
2. Your email and a strong password. Tick **Auto Confirm User**. Create.
3. Back in **SQL Editor**, new query, run (with your email):

```sql
insert into public.admins (email) values ('your@email.com');
```

### 3.4 Lock sign ups
**Authentication** > **Sign In / Providers** (on some dashboards: **Providers**, or **Settings**) > turn **off** "Allow new users to sign up". Save.

Now nobody else can create an account, and even if they could, they are not in `admins`, so they cannot write.

Also turn on **Authentication** > **Attack Protection** > leaked-password protection, if your plan shows it.

### 3.4b Two-step sign-in (recommended)
After your first deploy, sign in at `/admin`, open **Security**, and choose **Set up two-step sign-in**. Scan the QR code with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password) and type the code. From then on, signing in asks for a code, and the database refuses admin changes from any session that skipped it, even with your password.

### 3.5 Copy your keys
**Project Settings** (gear icon) > **API Keys** (older dashboards: **API**). You need three values:

| What | Where it is | Used as |
|---|---|---|
| Project URL | **Project Settings > Data API** (or top of the API page), looks like `https://abcd1234.supabase.co` | `VITE_SUPABASE_URL` |
| Public key | **Publishable key** (`sb_publishable_...`), or on the **Legacy API keys** tab the `anon` `public` key (starts `eyJ`) | `VITE_SUPABASE_ANON_KEY` |
| Server key | **Secret key** (`sb_secret_...`), or legacy `service_role` | `SUPABASE_SERVICE_ROLE_KEY` |

Either the new or the legacy keys work. The public key is safe in the browser (row level security protects your data). **Never** put the secret or service_role key in anything that starts with `VITE_`, and never commit it.

### 3.6 Auth URLs (do this after step 4, once you know your Vercel address)
**Authentication** > **URL Configuration** > **Site URL**: `https://<your-site>.vercel.app` (or your custom domain). This keeps any auth emails pointing at the right place.

## 4. Vercel: the site and the stats function

### 4.1 Import the repo
1. vercel.com > **Add New** > **Project** > pick the `takes` repo > **Import**.
2. Framework Preset: **Vite** (detected automatically). Build command `npm run build`, output `dist`: leave the defaults.

### 4.2 Environment variables
Before clicking Deploy, open **Environment Variables** and add:

| Name | Value | Needed? |
|---|---|---|
| `VITE_SUPABASE_URL` | Project URL | Yes |
| `VITE_SUPABASE_ANON_KEY` | Publishable or anon key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret or service_role key | Recommended (caches live numbers) |
| `YOUTUBE_API_KEY` | see 6.1 | Optional |
| `IG_ACCESS_TOKEN` | see 6.2 | Optional |
| `IG_USER_ID` | see 6.2 | Optional |
| `GITHUB_TOKEN` | see 6.3 | Optional |
| `STATS_TTL_MINUTES` | `360` | Optional (how often numbers refresh) |
| `STATS_REFRESH_KEY` | any long random string | Optional: lets you force a refresh with `/api/stats?fresh=1&key=...` (otherwise at most every 10 minutes) |
| `SITE_URL` | `https://your-domain` | Optional, only for a custom domain (used in SEO tags, sitemap, llms.txt) |

Leave them applied to Production, Preview and Development.

> Variables that start with `VITE_` are baked in at build time. If you add or change one later, go to **Deployments** > the latest one > **...** > **Redeploy**.

### 4.3 Deploy
Click **Deploy**. In about a minute you get `https://takes-xxxx.vercel.app`. Project > **Settings** > **Domains** lets you rename it to something like `chethxn.vercel.app` if it is free, or add a custom domain.

`vercel.json` already makes deep links like `/edit/pilot`, `/read` and `/admin` work on refresh, while `/api/*` goes to the stats function.

## 5. Load your content and check everything

1. Open `https://<your-site>/admin`. The sidebar badge should say **Supabase connected**.
2. Sign in with the email and password from 3.3.
3. **Backup** > **Reset**. This copies the starting content into Supabase. Do this once.
4. Open the site in a private window. Change something small in `/admin > Profile`, save, refresh the private window: it should show the change. Everything is live.

**Checklist**

- [ ] Home loads after the white loader, 7 edit cards
- [ ] Space plays an edit, captions show, the timeline scrubs
- [ ] `/read` shows the screenplay
- [ ] `/admin` badge says Supabase connected, sign in works
- [ ] An edit in `/admin` shows for a logged out visitor
- [ ] Uploading an image in `/admin > Projects` works (this tests Storage)
- [ ] `https://<your-site>/api/stats` returns JSON

## 6. Live numbers (optional, free)

Which accounts get counted is set in `/admin > Live numbers`. Without keys, the fallback numbers you type there are shown. GitHub works with no key at all.

### 6.1 YouTube views
1. console.cloud.google.com > create a project (for example `takes`).
2. **APIs & Services** > **Library** > search **YouTube Data API v3** > **Enable**.
3. **APIs & Services** > **Credentials** > **Create credentials** > **API key**. Copy it.
4. Optional but good: edit the key > **API restrictions** > restrict to YouTube Data API v3.
5. Vercel > Settings > Environment Variables > `YOUTUBE_API_KEY` = the key > Redeploy.
6. `/admin > Live numbers` > YouTube handles: add your handles, for example `@yourchannel`.

The free quota is 10,000 units a day; each refresh costs about 1 unit per channel, and refreshes happen at most every 6 hours.

### 6.2 Instagram followers
This only works for **Business or Creator** Instagram accounts linked to a Facebook Page.
1. Instagram app > Settings > Account type > switch to Creator or Business, and link a Facebook Page.
2. developers.facebook.com > **My Apps** > **Create app** (type Business).
3. Add the **Instagram Graph API** product. In **Graph API Explorer**, pick your app, request permissions `instagram_basic`, `pages_show_list`, `business_management`, generate a user token.
4. Exchange it for a **long lived token** (Access Token Debugger > Extend). That is `IG_ACCESS_TOKEN`.
5. In the Explorer, run `me/accounts`, take your Page id, then `<page-id>?fields=instagram_business_account`. That id is `IG_USER_ID`.
6. Add both in Vercel, Redeploy. In `/admin > Live numbers` add the usernames to count (yours or any other business/creator account).

Long lived tokens last about 60 days. When Instagram numbers go back to the fallback, make a new token and update it in Vercel.

### 6.3 GitHub (optional token)
GitHub numbers work without a key (60 requests an hour, plenty with caching). To raise the limit: github.com > Settings > Developer settings > Personal access tokens > Fine grained > no extra permissions > copy into `GITHUB_TOKEN`.

## 7. Voice-over with Goonj

Goonj-1-82M (Apache 2.0, free) is a Kokoro-82M finetune for Indian English, Hindi and Hinglish. The tool speaks each chapter **one sentence at a time**, using the same sentence split as the site, and records when each sentence starts. So captions switch the moment the voice does, and each chapter clip lasts exactly as long as its voice.

### 7.1 Generate (Google Colab, free GPU)
1. In `/admin > Backup` click **Download JSON** (this has your latest chapter text).
2. Go to colab.research.google.com > **File** > **Upload notebook** > choose `tools/goonj_voiceover.ipynb` from the project.
3. **Runtime** > **Change runtime type** > **T4 GPU** > Save.
4. Run the cells top to bottom:
   - Install cell (about 1 minute).
   - Upload cell: choose `tools/voiceover.py` and the JSON from step 1.
   - Sample cell: set `VOICE` and listen to the first chapter. Try a few:
     - Indian English, male: `en_kabir`, `en_arjun`, `en_dev`, `en_aman`, `en_sameer`
     - Indian English, female: `en_ananya`, `en_divya`, `en_nisha`, `en_priya`, `en_tara`
     - Hindi first: `hi_atul`, `hi_ravi`, `hi_meera`, `hi_shivani`
     - `SPEED` 0.9 to 1.0 sounds most natural.
   - Full cell: generates every chapter and downloads `voice.zip`.
5. If the download step says the model needs access: open huggingface.co/BH-Builds/goonj-1-82M while signed in, accept, then uncomment and run the login cell (create a Read token at huggingface.co > Settings > Access Tokens).

### 7.2 Publish
1. Unzip `voice.zip` into the project's `public/` folder, so you have `public/voice/ch-declaration.mp3` ... and `public/voice/voice-pack.json`.
2. Push:
```bash
git add public/voice
git commit -m "Voice-over"
git push
```
3. Vercel redeploys on its own (about a minute).
4. `/admin > Backup` > **Import a voice pack** > choose `public/voice/voice-pack.json`. You will see "Voice-over linked to 8 chapters".
5. Play the Origin Story edit. Visitors can turn voice-over off in the player's **Details** panel.

### 7.3 After you edit a chapter
Download a fresh backup JSON and regenerate only what changed:
```
!python voiceover.py --content "$content" --voice en_kabir --only ch-36h,ch-boss
```
Then unzip, push, import the pack again. Brand new chapters work the same way (the tool reads every visible chapter).

**One chapter, no Colab**: `/admin > Chapters` > a chapter > **Voice-over** > **Upload audio** (any MP3, for example one you recorded). The length is detected automatically. Caption cues are optional; without them captions are timed by sentence length.

## 8. Keep Supabase awake

1. GitHub repo > **Settings** > **Secrets and variables** > **Actions** > **New repository secret**:
   - `SUPABASE_URL` = your Project URL
   - `SUPABASE_ANON_KEY` = your publishable or anon key
2. **Actions** tab > if asked, enable workflows > **Keep Supabase awake** > **Run workflow** once. It should go green and print "Supabase is awake".

It then runs every Monday and Thursday on its own.

## 9. Everyday use (no code)

**Switching jobs**
1. `/admin > Experience` > your current job > type **End** (for example `Nov 2026`) > Save.
2. **Add** > the new job with **End** empty > Save.

The headline (leave Profile > Headline empty and it writes "{role} at {company}" itself), the opening line, the Pilot edit's current job clip, the Selected Work order (current first), the screenplay (story order), the tab title and search description all update. Want a chapter about the move? **Chapters** > Add > illustration "Your photo" (upload one) or "Pull quote" > then add it to an edit in **Edits**.

**Your age**
Set once in **Profile > Date of birth** (`YYYY-MM-DD`). Every `{age}`, `{years}`, `{yearsWords}` (for example "twenty two years" on the home page, the Origin Story logline, the clapperboard, the screenplay's "Draft 22" stamp) is calculated from it every day. It goes up on your birthday at midnight in your **Settings > Home time zone** (India by default), for every visitor in every country, even if their tab is already open. The voice-over does not use your age, so it never needs regenerating for that.

**Every other word**
**Words** has every remaining line: home headline, kickers, contact title, screenplay title page and ending. Tokens work everywhere: `{role} {company} {age} {years} {yearsWords} {YearsWords} {name} {firstName} {city} {location} {status} {chapters} {projects} {edits} {EditsWords} {year}`. Wrap words in `*stars*` for the accent italic.

**Backups**
**Backup > Download JSON** now and then. **Restore** puts a file back. **Reset** loads the starting content (careful: it overwrites).

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| `/admin` says **Demo mode** on the live site | `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` missing or added after the build. Add them in Vercel, then Redeploy. |
| **Supabase unreachable** | Project paused (Supabase dashboard > Restore project) or the URL has a typo. Set up step 8. |
| Sign in says "This account is not on the admin list" | Your email is not in `admins`, or spelled differently. Rerun the insert in 3.3. |
| Sign in says "Wrong email or password" | Wrong password, or the user was not auto confirmed. Authentication > Users > reset or confirm. |
| Save says "Not allowed" | Session expired. Sign out and back in. |
| "Could not check admin access" | `schema.sql` was not run. Run it in the SQL Editor. |
| Upload fails | `schema.sql` did not finish (bucket missing). Run it again, it is safe to rerun. |
| Site is blank after an edit | Restore your last backup in `/admin > Backup`. |
| Live numbers never change | Check `/api/stats` in the browser; empty lists mean a key is missing or the handle is wrong. Numbers refresh every 6 hours. |
| Instagram numbers stopped | Token expired (60 days). Make a new long lived token, update Vercel, Redeploy. |
| Voice-over silent | Voice-over switched off in Details, or the pack points at files you have not pushed. Open `https://<your-site>/voice/ch-declaration.mp3` to test. |
| Voice-over out of sync | You edited chapter text after generating. Regenerate that chapter (7.3). |
| Refreshing `/edit/...` gives 404 | `vercel.json` missing from the repo. It must be in the root. |

## 12. SEO and AI search: refresh after content edits
Search engines, link previews and AI assistants read the copy of your content baked in at build time. To refresh it after editing in `/admin`:
1. Vercel > Project > Settings > Git > **Deploy Hooks** > name `content`, branch `main` > Create. Copy the URL.
2. Open it once in a browser (or `curl -X POST <url>`) whenever you want search results to catch up. Visitors always see live content regardless.
3. Check: `https://<your-site>/llms.txt`, `/sitemap.xml`, and paste your URL into the LinkedIn Post Inspector or opengraph.xyz to see the card.
4. Google Search Console (free): add the site, submit `/sitemap.xml`.

## 13. Watch together (Supabase Realtime)
Nothing to set up on a new project: Realtime broadcast and presence work with the public key and need no tables. If watch parties never connect, open Supabase > **Realtime** > **Settings** and make sure public channels are allowed (the "Private channels only" option is off).

## 14. Time capsule and reaction heatmap (optional)
Supabase > **SQL Editor** > paste `supabase/extras.sql` > **Run**. Visitors can only insert; only your admin account can read capsule notes, in `/admin > Time capsule`. Reactions are readable only as totals. Skip it and both still work: capsules arrive by email, the heatmap stays per browser.

## 15. Booking link, background music, on-set note
All in `/admin > Settings`. Booking link: a Cal.com or Calendly URL (empty means email). Background music: a YouTube video or playlist link; visitors get a Music button and it never autoplays. On set: a short live note on the home screen; your latest public GitHub push shows next to it automatically.

## 11. Updating the code later
Any change pushed to `main` deploys automatically. Pull requests get their own preview URL. Content in Supabase is never touched by a deploy.

## 16. Tests and security headers
Every push runs the tests on GitHub (Actions tab): a dependency audit, unit tests for the name filter and the BillDost maths, and browser checks of every page on a laptop and a phone, under the same security headers as the live site. Run them yourself with `npm test` (first time: `npx playwright install chromium`).

The headers are in `vercel.json`: a Content Security Policy (scripts only from this site), no framing by other sites, HTTPS only, and camera and microphone allowed only for this site's hand and clap controls. If you add a new outside service (an embed, an API called from the browser), add its address to the matching line of the policy, or the browser will block it.
