# Runout Check

An HVAC field app used by one technician, on a tablet, during service calls.

## Rules

1. **Checklist layout.** One line per part, and only one line open at a time.
2. **Parts look like real components.** Draw each part to look like the real component. Research what it actually looks like; don't guess.
3. **My own tool comes first.** The app is the technician's own tool. The customer option sheet is a separate part of the app.
4. **Tier names.** The tiers are named **economy**, **mid-range** and **premium**.
5. **Never guess details that haven't been given.** If something is missing (a spec, a price, a model or a behavior), ask instead of making it up.
6. **Ask before adding anything new.** This covers features, screens, options and dependencies.

## Files

- `index.html`: page markup
- `css/app.css`: styles
- `js/app.js`: app logic
- `js/label.js`: the label photo reader. It reads a nameplate photo on the device, with the Tesseract in `vendor/tesseract/`
- `manifest.webmanifest`, `sw.js`, `icons/`: home-screen install and offline cache
- `Runout Check.html` on the `main` branch: the original single-file app, kept unchanged
- `tools/`: checks for the label reader, run on the PC with Python 3. They are not part of the app or its offline cache. `label-score.py` scores the reader on the private `label-tests/` photos, and `label-check.py` reads made-up plates

When you change any app file, bump `VERSION` in `sw.js` so installed copies pick up the change.

To change `js/app.js`, change its section file in `src/`, never `js/app.js` by hand. Then run `python tools/join-app.py`, which joins `src/` into `js/app.js`. `src/READ ME.txt` lists the files and says how the join works.

## Hosting

- Live at https://cobross9.github.io/runout-check/, served by GitHub Pages from the `pwa-split` branch of the public repo `cobross9/runout-check`.
- Pushing to `pwa-split` publishes to the live site, so confirm with the user before pushing.
- The one feature that still relies on Claude's artifact runtime (`claude.use`: photo cloud backup) doesn't work on this host. It fails quietly. (The manuals list that also needed it was removed in v203; manuals are kept on the device.) Nameplate label reading is not one of them: since v173 it runs on the device (`js/label.js`), with no service, and works offline.
