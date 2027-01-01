# Dirty$outh$yndicate — site walkthrough

These files make a simple static GitHub Pages site: a graffiti-style home page, a join/collaborate form, and a request-ticket page with a live price estimate. This GitHub feature IS A MUST for anyone out there who is FED UP with having to OVER PAY to register a domain. Here is a little summary of the sites general structure and what each file does (if you didn't already know, I think this is a simple way to illustrate each filetype's functioning html=words, css=style, js=function). Once, you finish writing out the coding for all your files, you simply just add them to the root of your repository <"your-username.github.io">, and it does the rest...

---

## What each file does

**`index.html`** — the home page. It has the big `Dirty$outh$yndicate` header, a short about section (“The wall”), service stickers, a skills tag cloud, placeholder project cards plus a link to your GitHub profile, and two widgets: “Want in?” (opens the join form) and “Need work done?” (goes to `request.html`). The join form lives in a `<dialog>` at the bottom of this file.

**`request.html`** — the client ticket page. The left (or upper, on a phone) panel is the estimate board. The other panel is the ticket form: name, city, email, phone, preferred contact method, job description, and “what trouble are you having?”

**`style.css`** — all of the look. At the top, CSS variables set the neon colors (`--acid`, `--pink`, `--cyan`, `--gold`) and the fonts (`Rubik Spray Paint` for the main tag, `Permanent Marker` for headings, `Sedgwick Ave Display` for the tagline, `Source Sans 3` for body text). `body` paints a night brick wall with a repeating SVG tile (no image files), a dark vignette, leftover spray-color washes, and a noise grain. The title glow is `text-shadow`; the drips under the header are a `::after` decoration. Cards use cream “sticker” backgrounds, a thick black shadow, and a slight rotation. `prefers-reduced-motion` turns those tilts off.

**`main.js`** — runs only on the home page. The first two lines are the settings to edit (`CONTACT_EMAIL` and optional `FORM_ENDPOINT`). It opens and closes the join dialog, checks required fields, builds a ticket number like `DSS-20261206-A3K9`, and either POSTs JSON to Formspree or shows a `mailto:` link with the message already filled in.

**`request.js`** — runs only on the ticket page. It has the same email settings, plus a `RATES` object. Every time you change a board field, `calculateEstimate()` updates the low–high range and the breakdown. Submit uses the same Formspree-or-mailto path, and the estimate is included in the ticket.

---

## Where the forms go

Both forms (the join form on `index.html` and the ticket form on `request.html`) POST JSON to
the Cloudflare Worker `https://dss-inbox.jayrawdogg2.workers.dev/submit`, set as `FORM_ENDPOINT`
in `main.js` and `request.js`. The Worker stores submissions in its D1 database; read them from
a terminal with the `dss-inbox` command (`dss-inbox list`, `dss-inbox watch`).

If the Worker cannot be reached within 12 seconds, the page offers a prefilled email instead,
so set `CONTACT_EMAIL` in both JS files to a real address.

Both pages carry a Content-Security-Policy `<meta>` tag. If you point `FORM_ENDPOINT` at a
different host (for example a Netlify relay or your own tunnel hostname), add that host to
`connect-src` in `index.html` and `request.html`, or the browser will block the send.
