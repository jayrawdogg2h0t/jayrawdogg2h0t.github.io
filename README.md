# Dirty$outh$yndicate — site walkthrough

These files make a simple static GitHub Pages site: a graffiti-style home page, a join/collaborate form, and a request-ticket page with a live price estimate. There is no build step. Open the HTML files in a browser, or upload them as-is.

Your repo today (`jayrawdogg2h0t.github.io`, default branch `main`) only has a `LICENSE` file (Apache 2.0). There is no `index.html` yet, and https://jayrawdogg2h0t.github.io currently 404s. Upload these new files next to `LICENSE` — do not delete the license.

---

## 1. What each file does

**`index.html`** — the home page. It has the big `Dirty$outh$yndicate` header, a short about section (“The wall”), service stickers, a skills tag cloud, placeholder project cards plus a link to your GitHub profile, and two widgets: “Want in?” (opens the join form) and “Need work done?” (goes to `request.html`). The join form lives in a `<dialog>` at the bottom of this file.

**`request.html`** — the client ticket page. The left (or upper, on a phone) panel is the estimate board. The other panel is the ticket form: name, city, email, phone, preferred contact method, job description, and “what trouble are you having?”

**`style.css`** — all of the look. At the top, CSS variables set the neon colors (`--acid`, `--pink`, `--cyan`, `--gold`) and the fonts (`Rubik Spray Paint` for the main tag, `Permanent Marker` for headings, `Sedgwick Ave Display` for the tagline, `Source Sans 3` for body text). `body` paints a night brick wall with a repeating SVG tile (no image files), a dark vignette, leftover spray-color washes, and a noise grain. The title glow is `text-shadow`; the drips under the header are a `::after` decoration. Cards use cream “sticker” backgrounds, a thick black shadow, and a slight rotation. `prefers-reduced-motion` turns those tilts off.

**`main.js`** — runs only on the home page. The first two lines are the settings to edit (`CONTACT_EMAIL` and optional `FORM_ENDPOINT`). It opens and closes the join dialog, checks required fields, builds a ticket number like `DSS-20261206-A3K9`, and either POSTs JSON to Formspree or shows a `mailto:` link with the message already filled in.

**`request.js`** — runs only on the ticket page. It has the same email settings, plus a `RATES` object. Every time you change a board field, `calculateEstimate()` updates the low–high range and the breakdown. Submit uses the same Formspree-or-mailto path, and the estimate is included in the ticket.

---

## 2. Customize these first (before people use the site)

1. **Your email.** In **both** `main.js` and `request.js`, change:

   ```js
   const CONTACT_EMAIL = "you@example.com";
   const FORM_ENDPOINT = "";
   ```

   Leave `FORM_ENDPOINT` empty to use mailto (a link that opens the visitor’s email app). To collect submissions in a form inbox instead, create a free form at [formspree.io](https://formspree.io), then paste the endpoint (like `https://formspree.io/f/xxxxxxxx`) into `FORM_ENDPOINT` in both files.

2. **Your prices.** In `request.js`, edit the `RATES` object. The numbers in there now (`$65/hr` for web work, `$75` parts allowance, and so on) are **placeholder examples, not real prices**. Change them before anyone treats the board as your rate.

The math, so you can trust it: midpoint = (hours × hourly rate, plus a per-device add-on for hardware/refurb) × urgency × location, then a flat parts fee if checked. The range is 80%–125% of that midpoint. If hours are left blank, it uses 4 / 12 / 30 hours for small / medium / large.

**Also edit when you are ready:** the skills list in `index.html` (marked with a “PLACEHOLDERS” comment), the two project cards, and any of the about/service wording.

---

## 3. How to publish

### Option A — GitHub’s website (works from a phone)

1. On your phone, copy these six files somewhere you can pick them (Downloads is fine): `index.html`, `request.html`, `style.css`, `main.js`, `request.js`, `README.md`.
2. Open [https://github.com/jayrawdogg2h0t/jayrawdogg2h0t.github.io](https://github.com/jayrawdogg2h0t/jayrawdogg2h0t.github.io) and sign in.
3. Above the file list, open the **Add file** menu and choose **Upload files**. (You can also drag files onto the repo page.)
4. Drop the six files in, or tap **choose your files**. Keep them at the repo root (same level as `LICENSE`), not inside a folder.
5. Type a short commit message, for example `Add Dirty$outh$yndicate site`.
6. Choose to commit directly to the **`main`** branch (not a new branch). GitHub’s current docs label the final button **Propose changes**; on some accounts it still reads **Commit changes**. Tap that green button.

### Option B — git from Termux

GitHub no longer accepts your account password for `git push` over HTTPS. Use a [personal access token](https://github.com/settings/tokens) (when asked for a password, paste the token) or an SSH key.

```bash
pkg install git
git clone https://github.com/jayrawdogg2h0t/jayrawdogg2h0t.github.io.git
cd jayrawdogg2h0t.github.io
# copy the six site files into this folder (next to LICENSE)
git add index.html request.html style.css main.js request.js README.md
git commit -m "Add Dirty\$outh\$yndicate site"
git push origin main
```

---

## 4. Check that GitHub Pages is serving it

1. In the repo, go to **Settings**. In the sidebar, under “Code, planning, and automation,” open **Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**. Choose the **`main`** branch and the **`/` (root)** folder, then **Save**.
3. Wait a minute or two. Then open [https://jayrawdogg2h0t.github.io](https://jayrawdogg2h0t.github.io). The ticket page is [https://jayrawdogg2h0t.github.io/request.html](https://jayrawdogg2h0t.github.io/request.html).
4. If you still see the old 404, hard-refresh: on a computer, Ctrl+Shift+R (Windows/Linux) or Cmd+Shift+R (Mac). On Android Chrome, close the tab and open the URL again, or tap the menu and Refresh. Settings → Pages will also show a “Visit site” link once it is live.

