# ACE website

Static site for the ACE Android app, published with GitHub Pages.

- `index.html` – home: features, live "Try it" demo, stats, privacy, pricing, news, FAQ, contact
- `privacy.html`, `terms.html` – legal pages
- `404.html` – not-found page (uses `/ace-site/` absolute paths; change them if the site moves to a custom domain)
- `assets/` – CSS, JS, the orb logo and the Orbitron font (SIL OFL, see `assets/fonts/OFL.txt`)

No build step. Edit the HTML and push to `main`.

**Adding a news post:** copy an `<article class="news-item">` block at the top of the `#news` timeline in `index.html`. Add `extra` to its class to hide it behind "Show older updates".

**Play Store link:** when ACE is live, replace the two "Coming to Google Play" / "Google Play Soon" buttons in `index.html` with a link to the listing.
