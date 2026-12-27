# Runout Check, the new app

Everything for the new app is in this one folder, `app/`, beside the live app. This file holds its rules. The `CLAUDE.md` one folder up is for the live app. Where the two differ, this one leads in here.

## Who it's for

- An HVAC technician's own tool, used on service calls: an Android phone (Chrome, 384 x 745 the way the owner opens it, without Chrome's bars, and 384 x 638 with them) and an iPad (Safari, on its side, 1376 x 893), opened from the home screen, outside in the sun, often with no signal.
- On the phone the owner mostly gathers plates, readings and photos. On the iPad they finish the call and show the customer.
- Other techs may use it one day, so it's built clean from the start.
- The owner is a technician, not a programmer. Write to them in plain, everyday words and say what changes for them. Don't ask them to walk you through how they run a call.
- **The one word for this app is simplicity:** one thing at a time, one big button that is always the next thing, nothing bunched up, and still high quality. If something would clutter a page, don't add it. Ask.

## The design

- The design is the owner's `runout-check-daylight.zip` (its `READ ME.txt`, a mockup to tap through, pictures of every page at both sizes, and `words.json`). It isn't in the repo. Unzip it outside the repo.
- Match it: the same pages, words, look and order. Don't copy the mockup's code. Its limits, prices and test call are made up.
- Step 5 came with its own pages, words and limits, in the owner's `runout-check-step-5.zip`. That one isn't in the repo either, only its four part pictures are.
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

- Pressures, amps, target split, capacitors and gas: `src/diagnose` as of v205. For the same readings `js/rules/` has to say the same as v205. What comes up as a problem right away is stricter in here, on purpose: see Sure, or check first.
- Static pressure and zones: `src/system`, without its lines built on Manual D (the 0.15 to 0.35 and the 70 percent).
- The plate reader: `js/label.js`, `js/nomen.js`, `js/specs.js` and `src/label`. Keep the live camera scan, the near-miss suggestions, and saving and exporting lessons.
- The screenshot of a call: `src/call`, picked or pasted.
- Sending and opening a call, and Add what's new: `src/job` is where the idea is from. The file is this app's own (see Phone to iPad).
- Photos: `src/photos`.
- New, not in the live app: dew point and enthalpy, reading Fieldpiece screenshots (`readShot` in the mockup's `logic.js` already reads them), and the flame sensor, igniter, gas pressure and heat strips. The owner gave the limits for those four.

## Fault, check, normal

- A Fault is a problem on the Found page.
- A Check isn't a problem yet. It shows as "check first" with the live app's own lines for what to look at, then asks what was found. What gets picked becomes the problem.
- One exception: a capacitor 6 to 10 % off is a problem right away, because the live app already says to replace it on that visit.
- Normal gets the green check.
- Starting amps are never a problem by themselves, because a good compressor starts close to its LRA. Show the number. "It struggles to start" is the technician's to mark.
- Nothing is shown to the customer as a problem unless it's a Fault, that capacitor, or something the technician picked or marked.

## Sure, or check first

A Fault comes up as a problem right away, so it has to be sure. The owner made that stricter on 27 December 2026, before Version 5 went out. **These answers are different from the old app on purpose.** The same readings can be a problem over there and check first in here. That's no mistake, so don't bring the two back together.

- **A question that was skipped.** A problem is only sure when nothing that was skipped could change it: natural gas or propane, which dial, TXV or piston, the return air, a line temperature, the filter's or the coil's pressure drop. When it could, it's check first, and the line says which one: The manifold pressure is 10 in. You skipped natural gas or propane, and that could change this. The yellow button is Answer it now and opens that question. What did you find? is the small link. When a fine answer leans on one, its page says so: Counted as natural gas, because you skipped it.
- **Low fire.** A two-stage furnace on low reads about half on the manifold and burns about two thirds. A manifold under 80 % of what it should be, or a gas input under 80 % of the nameplate, is Is it on low fire? From 80 % up it's judged.
- **Heat strips in steps.** 10 to 85 % of what they should pull is Are all the strips on? Under 10 % they aren't heating.
- **Inlet pressure**, when the furnace's brand isn't on the call or has no numbers of its own: only sure when it's off for every brand on the list. If not, it's Check the gas pressure.
- **The compressor.** Compressor isn't pumping is never sure: a good two-stage left in low reads the same, and so does a heat pump with a leaking reversing valve. It's always Check the compressor, and unless it was said to have one speed, the first thing to look at is Run it at full speed, then read again.
- **The charge.** High superheat with normal subcooling is check first. Low on refrigerant is only sure with subcooling under 5, and Something is restricting it only over 16, on a TXV and on a piston.
- **Readings that can't be right.** Nothing about the refrigerant is sure under 70 °F outside, with superheat or subcooling under 0, or with a liquid line colder than the air outside. The live app's own lines for those go first.
- **A high head that isn't sure** is Check why head pressure is high.
- **Static.** On a gas furnace the coil and the filter sit outside the cabinet, so they count too (Goodman MH95 manual, page 32). Supply static is read between the furnace and the coil, return static between the filter and the unit. On an air handler it's right after the air handler: its coil is inside, so there the coil's drop isn't asked and isn't taken off. When the total is over 120 % of the rating, a filter over 0.20 leads, then a coil over 0.30, and only after those it's the ducts. Which side is too tight goes by the ducts alone: the return without the filter's drop, the supply without the coil's.
- **Low static** is always check first: Check the blower speed.
- **Gas input** only knows natural gas. On propane it shows the numbers and says This only works for natural gas. Other appliances that run while the meter is timed make it read high, not low.
- **The flame sensor** under its limit is Flame signal is too low, because a bad wire or ground does that too. Flame sensor is dirty is in Change.

With every question answered, this is what's another answer than in v205:

| The readings | The old app | In here |
|---|---|---|
| High suction with low head, or low amps with it | A fault, the compressor | Check the compressor |
| Low suction, high superheat, subcooling 5 to 16 | A fault, low charge or restriction | Check for a low charge, or for a restriction |
| A high head, a low charge or a restriction, with a reading that can't be right or under 70 °F outside | Mostly a fault | Check first |
| Static over 120 %, filter over 0.20 | A fault, the ducts | Check the filter |
| Static over 120 %, coil over 0.30 (gas furnace) | A fault, the ducts | Check the evaporator coil |
| Static over 120 %, with a filter or coil drop that's more than all of the static on its side | A fault, the ducts | Check why static is high |
| Static over 120 %, filter and coil fine | The side with the most static | The side where the ducts have the most |
| Static under 0.20, supply under 0.10 | A fault, the supply | Check the blower speed |
| Gas input under 80 % | A fault, under-fired | Is it on low fire? |
| Gas input on propane | Judged as natural gas | Numbers only |

Calls from Versions 1 to 4 keep the problems and options they had, also where the answer isn't sure any more. That holds as long as the numbers behind it stay the same.

## Saving

- The call on screen saves itself as it goes. Closing the app or a dead battery loses nothing.
- After the first open it works with no signal, the plate reader too.
- All its saved names start with `rc2-`, never `runout-`. The live app's `sw.js` deletes every cache that starts with `runout-`, and on Android both apps share the same storage. Never change or delete anything the live app saved.
- The new app's offline copy reads only from its own cache. The live app's worker covers `app/` too, so prove that with the live app already opened on the same device, `app/` still opens the new app with no signal.
- Nothing goes into a call, and nothing already in it is replaced, without the technician's tap.
- Prices start empty. They get typed, and they stay on the device.
- If the device runs out of room, the app says so plainly and never loses the call over it.
- It has its own version number, starting at 1, shown small on the empty call page, and an icon that can be told apart from the live app's.

## Heating and cooling

- What are you checking? has a Heating | Cooling switch under the title, the same kind as System 1 | System 2. One tap shows the other side, and the switch never moves on the page.
- The app picks the side from what the call is about. No heat opens on Heating, No cooling on Cooling. A reason in the technician's own words counts when it clearly means one of them. Anything else goes by the month: November through March opens on Heating.
- Once it's tapped it stays that way for the call, on the iPad too.
- Only tests that fit the units on the call, in this order:
  - Gas furnace, Heating: Flame sensor, Igniter, Gas pressure, Temperature rise, Gas input, Capacitor, Airflow.
  - Air handler, Heating: Heat strips, Temperature rise, Capacitor, Airflow.
  - Heat pump, Heating: Heating pressures, Temperature rise, Heat strips, Capacitor, Compressor amps, Airflow, PT chart.
  - Cooling: Pressures, Temperature split, Capacitor, Compressor amps, Airflow, PT chart.
- No indoor unit yet counts as a gas furnace.
- Never more than seven on a side. When more fit, like a heat pump with a gas furnace, the rest are behind a quiet More tests.
- A test that was taken stays on the page: a green check when it's fine, an amber dot when it found something or still needs a number, a gray check when it only shows numbers. A tap opens its numbers.
- Or mark a part follows the side. Heating: the gas furnace or air handler, Ducts, Return, and the heat pump when there is one. Cooling: the condenser or heat pump, the evaporator coil, the gas furnace or air handler, Ducts, Return.
- Which motor? puts that side's motors first.
- Zones is inside Airflow, as a quiet This house has zones on its first page.
- On a heat pump the switch answers cooling or heating, so that isn't asked. When a picture's own numbers say otherwise, the page says so. Heat pumps in heat stay numbers only.
- On the iPad the picture follows the switch.
- What are you checking? fits on the owner's phone (384 x 745) without scrolling.
- With two systems the page and the System switch are always about the same one, however the page was opened.
- A test that comes out fine has Check something else as its yellow button, back to What are you checking? for that test's system, also when the call has problems already. Finish this call is on Found and Options, and nowhere else. The customer page has no Back arrow, so after the last problem it always goes on to See the options, also with nothing on them.
- The small line under a question says where and how to read it. It shows at every size, on the phone too.

## The five tests of step 5

They use the pages that are there: one question at a time, then the answer. No new kinds of pages. The limits are the owner's list of 26 December 2026, and the owner has opened the documents: they say the same. Each one's document and page is in `js/rules/furnace.js` and `js/rules/strips.js`, and `app/tests/limits.js` has the list by itself to hold the app to it. Don't change a limit, a name or what the customer reads without asking.

- **Flame sensor** (gas furnace): the flame signal, in µA. Too low is a fault, called Flame signal is too low. Between too low and normal is check first.

  | | normal from | too low under |
  |---|---|---|
  | Lennox | 1.5 | 0.5 |
  | Carrier, Bryant, Payne | 4 | 0.5 |
  | Goodman, Amana, Daikin | 1 | 1 |
  | Trane, American Standard | 0.75 | 0.75 |
  | Any other brand, or not known | 1.5 | 0.5 |

- **Igniter** (gas furnace): its ohms, or It reads OL, which is a fault. Lennox 39 to 70. Goodman, Amana, Daikin 37 to 68. Carrier, Bryant, Payne 40 to 90. Any other brand, or not known, 37 to 90. Outside of that is check first.
- **Gas pressure** (gas furnace): natural gas or propane, once for each system, then the manifold and the inlet, in inches. The manifold is 3.5 on natural gas and 10 on propane, and 0.3 off is fine. Under 80 % of that it may be on low fire. The furnace's own plate leads over those two: See the numbers has Manifold on the plate, and it's never asked. (Trane's 3.0 to 3.7 is only for high altitude.) The inlet:

  | | natural gas | propane |
  |---|---|---|
  | Goodman, Amana, Daikin | 4.5 to 10 | 11 to 13 |
  | Lennox | 4.5 to 13 | 11 to 13 |
  | Trane, American Standard | 5 to 13.8 | 11 to 13.8 |
  | Any other brand, or not known | 4.5 to 10 | 11 to 13 |

  An inlet that's off for sure leads over the manifold. With the manifold skipped it judges the inlet, and says so. With the inlet skipped a manifold that's off asks for it first, because an inlet that's off would be the real problem.
- **Heat strips** (air handler, and a heat pump without a gas furnace): the kit's size in kW, volts and amps. It should pull kW x 1000 x volts / 240 / 240. 85 % of that or more is right, from 10 up to 85 % is Are all the strips on?, under 10 % they aren't heating, and over 115 % the numbers don't agree yet. The answer says how much they're making: volts x amps, of the kit's size.
- **Temperature rise** (any heat): the return and the supply air. On a gas furnace also the lowest and highest rise on its plate, with the answers it had as a part of Gas input. On electric heat numbers only, and with the heat strips' numbers in, See the numbers also shows the air it moves. On a heat pump as it was. **Gas input** only asks for the meter now.

## Changing what was put in

- See the numbers: every number that was put in has the small arrow, Tap a number to change it. stands under the title, and the yellow button is Done, back to where the technician came from.
- Take this reading out, at the bottom there, takes that test's numbers, answer and picture off the call. A number another test uses stays.
- Take it off this call is on a unit's page.
- After either of those, the page it goes back to offers Put it back until something else is done.
- The numbers don't agree yet: the yellow button is Change the numbers, and What did you find? is the small link. The same on Is it on low fire?, on Are all the strips on?, and on a filter or coil drop that's more than all of the static on its side.
- Answer it now opens the question that was skipped, and goes back to the answer after it.
- When the condensing temperature comes out at or under the outdoor temp, it says which two clash, with the call's own numbers: With 269 psi of head, it can't be 89 °F outside. One of those two is off.
- On the Readings page a tap opens the numbers, not the answer.
- The scan page has From a photo beside Type it.
- Anything that can be changed has to look like it. When something else turns up that doesn't, tell the owner. Don't change it on your own.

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
- Supply air warmer than the return means the heat is on. Those two go in as the temperature rise, not the temperature split, on every system.
- On a heat pump the Heating | Cooling switch says whether it's cooling or heating, unless it was started from one of those tests. When the picture's own numbers say otherwise, the page says so.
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

**Safe to publish.** This comes before every other rule and holds for every change.
1. Every limit and number is from a maker's paper or is a textbook formula, with the paper and page in the code. No paper: leave it out and ask.
2. Think of every unit and every way of reading it that would make an answer wrong. There it's check first, or it doesn't judge. Sounding sure and being wrong is the worst thing this app can do.
3. An answer never names a cause the reading can't prove.
4. With gas, high voltage or refrigerant, the page says how to read it safely. The app never says how to get past a safety.
5. The customer reads what a part does. No promises, and nothing about health.
6. Our own words and pictures, brand names in plain text, nothing from ACCA's or ASHRAE's books.
7. People's information stays on the device and never goes in the repo.
Every report ends with Safe to publish: what was checked, what couldn't be, and what the owner has to decide.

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

Limits for a heat pump in heat, fault codes, manuals, parts and specs, newer models, the 3D model, the other duct tools, logins, wiring diagrams, a load calculator. Don't build them and don't leave empty buttons for them. A unit's own page is where codes, manuals and specs will go. (The limits of a gas furnace and of heat strips came in with step 5.)

## What the owner decided

1. **More than one system.** One call holds up to 6 systems, with a small System 1 / System 2 switch only when there's a second. The options cover the whole house, and each line says which system.
2. **Heat pump in heat.** Numbers only, no answer, until the limits are fixed. Its heat strips are electric heat, and those are judged.
3. **The icon on the phone.** For now the phone uses a Chrome tab. The icon is still made, because the iPad uses it. The phone's icon gets settled later.
4. **Job files from the live app** get turned away with a plain message.
5. **TXV or piston** is asked once per system, only when the model number doesn't say. Skipped counts as TXV, and a problem that leans on it is check first.
6. **Return air, wet bulb, and one speed, two-stage or inverter** are asked only when they could change the answer.
   For 5 and 6: when an answer leans on something that was skipped (counted as a TXV, 78 °F return), See the numbers says so. Since Version 5 a fine answer's own page says it too, and a problem that leans on it is check first.
7. **Amps with no pressures.** Over 100 % of RLA is check first. Low amps just show the number.
8. **The split by itself** is check first outside the live app's target: 3 °F either way, or 14 to 20 °F with no wet bulb.
9. **Dew point, enthalpy and cooling delivered** are numbers only, not judged, at 350 CFM per ton.
10. **Zones** ask the live app's questions: where the extra air goes, the bypass setpoint, and static and supply temp with one zone calling. Since step 5 they're behind Airflow.
11. **One duct** is left out for now.
12. **Gas input** has the dial size. The temperature rise with the plate's range was a part of it, and is a test of its own since step 5. It only knows natural gas, so on propane it shows the numbers.
13. **Airflow.** Total static under 0.20 is check first, always. A filter drop over 0.20 is check first, and it leads when static is too high. Static past 70 % of the rating is a plain green check with no sentence about it.
14. **Coil pressure drop** is asked only when static is too high, and only on a gas furnace. No discharge temp, no blower-table CFM.
15. **The names** of every answer are in `js/answers.js`, as approved.
16. **What it learns.** The live app's answer stays on the page, and what the technician picked last time for it goes first under Change. It never leads by itself. Their own wording for the same problem is used every time, and so are what they recommend and their prices.
17. **Putting a call back.** On the phone: every call from the last 7 days, and one that was never sent stays until it's sent or deleted. On the iPad a finished call goes after 7 days even if it was never sent.
18. **"Or pick one"** on a unit's page is the last models used in this app, hidden until there are some.
19. **The extra pages** are built as they were drawn, except the one for a duct.
20. **Small things.** Spoken and pasted numbers keep their tenths. With no plate to say, pressures wait until a refrigerant is picked. The question about superheat at the evaporator coil is a line to look at. For a Fault, the live app's lines go at the bottom of See the numbers. A capacitor that reads high leads with the warning that it's usually the clamp on the wrong wire. The measured size question covers both ways, while it runs, or with the power off and discharged. Supply air warmer than the return is the temperature rise, on every system (until step 5 it was that on a heat pump only). Every tap area is 44 or bigger. Gas input shows a furnace even when none is in. Practice scan stays in the live app only.

21. **What goes with a furnace problem** (27 December 2026). A problem on the flame sensor, igniter, gas valve, blower or heat strips gets Surge protector on Mid-range and Media air filter on Premium. A hard start kit does nothing for a furnace. Options that were changed by hand and words that were typed stay as they are.
22. **Surge protector's words** fit the outdoor unit and the furnace.
23. **The limits stay as they are** (27 December 2026). The owner opened the papers. Trane's 3.0 to 3.7 on the manifold is only for high altitude, and at normal altitude it's 3.5 on high. The Lennox with an igniter of 300 to 1,300 ohms is a furnace for Australia. The 80 % of low fire, the 10 % of the strips, and the 85 % are the owner's own.
24. **The names of Version 5** are fine (27 December 2026).

## The steps

Each one is something to try on the phone and the iPad. A button or row appears only with the step it belongs to.

1. **A whole call, typed.** Every check with the keys or the keyboard's microphone, Found to options to finish, saving, no signal, putting a call back. Done, Version 1.
2. **Plates and photos.** Done, Version 2.
3. **Screenshots**, the customer's and the Fieldpiece ones. Done, Version 3.
4. **Phone to iPad.** Done, Version 4.
5. **Heating and cooling tests, and changing what was put in.** Done, Version 5, with the owner's fixes about what's sure.

After each step: push `new-app`, stop, and give a short report in plain words: what works, what doesn't yet, pictures at both sizes, and what to try on each device. It ends with Safe to publish: what was checked, what couldn't be, and what the owner has to decide.

## Before a step is done

- Random readings on all five refrigerants give the same answers as v205, with none different that the owner didn't approve. (`js/rules/` never differs. What's sure is stricter on purpose, see the table under Sure, or check first.)
- With every question that can be skipped, skipped, one at a time and together, no problem is sure that an answer to it could change.
- The owner's own reading (suction 101.6, head 326.5, suction line 34.4, liquid line 85, outdoor 85) comes up as Check the airflow, with Too much refrigerant as one of the choices.
- Every page matches the design's picture at both sizes: nothing covered, cut off or bunched up, and tap targets 44 or bigger. What are you checking? also fits on 384 x 745 without scrolling.
- Every limit is tried right at it, just under and just over, for each brand and with no brand known. Low fire at 80 % on natural gas, on propane, with a number from the plate, and on the meter.
- Static on a furnace: supply 0.45, return 0.40, filter 0.15, coil 0.25 is Both sides are too tight. With the filter at 0.35 it's Check the filter. With the filter skipped it's check first.
- Calls saved by every published version still open. A file that an older version sent opens here, and an older version turns a new file away with its message.
- It opens and keeps the call with no signal, also with the live app already opened on the same device.
- `git diff` against the point where `new-app` last took in the live branch (`git merge-base HEAD origin/pwa-split`) lists only files in `app/`.
- Nothing in `app/` has a logo, a brand's own wording, or a table from an ACCA or ASHRAE book.
- This file holds the rules above for the next session.

## Where it stands

- Step 1 is published as Version 1 (411958e, 26 December 2026).
- Step 2 is published as Version 2 (b5275e5, 26 December 2026).
- Step 3 is published as Version 3 (14b0b3c, 26 December 2026).
- Step 4 is published as Version 4 (5fa17a8, 26 December 2026).
- Step 5 is built as Version 5 on `new-app`, with the owner's fixes of 27 December 2026. Not published yet.

## Doesn't pass Safe to publish yet

Found on 27 December 2026 by going through every other sure answer with points 2 and 3. The owner has the list, the worst first. **Nothing here gets changed until they say so.**

1. **Under-fired and Over-fired.** From the manifold: it goes by 3.5 and 10, and the plate is never asked. A furnace that's set right for high altitude at 3.0 comes up as Under-fired. From the meter: another appliance that runs makes it Over-fired, and high altitude, a modulating furnace at 80 to 90 % or a meter on 2 psi gas makes it Under-fired.
2. **Not enough gas is coming in.** With the gas valve's two ports mixed up (manifold 7, inlet 3.5) it comes up too. A manifold can't be higher than the inlet, and the app doesn't notice.
3. **The return, the supply, or both sides are too tight.** It goes by a rating of 0.50, and the plate is never asked. An air handler that's rated 0.80 comes up as a problem at 0.75. And with a filter at 0.20 and a coil at 0.30, both still fine, the ducts get the blame for the 0.11 that's left.
4. **Too much refrigerant, or air in it.** A dirty condenser coil or a weak fan reads the same.
5. **A capacitor that reads high, or far too low.** The app itself says high is usually the clamp on the wrong wire, and still calls it a problem and recommends a new one. With the clamp on the fan's wire it reads far too low, and that comes up as has failed.
6. **The heat strips aren't heating.** On a heat pump they're off until something calls for them.
7. **Temperature rise is too high.** The customer reads that not enough air is moving, but too much gas does that too. It's also a problem at 1 °F over the plate.
8. **Condenser can't shed heat.** An outdoor temp from somewhere else, 10 °F too low, is enough for it. It recommends cleaning the coil, and a weak fan reads the same.
9. **Low on refrigerant and Something is restricting it.** They go by 8 to 14 on every unit. The unit's own subcooling is on its plate and never asked. Low on refrigerant is also sure in a hot house, which raises superheat by itself, and right after a start. No question says to let it run first.
10. **Too much air for one zone.** The bypass that sticks isn't the only thing that does it: the filter and the coil are in that reading too, and the setpoint doesn't count them.
11. **A capacitor 6 to 10 % off.** Some are marked 10 % either way. And the question doesn't say to take the wires off when it's measured with the power off.
12. **Igniter is broken.** A lead that doesn't touch reads OL too.

Fine answers that can be wrong: Pressures look right under 70 °F outside. Airflow has room, with the blower on low, and on a furnace, because its limits for the supply (0.10 and 0.15) are from when it was read after the coil. A dump zone takes the extra air, which is a green check without a reading. Gas pressure, igniter and flame signal with no brand known, where a few brands are tighter (only See the numbers says so).

Points 1, 4 and 5 of the rule, also with the owner: the limits with no paper (every one from the live app but the PT chart, and the owner's own), the questions with live power, gas or refrigerant that don't say how to read them safely, and the words on the option lines that promise something or touch on health.

## How it's put together

Plain files, loaded in order by `index.html`. Every script starts `(RC => {` and ends `})(window.RC = window.RC || {});`, so everything hangs off `RC`.

- `js/rules/`: the live app's rules without their page parts, each with a note of where its numbers came from. `cooling.js` keeps the live app's own names and lines word for word, so the check can compare them. No page shows them raw except as lines to look at. `furnace.js` (flame sensor, igniter, gas pressure) and `strips.js` (heat strips, and the air they warm) aren't from the live app: they're the owner's limits from step 5.
- `js/answers.js`: what this app calls each answer, what to look at, what to pick, and what's sure. `leaning` tries every value a skipped question could well have, and when the answer comes out different, it leans on that question. A check then has `ask` (the question for Answer it now), or `again` when its numbers have to be read again (Change the numbers), and a fine answer has `leans` (the sentences for its own page). `before` is the way Versions 1 to 4 said it, for old calls. `js/words.js`: parts, problems, what the customer reads, the lines on an option.
- `js/checks.js`: the checks and their questions, in order, and which ones are asked only when they'd change the answer. On the pages a check is called a test. `tests` and `motors` say which ones fit the units on each side, `hint` the small line under a question, `mark` how each one stands, `HAS` which numbers belong to it, `takeOut` takes one off, and `toRise` makes a split with warmer supply air into the temperature rise.
- `js/older.js`: a call that Versions 1 to 4 saved or sent, made into one of today's (`v: 2` on a call says it is one). The temperature rise was a part of Gas input then. When both were too far off, the one that wasn't leading comes back as left out, so a finished call never gets a problem it didn't have. It also puts down which answers are another one today (`old` on a system, with the numbers they went by), and which problem's options were there (`old` on the call). `RC.answers.get` gives the old answer as long as those numbers are the same. What was taken back before the change (a skip that was answered, a test that was brought back) is known under its new name too, so the other device's old one doesn't come back in. `LATER` in `js/words.js` has the parts whose Mid-range and Premium lines are new in Version 5.
- `RC.call.side` in `js/call.js` says Heating or Cooling: what was tapped (`call.side`), else the reason (`side` in `js/rules/job.js`), else the month.
- `A.takeOff` in `js/app.js` is behind Take this reading out and Take it off this call, and `A.undo` is the call from before, for Put it back. It's only in memory, and any other change drops it.
- `call.at` is the system the page is about. Opening `#/check/2` turns it, in `moved` in `js/app.js`, so the switch and the page never say two things.
- Taps share one list of names (`RC.acts`), over every file. A new one must not have a name that's there already.
- `js/plate.js`: what a model number says (uses the live `js/nomen.js`). `js/hear.js`: numbers said or pasted.
- `js/reader.js`: the live app's `js/label.js`, not changed. This file tells it which models there are, starts its engine from this app's own copies, and works out where the lines are that it read, for the rings. `js/models.js`: the model numbers from the live `js/specs.js` and nothing else of it. `js/camera.js`: the live scan, with the live app's own limits. `js/pages/plate.js`: the unit's page, scanning, what it read, fixing it, typing it. What was read is in `A.now.plate` until Use it. The photo of the plate is only in memory.
- `js/rules/job.js`: what a screenshot of a call says, the live app's rules for it (`src/call`). `js/pages/customer.js`: The customer, typed, from a screenshot (`#/screenshot`) or pasted. What was read is in `A.now.shot` until Use it, and only what's in the boxes is saved: never the picture or the rest of its words. It learns only where a line stands (`A.learned.places`), never what it said.
- `js/shot.js`: reads the three meter screens by the shapes of their names and digits, without the reader's engine. Only the refrigerant's name takes the engine (`RC.shot.which`). `js/pages/picture.js`: the pictures that were picked (`#/picture/…`), what goes in from each, and the one that stays beside a number while it's typed. They're in memory only.
- `js/photos.js`: the smaller copies, where they're kept, and which photo goes with what. `js/pages/photos.js`: their pages. `js/lessons.js`: what was fixed on a plate. `js/send.js`: a file out of the app, through the share menu or to Downloads.
- `js/parcel.js`: one call in one file, what goes in and how it's read back, checked byte for byte and then field by field. `js/pdf.js`: the PDF around it, with its one page. **`FORM` in `js/parcel.js` goes up by one whenever a call gets something new in it** (1 in Version 4, 2 since Version 5). An older app leaves out what it doesn't know, so it has to turn such a file away and not take a part of it. A file from an older version goes through `js/older.js`.
- `js/merge.js`: a call as a list of single things, who changed each one last and how often (`call.log`, kept with every change), what this device has seen of the other one, and two devices' changes put together. Which side the switch is on goes along like the rest, but it's never asked, and by itself it's nothing new to send. The questions that are still open are in `call.asks`. A price or words that were typed on the other device, for a line that has no place here yet, wait in `call.typed` with where that line stands over there, and go in when what it's for gets recommended here too (`settle` in `js/call.js`). So do those of a line that went away with an answer. `js/pages/send.js`: Send, its window, and what's new to send (`call.sent`). `js/pages/open.js`: a file that was picked (`#/open`) and the questions (`#/differ/1`). That file is only in memory until Use it.
- Each device has a name of its own for the log, made up at random (`me` in `rc2-app`). It says nothing about the device or its owner. What the other device's memory showed on a call comes along as `call.from` and counts on that call only.
- `js/call.js`: a call, its problems, its options, and what's learned when it's finished. `js/store.js`: saving. `js/nav.js`: addresses and Back. `js/ui.js`: drawing. `js/pics.js`: which picture. `js/app.js`: what every page shares. `js/start.js`: opening, taps, typing, the offline copy.
- `js/pages/`: a page is a function in `RC.pages`, named by the first part of its address (`#/about/1.cap` is `RC.pages.about('1.cap')`). A tap is `data-go` (an address) or `data-act` (a function in `RC.acts`), typing is `data-in` (`RC.inputs`), a small window is in `RC.windows`.
- Drawing only touches what changed. A field that's being typed in must stay the same field, or the keyboard closes in the middle of a word.
- Saved: the database `rc2-app` (`now` holds the call on the screen, what was learned, the last models used, this device's name, and `aside`, a call that couldn't be shown; `done` holds finished calls), and `rc2-trail` for a reload.
- Photos and lessons are in a database of their own, `rc2-photos`, so nothing that goes wrong with a photo can reach the call. A picture is on the device before the call names it. If the call can't be saved after that, the picture goes back out and the call is saved without it. Pictures nobody names go after an hour, at the next start.
- **Room for the call.** A browser never says how much room is really left. So before the first photo or lesson, 8 MB is taken up in `rc2-photos` (`spare`). When the call can't be saved because the device is full, that's let go first. Chrome can also get stuck counting what it just refused, and only a change in that same database gets it going again, so every new try starts by emptying `spare`. Don't take any of this out: without it a full device refused about one call in three.
- The offline copy is the cache `rc2-app-<version>` (about 2.5 MB, and 1.7 MB of that is the pictures). The reader's engine, about 6 MB, has its own, `rc2-reader-1`, so a new version doesn't fetch it again. Raise that number when a file in `vendor/tesseract/` changes. A first download that broke off goes on by itself once there's signal. The live app's files are kept under names of this app's own (`_live/…`), because the live app's worker looks through every cache on the device.

**When a file in `app/` changes, or the live `js/nomen.js` or `js/label.js` does:** raise the version in two places, `VERSION` in `sw.js` and `<meta name="version">` in `index.html`. A new file also goes in `FILES` in `sw.js`. `app/tests/files.js` says when one was forgotten.

## The checks

They need Node and Playwright, which Claude's cloud computer has and the owner's laptop doesn't. They're no part of the app. Run each from the repo's folder; most take under a minute, and several can run at the same time.

- `node app/tests/files.js`: version, offline list, saved names, no outside address, nothing that must not be in here, nothing changed outside `app/`.
- `node app/tests/same-answers.js 6000 11`: random readings on all five refrigerants, capacitors, gas and static against v205's own code. Use another last number each time.
- `node app/tests/plates.js` and `node app/tests/say.js`: model numbers and spoken readings against the live app, that the plate reader is told the same as there, and that `js/models.js` holds model numbers and nothing else.
- `node app/tests/limits.js`: every limit of the five tests, right at it, just under and just over, for each brand and with none known, with the words and what's recommended. Also which tests each side has with every pair of units, and which side a call opens on.
- `node app/tests/sure.js 12000 1`: random readings on every test with random questions skipped, and then every answer those could have, tried by the test's own way of thinking and not by `leaning`: no sure answer hangs on one, every line names the right question, and with everything answered it says what the old app says but for the table under Sure, or check first. Use another last number each time. `ALL=1` counts what came up.
- `node app/tests/heating.js`: the switch and the five tests, tapped through at both sizes. `node app/tests/change.js`: changing a number, taking a reading or a unit off, Put it back, and Answer it now, the same way. Both take part of a name.
- `node app/tests/older.js 1000 1`: calls that Version 4's own code makes at random (`was()` in `load.js` gets it out of its commit), opened here: saved ones, sent ones, and two devices with one of each. Nothing goes missing, nothing looks new, and every problem and option is still what it was. Use another last number each time.
- `node app/tests/calls.js`: whole calls tapped through at both sizes. `node app/tests/typing.js`: every field, letter by letter.
- `node app/tests/scan.js`: made-up plates with a pretend camera and from a photo: right, nearly right, not found, no camera, no signal the first time. `node app/tests/photos.js`: photos, lessons (opened with the laptop's own tool) and a device that runs out of room. Both take part of a name (`'phone, '`, `'near miss'`; all of `scan.js` takes 2 minutes, so run its two sizes side by side), and `PICTURES=<folder outside the repo>` keeps pictures of the pages on the way.
- `node app/tests/volts.js`: a line with volts is never read as a serial, and a serial beside one still is.
- `node app/tests/job.js`: what a screenshot of a call says, against v205's own code. `node app/tests/customer.js`: From a screenshot and Paste it, tapped through at both sizes.
- `node app/tests/meter.js 5 1`: made-up meter screens with random numbers, at 1080 and 1440 across and made smaller, with empty boxes and with math that doesn't fit. Use another last number each time. `node app/tests/refrigerant.js`: the refrigerant's name in eight styles and several places. `node app/tests/picture.js`: readings from pictures, tapped through at both sizes. It takes part of a name, and `PICTURES=`.
- `node app/tests/parcel.js 60 1`: made-up calls into a file and back, the same to the last byte, and files that were cut off, changed, or made by something else. `OUT=<folder outside the repo>` keeps them, to open with other PDF programs. `node app/tests/merge.js 60 1`: random changes on two devices, to and fro: nothing lost, nothing double, nothing asked without a reason. Use another last number each time for both. The rare ones only show in a big run (after a change in `js/merge.js`, 20,000 calls or more, a few numbers side by side). One that chance hardly ever brings is a story of its own in there. `ONEWAY=1` only sends from the phone to the iPad, and `OPTIONS=1` mostly changes prices, lines and what's recommended.
- `node app/tests/send.js`: phone to iPad through the pages, on two devices with storage of their own and a pretend share menu: what's in it, what's new, what doesn't match, another call that's open, files it can't use, a full device, what each one learned. It takes part of a name, `PICTURES=`, and `SEED=` for its random ones.
- `node app/tests/pages.js phone ipad`: opens about 1,370 pages at each size and says what's cut off, covered, squeezed or under 44, and where a box for a picture is empty. `phonefull` is the owner's phone without Chrome's bars, and there What are you checking? may not scroll. Also `ipadtouch`, `small`, `tall`, `sideways`, `standing`, `half`, `typing`, `ipadtyping`. One size takes over a minute, so run three at a time, or a size in two halves with `PART=1/2` and `PART=2/2`. `PICTURES=` works here too, `JUST='photo|plate'` opens only the pages with that in their name, and `SLOW=1` says which ones take long.
- `node app/tests/saving.js`: tries to lose a call, opens what every published version saved, and sends that from the phone to an iPad. After a publish, add that version and its commit there. `node app/tests/offline.js`: no signal, with the live app opened first, last, or updated later, and a first download that breaks off. It reads a plate and both kinds of screenshot that way too, and a call goes from the phone to the iPad. It takes part of a name. `node app/tests/monkey.js 3000 1 phone`: taps at random, with a pretend camera, made-up photos and screenshots, and a made-up other device that sends files.
- `node app/tests/ask.js cool suction=118 head=332 outdoor=85`: asks the rules one thing. `skip=filter,coil` skips questions, `out=hp` makes the outdoor unit a heat pump, `in=ah` puts an air handler in, and `in=<model number>` a furnace.
- Made-up plates are drawn by `drawn.js`, screenshots by `screens.js`, photos by `shots.js`, what the pretend camera sees by `film.js`, and random calls by `house.js`. `tap.js` and `serve.js` are shared by the rest. The iPad sizes pretend to be an iPad (`APPLE` in `tap.js`). What are you checking? opens by the month, so `tap` turns the switch by itself when a test is on the other side.
- There's no Safari here. Everything was checked in Chrome's engine at the iPad's size, so what's special to an iPad needs a look on the real one: its keyboard, the microphone, the camera, its photo menu, the Paste button it shows at the finger, picking a file, the PDF that opens by itself, the home-screen icon, and no signal. There's no real share menu and no Quick Share here either.

## Settled while building step 1

- **Typing.** A number stays beside the call until Next puts it in. Back drops it, and closing the app keeps it. The keyboard's Next goes to the next field, and its Done presses the big button.
- **Tapping.** The big button ignores a second tap in the first 0.3 seconds of a new page, and nothing counts while the browser is still going back. The device's Back closes an open window first. The app's own Back stops at the page it was for, also when something draws the page right in that moment (a photo that comes in, the share menu's answer): `leave` in `js/nav.js`, and the first lines of `draw` in `js/app.js`.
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
- **A heat pump** was asked once for each system. Since step 5 the Heating | Cooling switch says it. From the heating pressures only the return air of the air screen goes in. With its heat on, the air screen is the temperature rise, numbers only, like Heating pressures, from a picture and typed. The wet bulbs aren't asked then.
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

## Settled while building step 5

- **A reason that means both** ("no heat or cooling"), or neither, goes by the month.
- **Condenser and air handler** is electric heat. With a heat pump and no indoor unit yet, both the heat strips and the gas furnace's tests can be found: the strips on the page, the furnace's behind More tests.
- **A test never moves on the page** because it was taken. What was taken on a unit that's off the call now is still on Readings, and can be changed or taken out there.
- **A capacitor's mark** on What are you checking? is the worst one of its motors, and Airflow's goes by its zones too.
- **What a skipped question did.** The kind of gas counts as natural gas and the meter's dial as 1 foot when they're skipped. See the numbers says so, and so does a fine answer's own page. (Since the fixes a problem that leans on one is check first.)
- **Nothing was found for a brand:** the answer says it goes by what's normal on any furnace. The same when the furnace's brand isn't on the call.
- **A split with warmer supply air,** typed or said, turns into the temperature rise, and the app goes on with the range on the plate. A rise with colder supply air says Air was read in cooling, and to read it again with the heat on.
- **What does it show?** lists the tests of the side the switch is on, and the rest of them behind More tests.
- **Put it back** brings the whole call back as it was, its photo too. It's gone after anything else: another page, another change, or closing the app. Taking something off and putting it back is nothing new to send.
- **Both sides of a capacitor** from See the numbers can be changed on one page. Take this reading out takes one side at a time.
- **Names added while building** (ask before changing any approved name): Air was read in cooling, Need the flame signal, Need its ohms, Need the gas pressure, Need its size, volts and amps. And the short notes on the answers in `js/answers.js`, like "The inlet pressure isn't in, so this is only the manifold."
- **The makers' documents** couldn't be opened where this was built. The owner opened them on 27 December 2026, and they say the same as the list. Goodman's MH95 manual, page 32, for where static is read, is from the owner too.

## Settled while fixing Version 5

- **Which question is named** when more than one was skipped: the first one, in the order they're asked. After that answer the next one comes up, if it still matters. When nothing was skipped but a question isn't in yet, the line says so: The liquid line temp isn't in yet, and that could change this.
- **The inlet was skipped** and the manifold is off, but not by enough for low fire: Check the gas pressure, and Answer it now opens the inlet.
- **An inlet that's only off for some brands** never hides a manifold that's off for sure. It's one of the lines to look at then.
- **Gas input** goes by natural gas or propane from Gas pressure. When it was never said, a reading that's off asks for it, and a fine one says Counted as natural gas. See the numbers has a row for it. With the meter on propane it's a gray check.
- **What a plate says counts as said:** one speed from the model number is enough for the compressor.
- **A filter or coil drop that's more than all of the static on its side** can't be right: The filter's pressure drop is more than all of the return static. One of those two is off. It's Check why static is high, with Change the numbers.
- **A fine Pressures** also says when the line temps, the nameplate RLA or the running amps were skipped, because then those weren't checked. A fine Airflow says it about the filter, and The bypass keeps up about the supply air.
- **Temperature rise** only goes by what the meter said when nothing about the meter was skipped.
- **A rise from Versions 1 to 4** that was judged stays judged, also with an air handler on the call by now, as long as its numbers stay.
- **Known, and left alone:** a heat pump call that's open on both devices while Version 5 comes in, with the supply air corrected on one of them so that a rise became a split, or a split a rise. The same call from the other device brings the old reading back beside the new one. What's new shows it, and Take this reading out takes it off. Two devices that both have Version 5 don't do that.
- **Names added** (ask before changing any): Check why head pressure is high, Check the filter, Check the evaporator coil, Is it on low fire?, and Are all the strips on? are the owner's. The sentences under them in `js/answers.js` that aren't in the owner's list are in the same style.

## Know this before testing on a device

- The address needs its last slash. With the live app's worker on the device, `…/runout-check/app` without it shows an error page or the live app, and that can't be fixed from inside `app/`.
- On the iPad the home-screen icon has storage of its own. Open it from there once with signal, until the empty call says "Ready with no signal", before trying it without. The plate reader is part of that.
- A new version downloads while the app is open and shows the next time it's opened.
