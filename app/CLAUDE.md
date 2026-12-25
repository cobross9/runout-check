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
- Don't change, move or delete anything outside `app/`. The live app has to keep working exactly as it does now. `git diff --stat 3223c07` must list only files in `app/`.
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
- `git diff` against 3223c07 lists only files in `app/`.
- Nothing in `app/` has a logo, a brand's own wording, or a table from an ACCA or ASHRAE book.
- This file holds the rules above for the next session.
