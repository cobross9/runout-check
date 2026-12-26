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

- Repo `cobross9/runout-check`, branch `new-app`, started from `pwa-split` at 3223c07 (v205). Its address is https://cobross9.github.io/runout-check/app/ (with the last slash).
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
- Sending and opening a call, and Add what's new: `src/job` is where the idea is from. The file is this app's own (see Phone to iPad).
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
- If the device runs out of room, the app says so plainly and never loses the call over it.
- It has its own version number, starting at 1, shown small on the empty call page, and an icon that can be told apart from the live app's.

## Plates and photos

- Scan plate is on every unit, and it's the yellow button on an empty call on the phone. From a photo and Type it are on the unit's own page.
- The live app's own reader, from where it is, live with the camera and from a photo, with its near-miss suggestions (8 and B, O and 0).
- The close-up shows what it read, ringed. Nothing goes in until Use it. When it can't find the plate: drag a box around it, take another photo, or type it.
- The model number names the unit: Condenser or Heat pump, Gas furnace or Air handler, and Evaporator coil only with a gas furnace. When the model can't say, it's asked once.
- RLA and LRA off a plate aren't readings.
- After the first open with signal, scanning works with no signal too, from the new app's own copies.
- Fixing what it read saves a lesson on the device. The bottom of What it learned says how many there are, with Export and Delete, hidden until there's one. Export makes the same kind of file as the live app, so the tool on the owner's laptop can read it.
- Photos are on the call page, Use my photo is on a problem, and the technician's own photo is on an option line. Their own photo of a new part is used every time. Photos of the customer's part and of a meter stay on that call only and go away with it.
- Smaller copies are kept, never the full size, and where and when a photo was taken is left out.
- A check first shows the picture of the part it's about.
- The owner's real plates and photos are never in the repo or in a test. The tests draw made-up ones.

## Screenshots

- **The customer.** From a screenshot, with Paste it beside it (on the iPad: take the screenshot, tap Copy, paste it). The live app's own reader and rules (`src/call`) read the name, the address and what the call is about.
- What the call is about picks one of the quick choices when it clearly fits. If not, it's Something else, in the screen's own words. When a line is wrong or missing, another line gets picked or it's typed.
- A name read off a screenshot never starts with a small L. That's a capital I: Ian came out as lan. (`person` in `js/rules/job.js`)
- Nothing goes in until Use it, and that picture is never kept.
- **Readings.** Add a screenshot or photo is on What are you checking?, and Photo or screenshot on the numbers a picture can give. On the phone these open the pictures, not the camera, because the screenshot is already there. Several can be picked at once, and they come up one after the other.
- It reads three Fieldpiece screens: Capacitor Under Load (the start winding's amps, the volts across it, the rated size, the variation, and the measured size beside CALC), Refrigerant Side with suction on the left and liquid on the right (pressure, temperature, saturation, superheat, subcooling), and the air with return on the left and supply on the right (dry bulb, wet bulb, Delta T).
- A box with dashes, LINK TOOL or SELECT has no number. Leave it out.
- The screen does its own math (superheat, subcooling, Delta T, variation). When its numbers don't fit together, the page says Check these against your picture.
- The refrigerant is read off the second screen as well. When the call has none, it's used. When the call has a different one, the page says so.
- It shows what a number replaces, like "was 118". Nothing goes in until Use it. After that, only what's still missing is asked.
- A capacitor asks which motor when it can't tell.
- Supply air warmer than the return means the heat is on. With a gas furnace those two go in as the temperature rise, not the temperature split.
- With a heat pump on the call it asks once whether it's cooling or heating before the pressures go in, unless it was started from one of those checks.
- The capacitor's picture stays with the reading, for the customer. The other screenshots aren't kept.
- When it can't read a picture, it says so plainly, and the number gets typed with the picture still showing. For a capacitor or the starting amps that picture stays too.
- All of it works with no signal.
- The owner's real screenshots are never in the repo or in a test. The tests draw made-up ones with the same layout, other numbers and no logo.

## Phone to iPad

- **Sending, on the phone.** Send is at the top right once there's something to send, and Send this call is there when a call is finished.
- The file is a PDF, not a .txt. The live app's .txt lost its call on the way with Quick Share: the phone passed the title along as text and dropped the file. A PDF can't be taken for text.
- The PDF has one page to read, because the iPad opens it by itself when it arrives. It says Call from your phone, the customer, the address and when it was sent. Then: 1. Close this. 2. Open Runout Check. 3. Tap Open the call from my phone. 4. Pick this file. It's in Downloads.
- The whole call is inside the PDF as an attachment: the customer, units and plates, readings, marks, their own words, the options with their prices, and the photos with what they're of. The app writes the PDF itself, without a library. It has to open in any PDF viewer, and the call has to come out exactly as it went in.
- The share menu gets only the file, with no title and no words. The same goes for Export of the plate lessons.
- The window says: One file with the plates, readings, marks and photos. Quick Share sends it straight to your iPad. Drive works too.
- When the share menu can't take it, it goes to Downloads, and the page says so.
- After that it shows that it's sent and when, and what to do on the iPad. When something is added later, it shows there's something new to send.
- **Opening, on the iPad.** Open the call from my phone is the yellow button on an empty call. Scan plate stays on the units. With a call open already, a quiet link on the call page opens it too.
- The next page shows what's in it, and nothing goes in until Use it.
- The same call sent again is Add what's new. Everything done on the iPad stays, and only what's new or changed on the phone comes in. When both changed the same thing, it shows both and the technician picks.
- With a different call open it says so, and puts the open one away like a finished call, so it can be put back. It never just replaces it.
- Opening the same file twice doubles nothing.
- A file from the live app, a broken one, one that was cut off, or one with no call in it gets a plain message and changes nothing. One from a newer version says to open the app once with signal first.
- **What each one learned.** What the phone learned stays on the phone. Only what's in the call goes along, and the iPad learns from it when the call is finished there.
- Their own photo of a new part goes along when it's on the call. The iPad keeps it for next time, unless it already has one.
- A line that comes in without a price gets the price the iPad knows.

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
4. **Job files from the live app** get turned away with a plain message.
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
20. **Small things.** Spoken and pasted numbers keep their tenths. With no plate to say, pressures wait until a refrigerant is picked. The question about superheat at the evaporator coil is a line to look at. For a Fault, the live app's lines go at the bottom of See the numbers. A capacitor that reads high leads with the warning that it's usually the clamp on the wrong wire. The measured size question covers both ways, while it runs, or with the power off and discharged. Supply air warmer than the return says to read it again with the cooling on, but not on a heat pump: there it's the temperature rise, numbers only. Every tap area is 44 or bigger. Gas input shows a furnace even when none is in. Practice scan stays in the live app only.

## The steps

Each one is something to try on the phone and the iPad. A button or row appears only with the step it belongs to.

1. **A whole call, typed.** Every check with the keys or the keyboard's microphone, Found to options to finish, saving, no signal, putting a call back. Done, Version 1.
2. **Plates and photos.** Done, Version 2.
3. **Screenshots**, the customer's and the Fieldpiece ones. Done, Version 3.
4. **Phone to iPad.** Done, Version 4.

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

- Step 1 is published as Version 1 (411958e, 26 December 2026).
- Step 2 is published as Version 2 (b5275e5, 26 December 2026).
- Step 3 is published as Version 3 (14b0b3c, 26 December 2026).
- Step 4 is published as Version 4 (5fa17a8, 26 December 2026).
- Step 5 is being built on `new-app`. Not published.

## How it's put together

Plain files, loaded in order by `index.html`. Every script starts `(RC => {` and ends `})(window.RC = window.RC || {});`, so everything hangs off `RC`.

- `js/rules/`: the live app's rules without their page parts, each with a note of where its numbers came from. `cooling.js` keeps the live app's own names and lines word for word, so the check can compare them. No page shows them raw except as lines to look at.
- `js/answers.js`: what this app calls each answer, what to look at, what to pick. `js/words.js`: parts, problems, what the customer reads, the lines on an option.
- `js/checks.js`: the checks and their questions, in order, and which ones are asked only when they'd change the answer.
- `js/plate.js`: what a model number says (uses the live `js/nomen.js`). `js/hear.js`: numbers said or pasted.
- `js/reader.js`: the live app's `js/label.js`, not changed. This file tells it which models there are, starts its engine from this app's own copies, and works out where the lines are that it read, for the rings. `js/models.js`: the model numbers from the live `js/specs.js` and nothing else of it. `js/camera.js`: the live scan, with the live app's own limits. `js/pages/plate.js`: the unit's page, scanning, what it read, fixing it, typing it. What was read is in `A.now.plate` until Use it. The photo of the plate is only in memory.
- `js/rules/job.js`: what a screenshot of a call says, the live app's rules for it (`src/call`). `js/pages/customer.js`: The customer, typed, from a screenshot (`#/screenshot`) or pasted. What was read is in `A.now.shot` until Use it, and only what's in the boxes is saved: never the picture or the rest of its words. It learns only where a line stands (`A.learned.places`), never what it said.
- `js/shot.js`: reads the three meter screens by the shapes of their names and digits, without the reader's engine. Only the refrigerant's name takes the engine (`RC.shot.which`). `js/pages/picture.js`: the pictures that were picked (`#/picture/…`), what goes in from each, and the one that stays beside a number while it's typed. They're in memory only.
- `js/photos.js`: the smaller copies, where they're kept, and which photo goes with what. `js/pages/photos.js`: their pages. `js/lessons.js`: what was fixed on a plate. `js/send.js`: a file out of the app, through the share menu or to Downloads.
- `js/parcel.js`: one call in one file, what goes in and how it's read back, checked byte for byte and then field by field. `js/pdf.js`: the PDF around it, with its one page. **`FORM` in `js/parcel.js` goes up by one whenever a call gets something new in it.** An older app leaves out what it doesn't know, so it has to turn such a file away and not take a part of it.
- `js/merge.js`: a call as a list of single things, who changed each one last (`call.log`, kept with every change), and two devices' changes put together. The questions that are still open are in `call.asks`. `js/pages/send.js`: Send, its window, and what's new to send (`call.sent`). `js/pages/open.js`: a file that was picked (`#/open`) and the questions (`#/differ/1`). That file is only in memory until Use it.
- Each device has a name of its own for the log, made up at random (`me` in `rc2-app`). It says nothing about the device or its owner. What the other device's memory showed on a call comes along as `call.from` and counts on that call only.
- `js/call.js`: a call, its problems, its options, and what's learned when it's finished. `js/store.js`: saving. `js/nav.js`: addresses and Back. `js/ui.js`: drawing. `js/pics.js`: which picture. `js/app.js`: what every page shares. `js/start.js`: opening, taps, typing, the offline copy.
- `js/pages/`: a page is a function in `RC.pages`, named by the first part of its address (`#/about/1.cap` is `RC.pages.about('1.cap')`). A tap is `data-go` (an address) or `data-act` (a function in `RC.acts`), typing is `data-in` (`RC.inputs`), a small window is in `RC.windows`.
- Drawing only touches what changed. A field that's being typed in must stay the same field, or the keyboard closes in the middle of a word.
- Saved: the database `rc2-app` (`now` holds the call on the screen, what was learned, the last models used, this device's name, and `aside`, a call that couldn't be shown; `done` holds finished calls), and `rc2-trail` for a reload.
- Photos and lessons are in a database of their own, `rc2-photos`, so nothing that goes wrong with a photo can reach the call. A picture is on the device before the call names it. If the call can't be saved after that, the picture goes back out and the call is saved without it. Pictures nobody names go after an hour, at the next start.
- **Room for the call.** A browser never says how much room is really left. So before the first photo or lesson, 8 MB is taken up in `rc2-photos` (`spare`). When the call can't be saved because the device is full, that's let go first. Chrome can also get stuck counting what it just refused, and only a change in that same database gets it going again, so every new try starts by emptying `spare`. Don't take any of this out: without it a full device refused about one call in three.
- The offline copy is the cache `rc2-app-<version>` (under 2 MB). The reader's engine, about 6 MB, has its own, `rc2-reader-1`, so a new version doesn't fetch it again. Raise that number when a file in `vendor/tesseract/` changes. A first download that broke off goes on by itself once there's signal. The live app's files are kept under names of this app's own (`_live/…`), because the live app's worker looks through every cache on the device.

**When a file in `app/` changes, or the live `js/nomen.js` or `js/label.js` does:** raise the version in two places, `VERSION` in `sw.js` and `<meta name="version">` in `index.html`. A new file also goes in `FILES` in `sw.js`. `app/tests/files.js` says when one was forgotten.

## The checks

They need Node and Playwright, which Claude's cloud computer has and the owner's laptop doesn't. They're no part of the app. Run each from the repo's folder; most take under a minute, and several can run at the same time.

- `node app/tests/files.js`: version, offline list, saved names, no outside address, nothing that must not be in here, nothing changed outside `app/`.
- `node app/tests/same-answers.js 6000 11`: random readings on all five refrigerants, capacitors, gas and static against v205's own code. Use another last number each time.
- `node app/tests/plates.js` and `node app/tests/say.js`: model numbers and spoken readings against the live app, that the plate reader is told the same as there, and that `js/models.js` holds model numbers and nothing else.
- `node app/tests/calls.js`: whole calls tapped through at both sizes. `node app/tests/typing.js`: every field, letter by letter.
- `node app/tests/scan.js`: made-up plates with a pretend camera and from a photo: right, nearly right, not found, no camera, no signal the first time. `node app/tests/photos.js`: photos, lessons (opened with the laptop's own tool) and a device that runs out of room. Both take part of a name (`'phone, '`, `'near miss'`; all of `scan.js` takes 2 minutes, so run its two sizes side by side), and `PICTURES=<folder outside the repo>` keeps pictures of the pages on the way.
- `node app/tests/volts.js`: a line with volts is never read as a serial, and a serial beside one still is.
- `node app/tests/job.js`: what a screenshot of a call says, against v205's own code. `node app/tests/customer.js`: From a screenshot and Paste it, tapped through at both sizes.
- `node app/tests/meter.js 5 1`: made-up meter screens with random numbers, at 1080 and 1440 across and made smaller, with empty boxes and with math that doesn't fit. Use another last number each time. `node app/tests/refrigerant.js`: the refrigerant's name in eight styles and several places. `node app/tests/picture.js`: readings from pictures, tapped through at both sizes. It takes part of a name, and `PICTURES=`.
- `node app/tests/parcel.js 60 1`: made-up calls into a file and back, the same to the last byte, and files that were cut off, changed, or made by something else. `OUT=<folder outside the repo>` keeps them, to open with other PDF programs. `node app/tests/merge.js 60 1`: random changes on two devices, to and fro: nothing lost, nothing double, nothing asked without a reason. Use another last number each time for both. The rare ones only show in a big run (after a change in `js/merge.js`, 20,000 calls or more, a few numbers side by side), and `ONEWAY=1` only sends from the phone to the iPad.
- `node app/tests/send.js`: phone to iPad through the pages, on two devices with storage of their own and a pretend share menu: what's in it, what's new, what doesn't match, another call that's open, files it can't use, a full device, what each one learned. It takes part of a name, `PICTURES=`, and `SEED=` for its random ones.
- `node app/tests/pages.js phone ipad`: opens about 900 pages at each size and says what's cut off, covered, squeezed or under 44. Also `ipadtouch`, `small`, `tall`, `sideways`, `standing`, `half`, `typing`, `ipadtyping`. One size takes over a minute, so run three at a time. `PICTURES=` works here too, `JUST='photo|plate'` opens only the pages with that in their name, and `SLOW=1` says which ones take long.
- `node app/tests/saving.js`: tries to lose a call, opens what every published version saved, and sends that from the phone to an iPad. After a publish, add that version and its commit there. `node app/tests/offline.js`: no signal, with the live app opened first, last, or updated later, and a first download that breaks off. It reads a plate and both kinds of screenshot that way too, and a call goes from the phone to the iPad. It takes part of a name. `node app/tests/monkey.js 3000 1 phone`: taps at random, with a pretend camera, made-up photos and screenshots, and a made-up other device that sends files.
- `node app/tests/ask.js cool suction=118 head=332 outdoor=85`: asks the rules one thing.
- Made-up plates are drawn by `drawn.js`, screenshots by `screens.js`, photos by `shots.js`, what the pretend camera sees by `film.js`, and random calls by `house.js`. `tap.js` and `serve.js` are shared by the rest. The iPad sizes pretend to be an iPad (`APPLE` in `tap.js`).
- There's no Safari here. Everything was checked in Chrome's engine at the iPad's size, so what's special to an iPad needs a look on the real one: its keyboard, the microphone, the camera, its photo menu, the Paste button it shows at the finger, picking a file, the PDF that opens by itself, the home-screen icon, and no signal. There's no real share menu and no Quick Share here either.

## Settled while building step 1

- **Typing.** A number stays beside the call until Next puts it in. Back drops it, and closing the app keeps it. The keyboard's Next goes to the next field, and its Done presses the big button.
- **Tapping.** The big button ignores a second tap in the first 0.3 seconds of a new page, and nothing counts while the browser is still going back. The device's Back closes an open window first.
- **Found.** More than 3 problems are laid out in rows of 3 (4 of them two by two). When the steps don't fit at 44 wide on the phone, the problems share one tap at the top that opens Found.
- **Options.** At most 6. (When the phone and the iPad both added some, a call can have more. They all stay, and slide sideways when they don't fit.) "+ Another mid-range" copies the one it's on, right after it. A price goes on the same line in every option of that system, and on another system's line of the same name only when that one has none. Changed words go to the same line in every option. A line that's added where another option has it already comes with that price and those words. With nothing on the options yet, Options opens the page that changes them.
- **A capacitor's bar** is what it measured over what it's rated for. The mark is at 94 %, or at 106 % for one that reads high.
- **A compressor marked by hand**, once its starting amps are typed, says what it pulled to start and opens the amps check's numbers.
- **Units.** With a model it doesn't know, the first choice (Condenser, Gas furnace) starts picked.
- **Put a call back** has a quiet Delete, on the phone only.
- **Numbers.** 0.38 and not .38, a real minus sign, and air moved rounded to 10 CFM.
- **Nothing gets thrown away.** A saved call that can't be shown opens from its call page, and if that fails it's put aside whole. If the storage can't be read, nothing is written over it.
- **Names added while building** (the owner was shown them in the step 1 report and asked for no change; ask before changing any approved name): Check the zone panel, Temperature rise is too high, Temperature rise is right, A dump zone takes the extra air, The bypass keeps up, The pressures are too low to read, Need both pressures, Need the refrigerant.

## Settled while building step 2

- **What it read.** Model, Serial, RLA and LRA are each a tap to fix. One it isn't sure of says Check it against the plate, with what it could be instead, and those come one at a time. Fix it also shows the other ways it was read, as in the live app.
- **The unit that's in already.** The same model again keeps what this plate didn't give. A model that was changed by hand asks once: Same unit, corrected, or A different unit.
- **Photos on a phone.** Android's picker only has the photos that are there already, so the buttons with a camera on them open the camera, and Choose a photo and From my photos open the photos. An iPad's own menu offers both.
- **The Photos page** has a row for every problem that needs a photo, then Take photos and From my photos. New ones are asked what they're of, one after the other.
- **Sizes.** 2048 across for the big copy, like the live app, and 400 for the small one. (Version 2 kept 1600, and those got stretched on the iPad.)
- **Your reading** beside the customer's part is always the technician's own photo. The design's clamp meter stood in for it and has a number painted on it, so it isn't in the app.
- **Finishing a call** waits for a photo that's still going in, and says so.
- **Delete** of the lessons takes a second tap.
- **Practice scan** stays in the live app only.

## Settled while building step 3

- **A plate that isn't read** stops by itself after about 20 seconds and shows the page with the box to drag, from a photo and with the camera. Starting the reader's engine doesn't count. With the camera only the time it's held still or reading counts, so walking up to the unit doesn't use it up, and the box starts where the plate was held. (`RC.reader.limit`)
- **A line with volts, phase or hertz** is never a serial. The serial stays empty then. (`RC.reader.power`)
- **The switch** between Your reading and A new one stands at the bottom of the picture, because a meter has its number at the top.
- **The customer from a screenshot.** Something new shows in its box with "was …" beside the label. A tap on a box brings the likely lines, with the rest behind More lines. The first line that's tapped takes the place of what's in the box, and more taps add to it. A second tap on the box brings the keyboard.
- **A long reason** is taken whole and only once, also when it goes on in a second line. The live app loses its end, and after a few uses puts the second half in twice. That's a bug over there, and it wasn't touched. The call page shows at most 3 lines of it, The customer all of it.
- **Paste it** takes a picture or words. What the browser asks first is its own: a Paste button at the finger on the iPad, a question once on Android. When nothing came, the page says what to do.
- **One capacitor, one motor.** Picked from a motor's own number it's that motor's. Without that, or for a second one in the same go, it asks. A new reading takes out the old measured size, amps and volts together, so they never get mixed.
- **The measured size** beside CALC is enough by itself. When it isn't on the picture, the amps and the volts go in and the size is worked out from them.
- **A heat pump** is asked once for each system, and after that it's how it ran last (`run` of a system). From the heating check only the return air of the air screen goes in. With its heat on, the air screen shows the two temperatures and the rise, numbers only, like Heating pressures, from a picture and typed (changed in step 4). The wet bulbs aren't asked then.
- **The temperature rise from a picture** doesn't make the app ask for the gas meter's numbers.
- **The refrigerant** is looked for up to 6 seconds, and Use it waits for it that long. A different one is only said, and the call keeps its own until it's changed in See the numbers. One without a chart in the app is said by its name.
- **The rings** stand only around numbers that go in.
- **Not sure of a digit** means no number: it's left out and asked, never guessed.
- **A capacitor's picture** is only the part of the screen with its numbers, shown whole. One that was typed from stays as it is.
- **A photo of a meter** isn't read, only the three screens are. It stands beside the number while it's typed. When the check has all its numbers already, See the numbers opens with the picture beside them.
- **A full device** still gets the reading in, and the page says only the picture didn't save.

## Settled while building step 4

- **Sent** means the share menu took it. The app can't know whether it arrived. A share menu that was closed again isn't sent, and neither is a file that only got to Downloads, so that call stays on the phone until it's sent or deleted.
- **A dot on Send** says something is new since, and the window lists it. What was only skipped isn't something new.
- **The file** is made as soon as the window opens, because a share menu only opens right at a tap. A name in letters the PDF's own fonts don't have is drawn on the page. Android's share menu takes nothing over 50 MB, so a bigger file goes to Downloads.
- **A photo that's gone from the device** doesn't go along. The window says so, and it stays on the other device.
- **Both ways.** A finished call on the iPad has Send this call too, and the phone's empty call has a quiet Open a call. The iPad has no Send at the top right.
- **What's new** has a row for each kind of thing, also for what was taken out. On the phone a call with two or three systems shows one unit for each.
- **What doesn't match** comes up one at a time, right after Add what's new. A tap on one of the two is the answer, and Skip this one keeps what's here. Back leaves the rest for later, and Looks right goes to them first. What was picked is the last word on the other device too.
- **Not asked:** what was skipped or left out, and a photo that's gone on one side. What's here stays. A line that was taken off an option goes off here too, unless something was typed for it here that isn't the same over there.
- **A customer that was typed before the call came** isn't another call. The one from the phone joins it, unless its customer is somebody else.
- **The same call, finished here already,** comes back with what's new in it. With nothing new it says so and offers Put it back.
- **Photos that don't fit:** the page says so, with Try again and Use it without the photos. The same file brings them later.
- **A device that's out of room** offers Send this call on that page. Sending needs no room, so that's the way to save the call.
- **What the other one learned** counts on that call only. This device learns it when the call is finished here, and only where it has nothing of its own yet.

## Know this before testing on a device

- The address needs its last slash. With the live app's worker on the device, `…/runout-check/app` without it shows an error page or the live app, and that can't be fixed from inside `app/`.
- On the iPad the home-screen icon has storage of its own. Open it from there once with signal, until the empty call says "Ready with no signal", before trying it without. The plate reader is part of that.
- A new version downloads while the app is open and shows the next time it's opened.
