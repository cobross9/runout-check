# Runout Check, the new app

Everything for the new app is in this one folder, `app/`, beside the live app. This file holds its rules. The `CLAUDE.md` one folder up is for the live app. Where the two differ, this one leads in here.

## Who it's for

- An HVAC technician's own tool, used on service calls: an Android phone (Chrome, 384 x 638) and an iPad (Safari, on its side, 1376 x 893), opened from the home screen, outside in the sun, often with no signal.
- On the phone the owner mostly gathers plates, readings and photos. On the iPad they finish the call and show the customer.
- Other techs may use it one day, so it's built clean from the start.
- The owner is a technician, not a programmer. Write to them in plain, everyday words and say what changes for them. Don't ask them to walk you through how they run a call.
- **The one word for this app is simplicity:** one thing at a time, one big button that is always the next thing, nothing bunched up, and still high quality. If something would clutter a page, don't add it. Ask.

## The design

- The design is the owner's `runout-check-daylight.zip` (its `READ ME.txt`, a mockup to tap through, pictures of every page at both sizes, and `words.json`). It isn't in the repo. Unzip it outside the repo.
- Match it: the same pages, words, look and order. Don't copy the mockup's code. Its limits, prices and test call are made up.
- The "checklist layout" rule in the live app's `CLAUDE.md` is for the live app. In here the design leads.
- A page is a real page with its own address, not a pop-up. Small windows are only where the design has them.

## Where it goes

- Repo `cobross9/runout-check`, branch `new-app`, started from `pwa-split` at 3223c07 (v205). Its address will be https://cobross9.github.io/runout-check/app/ (with the last slash).
- Don't change, move or delete anything outside `app/`. The live app has to keep working exactly as it does now. Compare with the point where `new-app` last took in the live branch: after `git fetch origin pwa-split`, `git diff --stat $(git merge-base HEAD origin/pwa-split)` must list only files in `app/`.
- Load `js/` and `vendor/` from where they are. What sits inside the live app's `js/app.js` gets copied into `app/` without its page parts.
- `3d/` and `vendor/three/` belong to another job. Stay out of both.
- Push only `new-app`, as you go. Never push to `pwa-split`, never open a pull request. The owner publishes with a separate prompt.

## What comes from the live app

Its rules decide every answer. The design decides the look, the flow and the words.

- Pressures, amps, target split, capacitors and gas: `src/diagnose` as of v205. The same readings have to give the same answer.
- Static pressure and zones: `src/system`, without its lines built on Manual D (the 0.15 to 0.35 and the 70 percent).
- The plate reader: `js/label.js`, `js/nomen.js`, `js/specs.js` and `src/label`. Keep the live camera scan, the near-miss suggestions, and saving and exporting lessons.
- The screenshot of a call: `src/call`, picked or pasted.
- Sending and opening a call, and Add what's new: `src/job`. On Android the file goes through the share menu as .txt.
- Photos: `src/photos`.
- New, not in the live app: dew point and enthalpy, and reading Fieldpiece screenshots (`readShot` in the mockup's `logic.js` already reads them).

## Fault, check, normal

- A Fault is a problem on the Found page.
- A Check isn't a problem yet. It shows as "check first" with the live app's own lines for what to look at, then asks what was found. What gets picked becomes the problem.
- One exception: a capacitor 6 to 10 % off is a problem right away, because the live app already says to replace it on that visit.
- Normal gets the green check.
- Starting amps are never a problem by themselves, because a good compressor starts close to its LRA. Show the number. "It struggles to start" is the technician's to mark.
- Nothing is shown to the customer as a problem unless it's a Fault, that capacitor, or something the technician picked or marked.

## Saving

- The call on screen saves itself as it goes. Closing the app or a dead battery loses nothing.
- After the first open it works with no signal, the plate reader too.
- All its saved names start with `rc2-`, never `runout-`. The live app's `sw.js` deletes every cache that starts with `runout-`, and on Android both apps share the same storage. Never change or delete anything the live app saved.
- The new app's offline copy reads only from its own cache. The live app's worker covers `app/` too, so prove that with the live app already opened on the same device, `app/` still opens the new app with no signal.
- Nothing goes into a call, and nothing already in it is replaced, without the technician's tap.
- Prices start empty. They get typed, and they stay on the device.
- It has its own version number, starting at 1, shown small on the empty call page, and an icon that can be told apart from the live app's.

## Rules that don't change

- The repo is public. Manuals and PDFs, customer details, photos, serials, lessons and secrets never go in it. Made-up data only in tests and pictures.
- No paid services, no outside services, no Cloudflare. Fonts and libraries are served from the repo.
- No build step and no Node to run it: plain files, because the owner's laptop only has Python 3.
- Only bind a server to 127.0.0.1, and stop it when you're done.

## Clean enough for other techs

- Every explanation is in our own words. Never copy wording, tables, drawings or photos from a brand or a book.
- Brand names are plain text only. No logos, badges or brand colors.
- For every limit or meaning that came from a manual or a chart, note the document and page in the code. Where the live app recorded no source, the code says so. Never make one up.
- The PT chart keeps its numbers, with a note of where they came from.
- No tables or wording from ACCA's or ASHRAE's books, and no "Manual D" or "Manual J" on any page. Textbook formulas are fine, so dew point and enthalpy stay.
- One duct stays out: the page, `src/runout`, `src/math` and the 28 duct cases, because they hold ACCA's duct tables. It comes back as its own job with other numbers. The live app keeps its duct math unchanged.
- Don't bring over the brand badges, the parts lists in `js/specs.js` (its model numbers are fine for checking a plate), or the button that saves a brand's manual to the device. If a page points to a manual, link to the maker's own site.

## Not now

Heating limits, fault codes, manuals, parts and specs, newer models, the 3D model, the other duct tools, logins, wiring diagrams, a load calculator. Don't build them and don't leave empty buttons for them. A unit's own page is where codes, manuals and specs will go.

## What the owner decided

1. **More than one system.** One call holds up to 6 systems, with a small System 1 / System 2 switch only when there's a second. The options cover the whole house, and each line says which system.
2. **Heat pump in heat.** Numbers only, no answer, until the limits are fixed.
3. **The icon on the phone.** For now the phone uses a Chrome tab. The icon is still made, because the iPad uses it. The phone's icon gets settled later.
4. **Job files from the live app** get turned away with a plain message (step 4).
5. **TXV or piston** is asked once per system, only when the model number doesn't say. Skipped counts as TXV.
6. **Return air, wet bulb, and one speed, two-stage or inverter** are asked only when they could change the answer.
   For 5 and 6: when an answer leans on something that was skipped (counted as a TXV, 78 °F return), See the numbers says so.
7. **Amps with no pressures.** Over 100 % of RLA is check first. Low amps just show the number.
8. **The split by itself** is check first outside the live app's target: 3 °F either way, or 14 to 20 °F with no wet bulb.
9. **Dew point, enthalpy and cooling delivered** are numbers only, not judged, at 350 CFM per ton.
10. **Zones** ask the live app's questions: where the extra air goes, the bypass setpoint, and static and supply temp with one zone calling.
11. **One duct** is left out for now.
12. **Gas input** has the dial size and the temperature rise with the plate's range.
13. **Airflow.** Total static under 0.20 with fair supply pressure is check first. A filter drop over 0.20 is check first. Static past 70 % of the rating is a plain green check with no sentence about it.
14. **Coil pressure drop** is asked only when static is too high. No discharge temp, no blower-table CFM.
15. **The names** of every answer are in `js/answers.js`, as approved.
16. **What it learns.** The live app's answer stays on the page, and what the technician picked last time for it goes first under Change. It never leads by itself. Their own wording for the same problem is used every time, and so are what they recommend and their prices.
17. **Putting a call back.** On the phone: every call from the last 7 days, and one that was never sent stays until it's sent or deleted. On the iPad a finished call goes after 7 days even if it was never sent.
18. **"Or pick one"** on a unit's page is the last models used in this app, hidden until there are some.
19. **The extra pages** are built as they were drawn, except the one for a duct.
20. **Small things.** Spoken and pasted numbers keep their tenths. With no plate to say, pressures wait until a refrigerant is picked. The question about superheat at the evaporator coil is a line to look at. For a Fault, the live app's lines go at the bottom of See the numbers. A capacitor that reads high leads with the warning that it's usually the clamp on the wrong wire. The measured size question covers both ways, while it runs, or with the power off and discharged. Supply air warmer than the return says to read it again with the cooling on. Every tap area is 44 or bigger. Gas input shows a furnace even when none is in. Practice scan stays in the live app only.

## The steps

Each one is something to try on the phone and the iPad. A button or row appears only with the step it belongs to.

1. **A whole call, typed.** Every check with the keys or the keyboard's microphone, Found to options to finish, saving, no signal, putting a call back. A button that opens typing says Type the plate, not Scan, until scanning works.
2. **Plates and photos.**
3. **Screenshots**, the customer's and the Fieldpiece ones.
4. **Phone to iPad.**

After each step: push `new-app`, stop, and give a short report in plain words: what works, what doesn't yet, pictures at both sizes, and what to try on each device.

## Before a step is done

- Random readings on all five refrigerants give the same answers as v205, with none different that the owner didn't approve.
- The owner's own reading (suction 101.6, head 326.5, suction line 34.4, liquid line 85, outdoor 85) comes up as Check the airflow, with Too much refrigerant as one of the choices.
- Every page matches the design's picture at both sizes: nothing covered, cut off or bunched up, and tap targets 44 or bigger.
- It opens and keeps the call with no signal, also with the live app already opened on the same device.
- `git diff` against the point where `new-app` last took in the live branch (`git merge-base HEAD origin/pwa-split`) lists only files in `app/`.
- Nothing in `app/` has a logo, a brand's own wording, or a table from an ACCA or ASHRAE book.
- This file holds the rules above for the next session.

## Where it stands

Step 1 is built, on `new-app` only. Not published. Steps 2 to 4 aren't started, and nothing on a page hints at them.

## How it's put together

Plain files, loaded in order by `index.html`. Every script starts `(RC => {` and ends `})(window.RC = window.RC || {});`, so everything hangs off `RC`.

- `js/rules/`: the live app's rules without their page parts, each with a note of where its numbers came from. `cooling.js` keeps the live app's own names and lines word for word, so the check can compare them. No page shows them raw except as lines to look at.
- `js/answers.js`: what this app calls each answer, what to look at, what to pick. `js/words.js`: parts, problems, what the customer reads, the lines on an option.
- `js/checks.js`: the checks and their questions, in order, and which ones are asked only when they'd change the answer.
- `js/plate.js`: what a model number says (uses the live `js/nomen.js`). `js/hear.js`: numbers said or pasted.
- `js/call.js`: a call, its problems, its options, and what's learned when it's finished. `js/store.js`: saving. `js/nav.js`: addresses and Back. `js/ui.js`: drawing. `js/pics.js`: which picture. `js/app.js`: what every page shares. `js/start.js`: opening, taps, typing, the offline copy.
- `js/pages/`: a page is a function in `RC.pages`, named by the first part of its address (`#/about/1.cap` is `RC.pages.about('1.cap')`). A tap is `data-go` (an address) or `data-act` (a function in `RC.acts`), typing is `data-in` (`RC.inputs`), a small window is in `RC.windows`.
- Drawing only touches what changed. A field that's being typed in must stay the same field, or the keyboard closes in the middle of a word.
- Saved: the database `rc2-app` (`now` holds the call on the screen, what was learned, the last models used, and `aside`, a call that couldn't be shown; `done` holds finished calls), and `rc2-trail` for a reload. The offline copy is the cache `rc2-app-<version>`.

**When a file in `app/` changes, or the live `js/nomen.js` does:** raise the version in two places, `VERSION` in `sw.js` and `<meta name="version">` in `index.html`. A new file also goes in `FILES` in `sw.js`. `app/tests/files.js` says when one was forgotten.

## The checks

They need Node and Playwright, which Claude's cloud computer has and the owner's laptop doesn't. They're no part of the app. Run each from the repo's folder; most take under half a minute.

- `node app/tests/files.js`: version, offline list, saved names, no outside address, nothing that must not be in here, nothing changed outside `app/`.
- `node app/tests/same-answers.js 6000 11`: random readings on all five refrigerants, capacitors, gas and static against v205's own code. Use another last number each time.
- `node app/tests/plates.js` and `node app/tests/say.js`: model numbers and spoken readings against the live app.
- `node app/tests/calls.js`: whole calls tapped through at both sizes. `node app/tests/typing.js`: every field, letter by letter.
- `node app/tests/pages.js phone ipad`: opens over 500 pages at each size and says what's cut off, covered, squeezed or under 44. Also `ipadtouch`, `small`, `tall`, `sideways`, `standing`, `half`, `typing`, `ipadtyping`. `PICTURES=<folder outside the repo>` keeps a picture of each.
- `node app/tests/saving.js`: tries to lose a call. `node app/tests/offline.js`: no signal, with the live app opened first, last, or updated later. `node app/tests/monkey.js 3000 1`: taps at random.
- `node app/tests/ask.js cool suction=118 head=332 outdoor=85`: asks the rules one thing.
- There's no Safari here. Everything was checked in Chrome's engine at the iPad's size, so what's special to an iPad needs a look on the real one: its keyboard, the microphone, the home-screen icon, and no signal.

## Settled while building step 1

- **Typing.** A number stays beside the call until Next puts it in. Back drops it, and closing the app keeps it. The keyboard's Next goes to the next field, and its Done presses the big button.
- **Tapping.** The big button ignores a second tap in the first 0.3 seconds of a new page, and nothing counts while the browser is still going back. The device's Back closes an open window first.
- **Found.** More than 3 problems are laid out in rows of 3 (4 of them two by two). When the steps don't fit at 44 wide on the phone, the problems share one tap at the top that opens Found.
- **Options.** At most 6. "+ Another mid-range" copies the one it's on, right after it. A price goes on the same line in every option of that system, and on another system's line of the same name only when that one has none. Changed words go to the same line in every option. With nothing on the options yet, Options opens the page that changes them.
- **A capacitor's bar** is what it measured over what it's rated for. The mark is at 94 %, or at 106 % for one that reads high.
- **A compressor marked by hand**, once its starting amps are typed, says what it pulled to start and opens the amps check's numbers.
- **Units.** With a model it doesn't know, the first choice (Condenser, Gas furnace) starts picked.
- **Put a call back** has a quiet Delete, on the phone only.
- **Numbers.** 0.38 and not .38, a real minus sign, and air moved rounded to 10 CFM.
- **Nothing gets thrown away.** A saved call that can't be shown opens from its call page, and if that fails it's put aside whole. If the storage can't be read, nothing is written over it.
- **Names the owner hasn't seen yet** (added in the same style, ask before changing the approved ones): Check the zone panel, Temperature rise is too high, Temperature rise is right, A dump zone takes the extra air, The bypass keeps up, The pressures are too low to read, Need both pressures, Need the refrigerant.

## Know this before testing on a device

- The address needs its last slash. With the live app's worker on the device, `…/runout-check/app` without it shows an error page, and that can't be fixed from inside `app/`.
- On the iPad the home-screen icon has storage of its own. Open it from there once with signal, until the empty call says "Ready with no signal", before trying it without.

## What step 2 needs

- The reader is `js/label.js` with `vendor/tesseract/` (about 9 MB in all; one of the two cores is used, whichever the device can run). Add them to `LIVE` in `sw.js`, the way `js/nomen.js` is, and only say "Ready with no signal" once they're in.
- `index.html`'s content rule has to let the reader run: `worker-src 'self' blob:` and `script-src 'self' 'wasm-unsafe-eval'`. Nothing wider.
- `js/specs.js` holds brands' parts lists, so don't load it. Make a file in `app/` with only its model numbers, and a check that nothing else came along.
- The live app's scan, its result and its lessons are in `src/label`, photos in `src/photos`. Keep the lessons under a name of this app's own.
- "Your reading" on the customer's page, with "It pulled 104 amps to start." beside it, comes with the technician's own photo of the meter. The design's clamp meter only stands in for that photo and has 104.2 painted on it, so it's left out on purpose. Never show it as a reading.
- Type the plate becomes the design's Scan plate, with typing still one tap away. The photo buttons and the Photos row come back.
