# Creative Skin

Website for **Creative Skin**, a tattoo studio at 17 Arch Drive, Phase 4, Braamfischerville, Soweto.

Get creative with your skin.

- **Studio:** 17 Arch Drive, Phase 4, Braamfischerville, Soweto, Johannesburg
- **Hours:** Open every day, 08:00–18:00 (SAST)
- **Book or call:** WhatsApp or phone 068 422 5262
- **Deposit:** R260, paid after the artist confirms your day and time
- **TikTok:** [@creative.skin2](https://www.tiktok.com/@creative.skin2)

**Live site:** [gdotaim.github.io/creative-skin](https://gdotaim.github.io/creative-skin/)

**Owner admin (post new work):** [gdotaim.github.io/creative-skin/admin/](https://gdotaim.github.io/creative-skin/admin/) — not linked from the public site, and not listed on Google.

This is a static site (HTML, CSS and JavaScript, no build step) hosted on GitHub Pages. New work is stored in Supabase. The public page is still marked `noindex` until Creative Skin is ready to appear in Google search.

![Desktop home](docs/screenshots/desktop-home.jpg)

*The live homepage on a desktop screen, photographed 2 December 2026.*

![Mobile home](docs/screenshots/mobile-home.jpg)

*The same page on a phone, with the Book on WhatsApp and Call bar at the bottom.*

![Mobile overview of every main screen](docs/screenshots/mobile-overview.jpg)

*A walk through the mobile site: hero, menu, gallery, lightbox, services, how it works, booking, visit, FAQ and footer.*

## What’s on the site

- A dark black-and-gold page that matches the studio’s work
- A filterable gallery: black-and-grey realism, portrait, memorial and dates, floral and fine-line, lettering, and anime
- A photo viewer (lightbox) you can swipe through on a phone, with a **Book something like this** button that fills in the booking form
- A booking form that opens WhatsApp to 068 422 5262 with the client’s idea already written out — no payment is taken on the site
- The R260 deposit, clearly marked, with a note that the payment method is still to be confirmed
- Address, a Google Map, opening hours and an “open now” badge in Johannesburg time
- A sticky **Book on WhatsApp** and **Call** bar on phones, which hides when you reach the form
- Large tap targets (at least 44px) and a mobile menu
- An owner admin page, described below, for posting new work from a phone

![Gallery of real client work](docs/screenshots/gallery.jpg)

*The live gallery, loaded from Supabase. Filter by style, tap a piece to open it larger.*

![Filled booking form](docs/screenshots/booking-filled.jpg)

*A sample booking. The green panel is a preview of the WhatsApp message that will be sent to the studio. Nothing is charged on this page.*

![Visit section with address, hours and map](docs/screenshots/visit.jpg)

*Find the studio at 17 Arch Drive, Phase 4, Braamfischerville, with daily hours and a map.*

## History

Times below are in SAST (Africa/Johannesburg).

**1 December 2026.** We looked at the old concept page in [the-hub](https://gdotaim.github.io/the-hub/tattoo/), which was a dark black-and-gold site for a placeholder studio called “Ink Bay Tattoo,” and at the public TikTok for this business, [@creative.skin2](https://www.tiktok.com/@creative.skin2) (“Get creative with your skin”). The TikTok didn’t publish an address, prices or a website, so we worked from the videos and from details the owner later confirmed.

The owner sent stills from their TikTok. Those were cleaned and cropped (TikTok buttons and captions removed) into a portfolio of 15 pieces, mostly black-and-grey realism, with portraits, memorial work, florals, lettering and anime.

The site was then rebuilt around the real studio: Creative Skin’s name and bio, the cleaned photos in a filterable gallery, WhatsApp booking, the Braamfischerville address with a map, daily hours, and the R260 deposit. A mobile pass added the sticky book-and-call bar, 44px tap targets and a swipeable lightbox.

The page was published to its own GitHub repo, [GdotAiM/creative-skin](https://github.com/GdotAiM/creative-skin), at 21:50 SAST, at the live link above. It is not part of the Hub at The Curve site. The page stayed hidden from Google.

**2 December 2026.** A Supabase backend and a phone-friendly admin page were added so the owner can post new work themselves. Sign-in is a magic link (no password). Two authorised people can post. The public gallery now reads from Supabase, and falls back to the original 15 photos in the page if that request fails.

![Portfolio contact sheet of the 15 launch pieces](docs/screenshots/contact-sheet.jpg)

*The 15 launch photographs, provided by the owner and cleaned for the site.*

## How the owner posts new work

The admin page is built for a phone. Only authorised emails can get in.

1. On your phone, open [the admin page](https://gdotaim.github.io/creative-skin/admin/).
2. Enter the email that was set up for you and tap **Email me a sign-in link**.
3. Open that email on the same phone and tap the link. You should land on **Post new work**.
4. Tap **Choose a photo** and pick one from your gallery, or take one now.
5. Choose a style. Add a short caption and a placement if you like (for example “forearm”).
6. Only post photos your client has agreed to share. Tap **Post**.

The photo is shrunk on your phone (to a maximum of 1600 pixels, saved as WebP or JPEG) so it uploads quickly. It should appear on the website within about a minute.

Under **Your work** you can:

- **↑ Up / ↓ Down** — change the order. New posts start at the top.
- **Hide / Show** — a hidden piece stays saved but does not appear on the website.
- **Delete** — removes the piece for good, including the photo. You will be asked to confirm.

If you sign in with an email that is not allowed to post, you will see **Not authorised** and you will not be able to change anything. That rule is enforced in the database, not only on the page.

A slightly longer version of this guide, including how a maintainer adds or removes an admin, is in [ADMIN.md](ADMIN.md).

![Admin sign-in](docs/screenshots/admin-login.jpg)

*The admin sign-in screen. You get a link by email; there is no password.*

![Admin post form](docs/screenshots/admin-post-form.jpg)

*Post new work: pick a photo, choose a style, add an optional caption and placement, then Post.*

![Admin gallery manager](docs/screenshots/admin-manage-list.jpg)

*The manage list: move a piece up or down, hide it from the website, or delete it.*

## How it is built

The public site is plain files on GitHub Pages. There is no server of our own to run. The gallery and the admin page talk to a Supabase project (free tier) in London (`eu-west-2` — Cape Town was not offered).

- **`works` table** — each row is a tattoo: photo path, caption, style, optional extra styles, placement, sort order, published flag, and image size. The public can only read rows that are published. Only signed-in admins can add, edit or delete.
- **`admins` table** — a list of authorised user IDs. A signed-in person can only see their own row, which is how the page decides whether to show the posting form.
- **`works` storage bucket** — anyone can view a photo once they have the link (so the gallery can show them). Only admins can upload, replace or delete files.
- Row-level security is on for both tables and for storage writes.
- The public site uses a simple request to Supabase with the **publishable (anon) key**, which is safe to include in the page. What that key is allowed to do is decided by those security rules. The secret service-role key is not in this repo and must never be added.
- If the gallery request fails or is slow, the page keeps the 15 photos that are already in `index.html`, so the site still looks complete.
- The admin page uses a copy of supabase-js (v2.120.0) kept in this repo, so it does not depend on a third-party script host.

### Files

```
index.html              Public site
tattoo.css              Styles
tattoo.js               Menu, gallery, lightbox, WhatsApp booking, opening hours
supabase-config.js      Public Supabase URL and publishable key only
img/                    Launch photos, favicon and share image (also used as the gallery fallback)
v2/                     Rotary-pen illustration (a concept render, labelled as such)
admin/                  Owner posting page (noindex)
  index.html, admin.css, admin.js
  vendor/               Vendored supabase-js
docs/screenshots/       Images used in this README
supabase/schema.sql     Reference copy of the database setup
ADMIN.md                Owner and maintainer notes for posting
404.html                GitHub Pages “not found” page
```

## For maintainers

### Preview locally

From this folder:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080/ and http://localhost:8080/admin/

### Publish a change

This repo’s `main` branch is the live site. After a push, GitHub Pages rebuilds https://gdotaim.github.io/creative-skin/ in about a minute. Check the live page after you push, including the gallery (which should still show the Supabase photos) and `/admin/`.

### Adding or removing an admin

Do not put real admin email addresses in public files. The steps, with placeholder addresses, are in [ADMIN.md](ADMIN.md). In short: create the person as a confirmed user in the Supabase Auth dashboard (so they can request a magic link), then insert their user ID into `public.admins`. To remove access, delete their row from `public.admins`.

### Sign-in links (one-time dashboard setting)

For the magic link to return to the admin page, set these in the Supabase dashboard under **Authentication → URL Configuration**:

- **Site URL:** `https://gdotaim.github.io/creative-skin/admin/`
- **Redirect URLs:** `https://gdotaim.github.io/creative-skin/admin/**`

Until this is set, a sign-in email may send the owner to the wrong place.

### Public sign-ups

The admin page asks Supabase not to create a brand-new user when someone types an unknown email. A new user would also have no write access. To close sign-ups fully, turn off **Allow new users to sign up** under Authentication → Sign In / Providers in the dashboard.

### Gallery fallback

The 15 launch photos and their captions stay in `index.html` on purpose. If you add a lot of new work and later want the fallback to match, update that list — but it is only used when the live gallery cannot be fetched.

## Security

- Only the public publishable key is in this repository (`supabase-config.js`). Never commit the service-role or secret key.
- Row-level security limits what that public key can do: read published work, nothing else. Writes need a signed-in admin.
- `/admin/` sends `noindex, nofollow, noarchive` so it should not appear in search results.
- The public site is also `noindex` until go-live (see below).
- Public sign-ups should be turned off in the dashboard when you can (see above).

## To be confirmed, and what’s next

These are marked on the site as “to be confirmed” and are not stated as settled policy:

- Prices (the site says “Price on consultation — WhatsApp your idea”)
- Artist name
- Instagram (only TikTok is listed)
- Payment method for the R260 deposit, and whether it comes off the final price
- Reschedule and refund terms
- Creative Skin’s own aftercare instructions and touch-up policy
- Health permit / hygiene claims (none are stated on the site)
- Client consent for the portfolio photos to be shown here
- The Google Maps pin, which is found by address search — please confirm it lands on 17 Arch Drive, Phase 4

When the studio is ready to go live in search:

- Remove the `noindex` tag on the public page and add the site to a sitemap / robots.txt
- Set up a Google Business Profile with the same address, hours and phone number
- A custom domain can be added later in the repo’s GitHub Pages settings, with the absolute URLs in `index.html` updated to match

## Credits

Portfolio photographs are of real work by Creative Skin. They were provided by the owner, cleaned from stills of the studio’s TikTok [@creative.skin2](https://www.tiktok.com/@creative.skin2). The rotary-pen illustration is a concept render, labelled as such on the page, and is not a photo of the studio’s own machine.

## Note

This site is a standalone publication for Creative Skin. It is not the Hub at The Curve site.
