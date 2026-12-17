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
- `manifest.webmanifest`, `sw.js`, `icons/`: home-screen install and offline cache
- `Runout Check.html` on the `main` branch: the original single-file app, kept unchanged

When you change any app file, bump `VERSION` in `sw.js` so installed copies pick up the change.

## Hosting

- Live at https://cobross9.github.io/runout-check/, served by GitHub Pages from the `pwa-split` branch of the public repo `cobross9/runout-check`.
- Pushing to `pwa-split` publishes to the live site, so confirm with the user before pushing.
- Features that rely on Claude's artifact runtime (`claude.use`: the manuals list, photo cloud backup and nameplate label reading) don't work on this host. They fail quietly.
