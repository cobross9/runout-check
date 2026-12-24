# Edge list: the Outdoor drawing (src/drawing-outdoor/)

This note says where the edge is between the Outdoor drawing and the rest of the app, as of v203. It changes nothing.

## a. What the rest of the app uses from it

**Called**
- `outBigSVG(width, height, options)` gives the whole Outdoor drawing as SVG text. The options are the picked part, presenting or not, room to leave top and bottom, zoom and pan, the demo playing and its time, the whole unit's story, and which panel is closing.
- `outCtlSVG(width, height, options)` gives the controls up close.
- `otagHTML` makes one label tag, and `OUT_INSIDE` says where parts sit inside the unit (label layout).
- `outDrierIn` and `outRotary` (checklist and finding cards).
- `txtW` measures text width (gauges, purifier demo, buttons). `OFX_SAY` holds effect captions.
- `_outSize` and `_outScroll`: the last size drawn and the sheet's scroll.

**Values left on the two functions**

| Value | What it is | Who reads it |
|---|---|---|
| `outBigSVG.view`, `outCtlSVG.view` | the center, the least and most zoom, and the area | zoom and pan |
| `outBigSVG.cam` | scale and offset | the glide from one part to another |
| `outBigSVG.openNow` | what is open: cutaway, panel, which system | opening and closing. The screen code also sets it |
| `outBigSVG.tags` | the labels placed and the room round them | label layout while zooming |

**Marks inside the SVG:** `data-ou` (which system), `data-os` (which part), `data-ogo` (a story link), `data-ax` and `data-ay` (where a tag points), and the classes `og`, `otag`, `otags`, `oscene`, `ocutov`, `opanov`, `ougauge`, `ouheat`, plus about 75 more classes, most of them starting with `o`, that `css/app.css` colors and animates.

## b. What it uses from the rest of the app

- **State:** `S`, `AppCore`, `SHOW`, `WK`.
- **The outdoor unit's record:** `outRec`, `outHP`, `outBrand`, `outFin`, `outDims`, `outKind`, `outComps`.
- **Status and findings:** `ostat`, `oqOf`, `outIssues`, `outRun`, `outAlert`.
- **Capacitor:** `capEval`, `capFmt`, `capSize`, `capPct`.
- **Costs:** `COST_NM`, `costOf`, `usd`, `neg`, `riskOf`, `riskSum`, `lpOff`, `fixPrice`.
- **Stories and demos:** `hsAmps`, `ocStory`, `CDEMO`, `sdCoil`, `SD_CUT`, `SD_STEP`, `ouGauge`, `ouHeatOp`, `ougSVG`.
- **Words:** `unitName`, `cfgLoc`, `joinSay`, `ageTxt`, `brandName`, `tonTxt`, `COMP`, `esc`.
- **Shared drawing code (drawing-kit/):** `ISO`, `P`, `rtPt`, `_cg`, `isoCyl`, `TUBEFACE`, `isoHose`, `PAL`, `vadd`, `vdir`, `brandBadge`. It uses nothing from drawing-build/.
- **Screen:** `isDarkUI`.

## c. What a new model must supply

1. The unit, and the controls up close, at a given size with room left for the sheet and buttons.
2. Which system and which part is under a finger.
3. The zoom limits, center, scale and offset.
4. What is open now, so opening and closing can play.
5. Where each label points, and what it must stay clear of.
6. Places for the gauges, the story, the surge and coil demos, and the effects.
7. New homes for `txtW`, `outDrierIn`, `outRotary` and `OFX_SAY`. Other screens use them even without the drawing.

No duct length and no airflow number comes from this drawing.
