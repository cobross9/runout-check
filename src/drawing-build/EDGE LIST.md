# Edge list: the Build drawing (src/drawing-build/)

> **READ THIS FIRST. When `bDrawSVG.len` is empty, the duct math uses 12 ft for every duct and shows no error.
> A new model must have its lengths ready before the math reads them.**
>
> (Only a length typed by hand still wins over the 12 ft.)

This note says where the edge is between the Build drawing and the rest of the app, as of v203. It changes nothing.

## a. What the rest of the app uses from it

**Called**
- `bDrawSVG()` gives the whole drawing as SVG text. Called by the Build screen, the layers, the redraw while a finger moves, and `measureLens`.
- `measureLens()` runs the drawing only to get duct lengths. Used by Our Design sizing and the call report.
- `scanBB` finds the box round a piece of drawing (spotlight).
- `_fs`, `fslideOn`, `fslideTick`: the sliding filter (Build screen).
- `fxAirKind`, `simSpecks`, `fxPaint`: effects painted while the air runs.

**Values the drawing leaves on `bDrawSVG` each time it draws**

| Value | What it is | Who reads it |
|---|---|---|
| `len` | each duct's length in inches | the duct math, Our Design sizing, call report |
| `base` | the drawing's frame | fitting, panning, the moving picture, label layout, spotlight, presenting |
| `bounds` | the box round each part | zoom to a part, the parts tray |
| `runInfo` | each duct's box, tip and foot | zoom, gliding to a duct |
| `paths` | each duct's centerline, size and kind | the air, the parts tray, dragging |
| `bootMap`, `bootZ`, `zMap` | where each box sits, and how high | dragging a box, the tray |
| `deck`, `faceAt` | the deck, and which face is where | the parts tray |
| `pcut` | the opening into the plenum | look inside, spotlight, tests |
| `fx` | the effects showing | air, captions, tests |
| `total` | the equipment's total length across, in inches | flipping the discharge side (dragged boxes are mirrored with it) |
| `selTip`, `key` | the point on the picked part, and the list of labels | Build screen, sheets |
| `ver` | goes up by one each draw | tells the air to rebuild |

`att`, `filt`, `fxq`, `grad`, `iss`, `labAt` and `ductReg` are left there too, but only the drawing itself reads them.

**Set on it from outside:** `detail` (close-up details on), and `len` (swapped in and put back by the sizing and the call report). It also looks for `lite`, `nocache`, `noUpTurn` and `cornerPan`, which are only read; nothing in the app turns them on.

**Marks inside the SVG that taps, spotlight, layers, labels, styles and tests look for:**
- `data-part`, `data-pm`, `data-pmx`, `data-run`, `data-boot`, `data-sub`, `data-of`, `data-asm`, `data-pin`, `data-pflag`.
- Classes the app's code looks for: `part`, `boot`, `lab`, `runlab`, `runflag`, `sel`, `lifted`.
- Classes only `css/app.css` styles: `arrow`, `arrowline`, `attdeco`, `atticp`, `attn`, `cfm`, `ckeep`, `clab`, `cpin`, `face`, `flag`, `flaglab`, `gbody`, `ghost`, `pflag-in`, `suplab`, `ubadge`.

## b. What it uses from the rest of the app

- **State:** `S`, `AppCore` (which design is showing), `buildSel`, `buildSub`, `SHOW`, `VIEW`, `SIM`, `spotOn`, `_spot`, `BLAB`.
- **Duct math:** `cabW`, `DEPTH`, `plenFit`, `plenZ`, `fitTxt`, `takeoffs`, `DUCT_DEF`, `flexOD`, `chaseOn`, `chaseDim`, `chaseMax`, `RETMAX`, `retPieces`, `roomTarget`, `ductFlows` (for the airflow labels).
- **Parts and findings:** `ductCond`, `DUCTOK`, `ductRec`, `vAttic`, `ductPieces`, `ductBad`, `ductFound`, `tightDucts`, `COMP`, `METER`, `mType`, `noteOf`, `pstat`, `cstat`, `partList`, `selName`, `issues`, `esc`.
- **Attic:** `lowHead`, `closedAttic`, `HEADRM`, `INSUL`, `insR`, `insFor`, `ATC`, `joistOf`, `joistShow`, `atticView`, `atticIssues`.
- **Plenum condition:** `PQ_IN`, `PAT_K`, `patSay`, `pqOf`, `patOf`, `pamtOf`, `plookOn`.
- **Words:** `plenShort`, `custName`, `unitWord`, `unitAge`.
- **Shared drawing code (drawing-kit/):** `ISO`, `P`, `poly`, `TUBE`, `TUBEFACE`, `_cg`, `isoCyl`, `PAL`, `vadd`, `vdep`, `vmid`, `vdir`, `isoHose`, `isoBall`, `fbadge`, `ellQ`, `brandBadge`, `badgeTxt`.
- **Screen:** `isDarkUI`, `reduceMotion`, `$`.

## Duct lengths, exactly (`bDrawSVG.len`)

- **What is in it.** A list: duct name to length. Supply runs are `r0`, `r1` and so on. With a wye, `r0` is the trunk from the plenum to the wye, and `r0a` and `r0b` are its two branches. Returns are `g0`, `g1` and so on.
- **Units.** Inches, not rounded, at the drawing's scale.
- **What is measured.** The duct's centerline, from where the liner starts on one collar to where it starts on the other. It is the length as if the duct were hung right: a duct that sags or lies on the floor is not made longer. A duct that has come off its box is measured to its loose end.
- **Buried boxes.** Where the box sits down in insulation, the extra drop is added after: insulation top less box height less 6 for a supply, insulation top less floor height less 8 for a return.
- **When it is filled.** Emptied at the start of every `bDrawSVG()`, then filled one duct at a time by `flexRun`. The airflow labels, drawn near the end, already read it. It then keeps those lengths until the next draw. The Attic and Outdoor views do not redraw it.
- **When it is empty.** It does not exist until Build is first drawn. A closet platform or box, and a return chase that is butted up or joined with ductboard, never get an entry.
- **How the math reads it, `ductLen(name)`.**
  1. A length you typed (in feet) always wins.
  2. Otherwise the drawn inches are turned into feet, to the nearest half foot, and never under 2 ft.
  3. If there is no drawn length, it uses **12 ft**.
- **While a finger drags,** `ductFlows` gives back its last answer rather than reading new lengths.
- **`measureLens()`** runs the full drawing for the lengths alone, then puts every value on `bDrawSVG` back as it was. It gives nothing if the drawing fails.

## c. What a new model must supply

1. `len`: every duct, by the same names, in inches, measured the same way, ready before any airflow is worked out (see the top of this note).
2. A way to get the lengths without showing anything, in place of `measureLens`. Our Design sizing needs it.
3. If a new model measures ducts differently, the airflow numbers will change.
4. The frame, the box round each part, each duct's path, tip and foot, and screen-to-attic-floor both ways.
5. A way to say which part, duct or box is under a finger, and to light up or hide a part.
6. Places for labels, flags, pins and effects, and the opening into the plenum.
7. A counter that goes up each time it redraws, so the air follows.
8. Close-up detail on and off, dark and light, and reduced motion.
