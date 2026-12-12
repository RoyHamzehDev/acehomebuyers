# Ace Home Buyers — acehomebuyers.co

New Jersey only. Ace buys houses in NJ and nowhere else; the copy, map, schema and legal pages all say so.

Static marketing site. Plain HTML + one CSS file + one JS file. No framework, no build step.
Open `index.html` directly in a browser, or deploy the folder as-is to any static host (Render below).

```
index.html          Home (sellers): hero, deals, stats, before/after, net sheet, how it works,
                    where we buy, team, partners, video testimonials, FAQ, offer form
agents.html         Agent page + deal submission form
wholesalers.html    Wholesaler page + deal submission form
contact.html        General contact form (reads ?as=seller|agent|wholesaler)
privacy.html        Privacy policy template (SMS section)  — [REVIEW WITH ATTORNEY]
terms.html          Terms template (SMS terms)             — [REVIEW WITH ATTORNEY]
css/styles.css      All styles. Design tokens (colors, type scale, spacing) at the top in :root
js/main.js          All behavior. Everything editable is in the CONFIG object at the top
assets/             Logo, favicons, OG image, and every photo/video slot (see below)
robots.txt, sitemap.xml
```

All paths are relative, so the site works from `file://`, on the Render URL, and on acehomebuyers.co.

---

## 1. Connect the forms (Web3Forms — same setup as Sofi Home Buyers)

All four forms (seller offer, agent, wholesaler, contact) post to **Web3Forms**, which emails each
submission to you. There is no backend and no secret: a Web3Forms access key only tells Web3Forms which
inbox to email, and it is designed to sit in public page code (Sofi's does too). That's why there is no `.env`.

**In the Web3Forms dashboard (https://web3forms.com):**
1. Create a **new access key** for Ace. Do not reuse Sofi's key, or Ace leads will land in the Sofi inbox.
   Enter the inbox that should receive Ace leads: `info@AceHomeBuyersUSA.com`.
2. Open the key's settings and set the form name to "Ace Home Buyers" and confirm the recipient email.
3. If your plan offers domain restriction / allowed domains, add `acehomebuyers.co` (and your
   `*.onrender.com` URL while testing) so the key only works from your site.
4. Add `notify@web3forms.com` to your contacts / safe senders so lead emails don't go to spam.

**In the code:** open `js/main.js` and paste the key:

```js
WEB3FORMS_ACCESS_KEY: 'YOUR-ACE-WEB3FORMS-ACCESS-KEY',   // ← replace
```

Until it's set, forms validate normally but show "This form is not connected yet" instead of sending.

**What every submission contains**
- `form_type`: `seller` | `agent` | `wholesaler` | `contact`
- `source_page`: page + form id, e.g. `index.html#offer-form`, plus `Page URL`
- Every visible field, labeled (e.g. "Property address", "Condition", "Assignment fee")
- `email` (Web3Forms uses it as Reply-To, so you can reply straight to the lead)
- `SMS/call consent`: "Yes, checked at <ISO timestamp>" and `Consent wording shown`: the exact
  text the person agreed to. Keep these emails; they are your TCPA consent record.
- Subject line: `New Seller lead: <address> (acehomebuyers.co)`

**Spam / reliability:** hidden `botcheck` honeypot (Web3Forms' own), client-side validation, phone
auto-formatting, a 20s timeout, and the same fallback as Sofi: if the background request fails, the form
does a normal POST and Web3Forms redirects back with `?sent=<type>` so the success message still shows.

---

## 2. Placeholders to replace

Drop files into `/assets` with these exact names and they appear automatically, on top of whatever is
there now. Until a file exists, you see an **original illustration** (hero, deals, before/after, acquisitions)
or, for team photos and testimonials, a styled placeholder block. Never a broken-image icon.
Real photos are optional: the illustrated site is launch-ready as is.

| File | What goes there | Size / ratio |
|---|---|---|
| `hero.mp4`, `hero-mobile.mp4`, `hero-poster.jpg` | **Done.** Made from your `ace-bg-vid-1.mp4` (see "Hero video" below) | 720p / 540p / still |
| `before-1.jpg` / `after-1.jpg` | Kitchen before/after (same framing) | 4:3, ~1200×900 |
| `before-2.jpg` / `after-2.jpg` | Bathroom before/after | 4:3 |
| `team-1.jpg` … `team-3.jpg` | **Done.** Anthony Casamento, Corey Casamento, Elias Halabi (cropped from `assets/Team/`; also used on the agent/wholesaler pages) | 4:5, 600×750 |
| `team-group.jpg` | Wide team photo (e.g. the team on a job site), homepage team section | 21:9, ~1600×686 |
| `agent-listing-1.jpg` | Listing photo for the partner-agent card on agents.html (shows an illustration until added) | 3:2 |
| `wholesaler-story.mp4` + `.jpg` | Wholesaler video testimonial + poster, wholesalers.html | 16:9 |
| `logos/…` | Brokerage / title-company logos for the strip on agents.html (only ones Ace has closed with); replace each `[Brokerage N]` tile with an `<img>` | transparent PNG/SVG |
| `testimonial-1.mp4` … `testimonial-3.mp4` | **Done.** Seller videos (compressed from `assets/Testimonials/`). Still needed: each seller's name, town and a short quote | vertical 9:16 MP4 |
| `testimonial-1.jpg` … `testimonial-3.jpg` | **Done.** Poster frame for each video | 9:16 |

Already generated from your logo (`ace-logo.jpg` is the untouched original):
`logo-mark.png` (header), `logo.png` (transparent), `logo-reverse.png` (footer, white text),
`favicon-32.png`, `apple-touch-icon.png`, `icon-512.png`, `og-image.png` (social share card, built
from the hero illustration + logo).

### Real content now on the site
- **Closed deals** (from public records on Redfin/Zillow, Dec 2026): 72 Stewart St, Demarest (Feb 2026);
  257 10th St, Palisades Park (May 2026); 100 Oak Dr, Upper Saddle River (2026);
  93 Lambert Pl, Paramus (Sep 2026); 1022 Anderson Ave, Fort Lee (Oct 2026);
  1051 Harvard Pl, Fort Lee (just acquired). Prices are deliberately not shown on the site.
- **Property photos** (`deal-1..6.jpg`, `property-1..3.jpg`): cropped from `assets/Closed Properties`. Five are Google Street View captures and one (1022 Anderson Ave) is an NJMLS listing photo; each card carries a small credit line. Swap in Ace's own photos (same file names) when you have them.
- **Map pins**: the six closed homes stand as photo pins on the 3D NJ map (coordinates from the US Census geocoder). To add one, put it in the CLOSED list in `scripts/build-nj-map.mjs` and run `npm run map` in `/scripts`; h/dx set the stem height and lean so nearby pins fan out.
- **Seller videos** play without a name or quote. To caption one, add `data-name` and `data-place` to its button.
- The raw folders `assets/Team/`, `assets/Testimonials/` and `assets/Closed Properties/` are kept out of git;
  the site uses the processed copies.

### Stock photos currently in use
Free to use commercially under the [Pexels license](https://www.pexels.com/license/) (no attribution required).
They are placeholders for real Ace photos: replace the files, keeping the names.
- `before-1.jpg` / `after-1.jpg`: [17139803](https://www.pexels.com/photo/abandoned-ruined-kitchen-17139803/), [6523300](https://www.pexels.com/photo/interior-of-modern-kitchen-with-counter-6523300/)
- `before-2.jpg` / `after-2.jpg`: [33996092](https://www.pexels.com/photo/vintage-bathroom-interior-with-sink-and-tiled-walls-33996092/), [6934184](https://www.pexels.com/photo/interior-of-modern-bathroom-with-shower-cabin-and-sink-6934184/)
- `team-group.jpg`: [29299826](https://www.pexels.com/photo/architects-reviewing-construction-blueprints-outdoors-29299826/) (hands only, so it doesn't present strangers as Ace staff)

Each before/after pair shows two different rooms, so the site labels them "Example photos". Remove that line
(`ba-note` in index.html) once you have real same-room pairs.

### Illustrations and the NJ map (`/scripts`)
Everything in `assets/illustrations/` and the county map inside `index.html` is generated by two small
Node scripts. The live site never runs them and loads no libraries; they only write static SVG.

```
cd scripts
npm install              # once (us-atlas, topojson-client, d3-geo — build-time only, not deployed)
npm run illustrations    # rewrites assets/illustrations/*.svg (houses, hero street, before/after, spots)
npm run map              # rewrites the NJ county SVG between <!-- NJ-MAP:START/END --> in index.html
```

- **Illustration system** (top of `build-illustrations.mjs`): logo navy + sky and tints only, 2px strokes
  everywhere, 3-unit corner radius, light from the upper left. NJ house types: center-hall colonial,
  Cape Cod, split-level, two-family, shore bungalow, raised ranch. Every file is under 15 KB.
- **Map**: real county lines from the U.S. Census (via `us-atlas`), projected once. Which counties are
  sky blue still comes from `CONFIG.counties` in `js/main.js`; you don't need to rerun anything for that.

### Hero video
The hero plays `hero.mp4` (720p, 2.4 MB) on desktop and `hero-mobile.mp4` (540p, 0.9 MB) on phones, with
`hero-poster.jpg` shown instantly before it starts. All three were made from `ace-bg-vid-1.mp4` (1080p60,
20 MB), which is kept out of git. The footage is desaturated and tinted navy → sky in CSS (`.hero__video`,
`.hero__tint` in styles.css), so any clip you swap in will match the site. The video starts once the page is
idle, pauses when scrolled away, and is skipped for reduced-motion and data-saver visitors.

To swap in a new clip, with ffmpeg installed:
```
ffmpeg -i NEW.mp4 -an -vf "scale=1280:-2,fps=30" -c:v libx264 -preset slow -crf 27 -movflags +faststart assets/hero.mp4
ffmpeg -i NEW.mp4 -an -vf "scale=960:-2,fps=30"  -c:v libx264 -preset slow -crf 30 -movflags +faststart assets/hero-mobile.mp4
ffmpeg -ss 1 -i NEW.mp4 -frames:v 1 -vf "scale=1280:-2" -q:v 10 assets/hero-poster.jpg
```

### 404 page
`404.html` uses root-relative links (`/css/styles.css`) so it renders at any missing URL. Render's docs
don't say whether a root `404.html` is served automatically: after deploying, open a made-up URL like
`https://acehomebuyers.co/nope` to check. If you get Render's default page instead, add a rewrite rule in
the Render dashboard (Redirects/Rewrites: source `/*`, destination `/404.html`, action Rewrite). Render only
applies rules when no file exists at the path, so real pages are unaffected; the catch is that the
page then returns status 200 instead of 404.

**Text placeholders.** Search the project for these. Every one is also next to a `TODO` comment.
- Copy follows Nobu Holdings' wording (same owner). Every Nobu-specific fact was turned into an Ace
  placeholder in brackets: `[14]` days, `[3]%` co-op, `[the hour]`, `[100]%` on-time funding,
  `[Hundreds of]` homeowners, `[60 seconds]`, `[Countless times]`, `[X]+` partner homes. Confirm or edit each one.
- The Silver / Gold / Platinum partner tiers on agents.html describe a program; confirm Ace runs it.
- `[X]`: numbers to confirm (days to close, hours to call back, etc.) in FAQ, steps, partner pages
- `[Town], NJ`, `$XXX,XXX`, `[X] bd · [X] ba`: deals, properties, before/after captions, testimonials
- `[Name]`, `[Role]`, `[North / Central / South Jersey]`, `[Short bio…]`: team cards in `index.html`
- `[Seller name]`, `[Testimonial quote]`: testimonial cards (also the `data-name` / `data-place` attributes)
- `Mon–Sat, [8am–8pm] ET`: hours (footer, contact page, and `openingHoursSpecification` in the JSON-LD).
  Phone (201) 694-9663 and email info@AceHomeBuyersUSA.com are already filled in on every page and in the JSON-LD.
- Buy box tables on `agents.html` and `wholesalers.html` ("New Jersey only: [counties you cover]")
- `[REVIEW WITH ATTORNEY]`, `[Month DD, YYYY]`, `[Mailing address]`: privacy + terms (Terms are governed by NJ law; the privacy page flags the NJ Data Privacy Act for your attorney)
- JSON-LD in `index.html` and `contact.html`: `telephone`, hours, and a street address/town/ZIP if you have a public office (`areaServed` is already New Jersey)

Header and footer are repeated in each HTML page, so update the phone/hours in all six.

---

## 3. Edit numbers without touching HTML (`js/main.js` → `CONFIG`)

```js
stats: {                       // "What we do" tiles. null shows "XX"
  homes:  { value: null, prefix: '',  suffix: '+' },   // e.g. value: 140
  days:   { value: null, ... },                        // average days to close
  fees:   { value: null, prefix: '$' },                // e.g. 0  → "$0"
  counties: { value: null, ... }                       // NJ counties you buy in
},
counties: ['Atlantic', 'Bergen', … 'Warren'],          // all 21 NJ counties on by default; delete any you don't buy in
netSheet: { price: 450000, payoff: 200000, agentPct: 5.5, closingPct: 2, prepPct: 1,
            concessionsPct: 2, carrying: 6000, repairs: 15000, asIsPct: 20, ... },
earnings: { agent: {...}, wholesaler: {...} }          // partner estimator defaults
```

Stat numbers render immediately (they never show 0) and count up when scrolled into view
(instantly for visitors with reduced motion turned on).

The "Where we buy" map is a tile map of New Jersey's 21 counties (north at the top, the shore on the
right). Counties in `CONFIG.counties` show navy; the list under the map groups them into North, Central and
South Jersey. `closingPct` defaults to 2% because NJ sellers pay the realty transfer fee.

Colors, type scale and spacing are CSS custom properties at the top of `css/styles.css`.
Navy `#232562` and sky `#4ea4dc` were sampled from the logo. `--sky-ink` (`#2672a6`) is a darker shade
of the same blue, used only for sky-colored text on white (the logo sky fails AA contrast as small text).

---

## 4. Deploy on Render (Static Site)

1. Render dashboard → **New → Static Site** → connect `RoyHamzehDev/acehomebuyers`.
2. Branch: `main`. **Build command:** leave empty. **Publish directory:** `.` (repo root).
3. Create. Every push to `main` redeploys.
4. **Custom domain:** Settings → Custom Domains → add `acehomebuyers.co` and `www.acehomebuyers.co`,
   then add the DNS records Render shows at your registrar. Render issues HTTPS automatically.
5. After the domain works, submit `https://acehomebuyers.co/sitemap.xml` in Google Search Console.

---

## 5. Before launch checklist
- [ ] **Unblock search engines** (the site is hidden from Google while it's being built):
      remove the `<meta name="robots" content="noindex, nofollow">` line (marked `TODO (LAUNCH)`) from
      index, agents, wholesalers, contact, privacy and terms; then in `robots.txt` delete the
      `Disallow: /` block and uncomment the real rules. Keep the noindex on `404.html`.
- [ ] Web3Forms key pasted; one test submission from each form arrives in the inbox
- [ ] All `[X]`, phone, hours and buy-box placeholders replaced
- [ ] Real photos/videos in `/assets`; hero `<video>` uncommented if using `hero.mp4`
- [ ] `CONFIG.stats` and `CONFIG.counties` set to real values
- [ ] Privacy + Terms reviewed by an attorney and the red `[REVIEW WITH ATTORNEY]` banners removed
- [ ] SMS consent wording reviewed with whoever runs your texting platform (A2P 10DLC registration)
