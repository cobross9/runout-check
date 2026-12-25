/* ======================================================================================================================
   RUNOUT CHECK v205 · how this file is built (the map a maintainer needs; each layer has its own notes where it starts)

   ENGINE (v105 math, frozen) ........ the Manual D-style duct math: friction and airflow (frClean / cfmAt), each duct solved against the
     blower (ductFlows → solveDucts, flowAt, retFor), the static budget (buildBudget), the attic (atticLoad), and the to-scale drawing
     (bDrawSVG) whose measured duct lengths feed the math (bDrawSVG.len). FORMULAS is deep-frozen and self-checked against FORMULA_REF
     (28 reference cases) at every start; the parity test reads v105 and this file byte for byte on nine houses. Nothing above touches it.
   STATE (AppCore) ................... one plain object S holds the house on screen. Two scenarios: 'before' (Your System, as found) and
     'after' (Our Design) are full copies swapped in place; the one off screen waits serialized. History records every change
     {scenario, json, label}; a run of typing or one drag is one step. Our Design = fixHere (everything put right) + sizeHere (returns,
     then each room's duct a standard size at a time, right-sized back down) and follows Your System until the tech edits it.
     (v201) Both scenarios are one house: when Your System becomes a new house (its tag, hid, changes) the Our Design off screen is let
     go, from the device too, and made fresh at the next look; the new house's undo step keeps it, so Undo brings it back (commit, step).
   STORAGE ........................... 'runout-check' (Your System; where every earlier version saved, so old saves open as the house as
     found), 'runout-check-after' (Our Design), 'runout-check-ui' ({scn, auto, from, dv}). Every read is checked value by value against
     the defaults (loadSaved / fixInto / fixEnums); anything that doesn't fit falls back, so junk, missing or unreachable storage still
     opens the standard default system: a horizontal gas furnace with no ducts yet (since v118 a house, like a new system, starts with the
     equipment only and the tech adds the ducts that are really there; the samples still come with theirs). Every recorded change is stored at once.
     (v205) Diagnose's two pressures and the outdoor temperature start empty (null): until all three are in, the screen asks for them, the copied texts
     leave the refrigerant part out and a job counts none of it. A save from before v205 that still holds the old starting numbers with no
     other Diagnose reading opens empty (rdStart, RD_MARK).
   SHELL ............................. the studio HUD (hudFit fits it to the width), screens (route), the Build stage with its floating
     bars, safeIn/fitView (the clear area every fit and zoom frames inside), the inspector sheet, the static report, help, the point-out
     list, and Client Presentation View (SHOW), which only masks: the mask hides panels and swaps the tags' words; S is never touched.
   RENDER LOOP ....................... one requestAnimationFrame loop (RL). Pointer handlers only record positions and arm a task; tasks run
     once a frame and read the newest position. Gestures move GPU layers (viewFast: translate3d + scale on #bDraw and #bGrid against the
     view last drawn), and the real view is drawn once when the gesture settles (applyView). A dragged box rides as one translate with a
     dashed lead line (bootTask) and its duct is re-routed once, at the drop. The parts tray carries on the same loop (trayTask).
   THE OVERSCAN (OV, anchorView) ..... the drawing is never drawn to its box: its SVG is 220% of the box (60% past every edge, --ov), and
     its viewBox covers that much of the view around the anchor. A pan only moves what is drawn, and the offset stays after the finger
     lifts (a plain 2-D translate at rest, so the page paints the drawing like anything else; a GPU layer only while it moves); the
     drawing is drawn again only when the scale changes, the box changes size, render() makes a new drawing, or the live view has used
     the overscan up (viewDrift ≥ 1), which a long pan or a pinch out can do mid-gesture: then it is drawn again where it is, before any
     edge could show blank. The grid, the crossfade copy and the air's wash (simWash) carry the same overscan.
   THE PICTURE (PIC, #bPic) .......... what a finger actually moves. About half a second after the drawing settles (and never under a
     finger), the drawing and the grid as anchored are rendered once into one canvas: the drawing's own markup as an SVG image with the
     page's styles, its labels written on afterwards by the page in its own font (picText), at up to 2x within PIC_MAX pixels. A gesture puts the picture up, moves it as a layer
     (translate3d + scale), and keeps the live drawing and grid hidden under it; the finger lifted, they come back where the picture
     stopped and the picture goes down. Why: browsers paint a big moving SVG layer in tiles on demand, and on an iPad those tiles can
     stop short of the screen or arrive late (the drawing cut off along a line that fills in once the finger lifts). A canvas is one
     texture; it moves whole. Every picture is checked before it is used (a sample of the drawing's area must come out painted); one
     that comes out blank is made another way, and one that never checks out is not used. The picture is good for as long as its anchor and look stand (viewBox, stage classes, theme, Tech or
     Client); anything that changes the drawing (a MutationObserver on #bDraw) or its look asks for a new one. A gesture that outruns it
     hands over to the live drawing mid-way; with no picture ready, the live drawing and grid move as GPU layers themselves, as before.
   LABELS (v126) ..................... sized for the zoom and kept clear of the parts. labF: one size at the fit (11 px, 12.5 presenting),
     growing with the zoom to its 0.35 power (2x about a quarter bigger), never under 1.5 px less or over 6 px more; --fs carries it. The
     parts grid (occJob/occRaster): every shape of the equipment, ducts, boxes, pipes and lines filled and stroked into a small canvas in
     drawing units, read back as a summed-area table; made a slice at a time (8 ms) a moment after the drawing changes, never under a
     finger, one per drawing and set of layers (occKey). tagsSolve gives each label its own spot or the cheapest on rings round it (over the
     parts, over another label, off the clear screen, its leader over the parts or across another, its distance), in a few milliseconds,
     whenever the drawing, the layers or the zoom settle; a moved label gets a leader in em inside its shift group, so it scales with the
     label through a zoom. Duct tags move too (by their duct's end); flags and the picked part's label stay put. The picture is only good
     while the labels stay where they were when it was taken (PIC.lv against _labV). Outdoors the same grid (4 px cells) lays the tags out
     once the drawing is on the page (outTagsPlace), and the view zooms and pans on its own (OZ: pinch, wheel, drag; one transform while
     it moves, drawn again when it stops; the fit button or picking a part puts it back), its tags sized against the whole scene's fit.
     v127: two fingers on a drawing that zooms are the drawing's own: a touchstart or touchmove with two touches on #bDraw or #bOut is stopped
     (and their boxes take no touch gesture of the page's), so an iPad never zooms the whole page instead and the labels follow the pinch.
     Mid-pinch the Outdoor tags ride the points they name (data-ax/ay) and grow only about the cube root of the zoom; the fingers lifting
     is all it takes for the view to be drawn again and the tags laid out at the new size. v128: that guard waited for the second finger,
     too late on an iPad (iOS settles whether the page may zoom when the first finger lands), so every touch that starts on #bDraw or #bOut
     is the drawing's own: touchstart and touchmove stopped, the Outdoor view's taps taken on pointerup (outPick; the System view's always
     were), a touch on a drawing still lets go of a text field. A trackpad's pinch zooms the drawing too: as Safari's gesture events (no
     finger down; OG / sg) or as ctrl+wheel (Chrome, Edge, Firefox; at a pinch's pace). On an iPad's trackpad, two fingers scrolling
     (wheel) zoom the drawing; a trackpad pinch the system keeps to itself still zooms the page, and nothing in a page can stop that.
     v129: on the user's iPad (Safari and Chrome alike) the pinch is the system's either way: the whole page zooms, and a page shown inside
     another one can't stop it or even see it (its visualViewport.scale stays 1), so it can't size its labels for it. So the drawing's own
     zoom has buttons: + and − over the fit button (#bZin, #bZout; System and Outdoor, not the Attic view), and the + and − keys
     (zoomBy: ×1.6 about the middle of the view, eased; zooming back out lands exactly on the fit). They stand down where the rail has
     no room: a phone with its sheet up, and any screen under 500 px tall.
   THE DRAG GATE (AppCore.isDragging) ... closes the moment a finger lands on the drawing or a parts card and opens when it lifts. While it
     is closed nothing synchronous touches the house: no save, no history, no storage write, no airflow solve (ductFlows hands back its last
     answer), no design warm-up; the loop only chases the pointer. The lift runs one batch: the grid-snapped position written, the duct
     re-routed, every airflow solved, the drawing drawn once, one save, one undo step. The glass bars go still by inline style (glassStill),
     never by a class on <body>, so a touch never sends the browser through the whole document.
   AIR (SIM) ......................... Float32Array centerlines and particles, one canvas over the drawing. Each duct's velocity and health
     (CFM reaching the room ÷ what it wants; a return, what it carries ÷ what its size can) set speed, thickness, tail, density, opacity and
     color (one ramp: gray-red, red to the tag's line, amber, green at what the room needs). Every duct's air rides a spring between states.
   PRESENTATION ...................... Tap to explain: health(sel) → a chip, one line on what the part does, one on how it's doing; the
     part lit with a soft glow in its health color; the drawer with nothing tapped says what share of the air the rooms need reaches them.

   THE FLOOR, DRAWN HONESTLY (flexRun, v116) ... the hung path the length is measured on is held a full jacket radius off the floor;
     the drawing instead lifts the path only where the jacket itself would touch the floor, allowing for how steeply the duct runs there,
     so a duct standing straight up out of a ceiling box bends over like real flex instead of folding back on itself at the collar. The
     length, and so every airflow, is measured exactly as before; bDrawSVG.noUpTurn draws it the old way (the parity test does).

   OUTDOOR (v119) .................... each system's outdoor unit beside the house: outBigSVG draws it on its own (VIEW 'out', #bOut, fitted
     to the box like the attic's cutaway, closing in on the part picked), so neither the system drawing nor the engine ever sees it. Each
     system keeps its own bOut (pad, distance from the house, gutter, the suction line's insulation, how its line set runs, disconnect, surge protector, tie-downs, its
     own color, and q: the quick picks of what's wrong); the parts (ounit, opad, ... ocaps) are COMP entries marked in bStat like the rest,
     their findings join issues() as {sel:'out', sub}, and Our Design puts them right (outFixed). The cabinet wears its brand's color, the
     same one its furnaces wear (brandFin). The code each part answers to is Houston's: the 2021 IRC and the 2026 NEC as Texas adopted it.
     v120 drew the disconnect the way they're made now (a molded gray box with its cover shut, a label, a latch tab, the feed in at its side)
     and forged service valves with their caps on the ports. v121 draws the cabinet the way nearly every unit is built: a base pan, a corner
     post at each corner, a louvered panel over the coil filling each side between the posts almost top to bottom (big louvers, the coil
     dark behind them) and a plain badge: no maker's name or mark on the drawing; the brand shows in the heading. v122, from the user's photos:
     the service panel bent round the FRONT corner so its bend shows (outSvc: its front and side widths), from up under the top down to about
     halfway (zPB), two screws along each edge, the rating plate on its side and a warning label on its front. Under it, where the service
     ports are, the corner is cut off flat (ct in from the corner along each face, clipped to the opening): one panel straight across from
     the front to the side with the base pan's top in front of it, the valves on their bracket pointing straight out from it, a knockout,
     and the whip's fitting at its side end. The line set goes off the valves back along the side to the wall; the whip is gray
     liquid-tight (isoHose spiral, spo) hanging from the disconnect over the valves into its fitting. The top has
     rounded corners and a bead, and the wire fan guard domes over the opening: eight spokes over its rings, four bolted down at the rim, the
     motor's plate with its four bolts at the crown, the blades showing through. A disconnect hung on the unit sits on that panel; picking it
     closes in on the unit. v123: each service port points out into open space where a gauge hose goes on (the liquid valve's toward the
     front end, the suction valve's toward the side end, never at the other valve), and the suction line leaves its valve as bare copper
     before its insulation so nothing crowds the port. v124: the service corner moved to the back corner by the wall, where the line set and
     the power come in, so both runs are short and out of the way: the panel's side shows (its back half faces the wall), the body is
     clipped (obc) where the corner is cut off under it, the flat valve panel is angled (ct along the side, cb=0.45ct along the back) so it
     turns toward you, and past it you see behind the unit. v125: the line set runs one of two ways (bOut.run, outRun per system): built in,
     coming out of the wall right by the unit (the default: most houses), or, on an attic system, replaced and run up the outside of the
     wall to the eave in a metal line set cover (a hat channel, its flanges screwed to the wall, telescoping sections). The cover (olsup,
     can be missing or need attention: loose, dented, lines showing at the bottom) replaces the line straps and is a part only when the
     line set runs that way; an old line-hide cover (cov:'hide') comes back as run:'cover'. v127: the whip still comes up into the bottom of
     the control box under the service panel by the wall, but it's drawn the way it's seen: a connector hanging from the box (the sealing
     nut on the conduit, the neck, the locknut up against the box) in the open corner under the panel, the panel's side kept in front of
     its top (owc: a clip of all but the panel's side), so it goes up behind the panel's edge instead of sitting on its face like a capped
     stub. Pulled out, the conduit hangs below it with the wires bare in the gap. A disconnect hung on the unit's panel is over it, so the
     box is drawn after the whip.
     v130: the condenser fan motor is a part of its own (ofan, right after the unit; the unit's old "fan" pick is gone), drawn the way
     they're built: the motor hanging from the guard's crown plate (a dark shell, its nameplate, the aluminum end bell), shaft down, the
     four pitched blades on a spider on the hub, in the opening; its wires in a loom along a spoke to the rim and down to the controls; the
     guard over it all (see-through while it's the part picked). The blade is drawn flat in its own plane under one matrix, so a CSS
     rotate (transform-box: fill-box, the blades' box centered on the hub) turns it the way a real one turns. It runs while the system
     runs (Run the air, now on the Outdoor view's rail too; presenting) or while it's picked: the blade turns, outdoor air runs in
     through the coil on the two faces you see and hot air rises out the top (the ofair group: not a part, nothing to tap, the tags don't
     make room for it, though they do for its captions, E.obst). What's wrong shows in how it runs: not spinning (still, no air, heat
     shimmering over the top), hums but won't start or a weak capacitor (it twitches in place), slow (a slow turn, less air), worn
     bearings (it rattles), a bent or cracked blade, burnt wires (a charred spot on the loom). Reduced motion: nothing turns.
     v131: the surge protector goes on the disconnect as they're installed: a small box on a short nipple into the disconnect's right
     side, a clear cover over its label (generic lines, no maker's mark), its green light on its front (out once it has used itself up:
     surge 'spent', "Light out: used up", a thing to point out; Our Design puts a new one in). With the disconnect hung on the unit's panel
     it goes on that box's side, drawn with the unit's front parts (e.spdSvg). The disconnect is drawn the way they're made (painted steel,
     the hood over the top, the pressed panel in the cover, the padlock tab), the house's conduit now coming into its bottom beside the
     whip. Its two buttons ("Play a power surge": Without one, With one, on its sheet and in its drawer) play a surge on the drawing
     (SDEMO, surgeDemo): lightning off behind the house, the spike out of the house's conduit under the eave and down into the disconnect;
     without one, down the whip into the unit (the controls flash, sparks, the compressor glowing through the cabinet, soot, smoke, the fan
     coasting to a stop, a red mark, "control board: fried" and "compressor: burned out" tagged); with one, into the protector (its light
     flares) and to ground, a green shield, the unit running on. Whatever's recorded, it plays without one or with a working one, and
     always with a disconnect. It starts wide and pushes in close as the spike gets to the disconnect (.oscam: a CSS move to the close
     frame's own fit, then it's drawn again close at SD_CUT); a card over the drawing (beside it when the area is wide) tells it in two
     steps; only the story's tags show. Every piece is a CSS animation delayed from when it started, less the time gone if it's drawn
     again (demoT, --sdt), and the base styles are the last frame, which holds until a tap anywhere, another part, a change, or a minute.
     Reduced motion: straight to the last frame. While presenting, the drawing now keeps above the drawer's real top.
     v132: the outdoor unit's sheet is a checklist instead of a long form (it was 4,700 px of choices, quick picks and paragraphs on a
     phone, everything open at once; the list is about 1,150). Across the top, what's marked (a tap opens it); then the unit itself (one
     line: its brand and kind, model, size, stages, year, color, the tile in its cabinet color; open, its kind, size and compressor in trays
     of even buttons, its nameplate, its color as swatches); then its parts in four groups (the unit, what it sits on, power, refrigerant
     lines), one line each: an icon tinted by how it's doing, its name, and what's marked ("Concrete pad", "Not spinning · capacitor weak
     or bulged", "Missing"). Only the part you're on is open: tapping a row picks its part (the drawing goes to it), tapping it again lets
     go and the sheet stays; picking it on the drawing opens it too. Inside, always in this order: what it does in a line, its choices,
     how it's doing as labeled buttons that take its color when they're on (Good or Installed / Needs attention / Missing; the line set says
     Insulated / No insulation, the wall seal Sealed), what's wrong as chips (any number, amber when on, listed under its name in their own
     order), the note the customer sees, and "More about it" (the full story and the code, folded away). A row opens where your finger was
     and then the sheet glides just far enough to show it. Every control keeps its data attribute, so every handler is the one it was.
     v133: every other sheet the same way (the furnace, the coil, the plenum, the filter, the return, each duct, the attic, the system's
     setup, and every part made of parts: the gas line, the vent, the drain, the pan, the metering device...). A sheet is still built as
     it was and then laid out as rows (xRowify, right after its chips are set): each group with a name becomes a row in place (its element,
     and its data attributes, kept), its name, and what it's set to under it worked out from what's pressed, a stepper's number, a field's
     words ("Match the system", "4 × 6"", "Supply runs 6 · Return ducts 1", "Now 12% · Done right 11% of what it can cool"; a duct's
     condition says only what isn't good). A setting with two or three short choices sits right on its line (Clean / Dirty, Piston / TXV /
     EEV, R-6 / R-8), its long note folded behind "More about it". The notes that followed a group go inside its row. Settings open in
     place, one at a time per kind of sheet (every duct shares one, so walking from duct to duct keeps the same thing open). The parts of a
     part are rows built like the outdoor unit's (statRow, secRow): opening one picks it (the drawing shows it), labeled buttons, its note,
     "More about it"; a part's own condition (condRow) is a row at the bottom. What a sheet is mostly for stays out in the open (a duct's
     airflow, its size and length; the attic's picture; Your System / Our Design). The attic's rows follow the picture only in the Attic
     view. A row opened by a tap is held where it was and the sheet glides to show it (xAfter); one picked elsewhere comes into view.
     v134: inside the outdoor unit. Eight new parts (COMP ocon ocap owir ocomp osol odry olps ohps; outInG has where each sits, outInSB
     the view's frame for each). Picking or marking one in the control box takes the service panel off (the box's back plate, its side,
     its floor; the contactor with its plunger and terminals, the dual run capacitor strapped to the plate, the whip's wires to L1/L2 and
     the ground lug, T1/T2 out to the compressor and the capacitor, HERM and FAN, the thin control wires to the coil); picking or marking
     the compressor or a part on its lines cuts the front corner away (through the louvers and the coil, the cut edges showing the tubes
     in their fins): the compressor on its feet on the base pan (a scroll, or on a variable-speed unit a rotary with its accumulator,
     bOut.comp), its terminal box and the jacketed wires to the control box, the suction line and the low-pressure switch on it, the
     discharge line over to the coil's header and the high-pressure switch on it, the liquid line out of the coil's bottom, the filter drier (built in for Goodman, Amana and Daikin; the others' brazed
     into the liquid line outside, drawn there), a two-stage unit's solenoid plug on the shell. With one of them picked only its own
     opening shows; with nothing picked, whatever's marked stays open. What's inside is drawn first, inside the unit's group (each part
     its own group, so it taps, dims and lights as itself), and the cabinet over it has its openings cut out (clip paths ocw, obc). Each
     pick shows: pitted or burnt contacts, ants, a bulged or leaking capacitor, burnt, loose or chewed wires, a corroded splice, a
     compressor running hot (tripping on its overload), humming, knocking, grounded or leaking oil, a solenoid plug hanging off, a drier
     sweating or frosted. While a part inside is picked only its tag shows, with what's marked near it, and the tags keep off the parts
     (outTagsPlace weighs them heavier than the cabinet). The sheet's new group, "Inside the unit": Contactor, Capacitor, Wiring,
     Compressor (its kind on a variable-speed unit, the solenoid under it on a two-stage), Filter drier, Pressure switches (both).
     v135: the scroll compressor redrawn from the real thing (a photo of one and the maker's published dimensions): tall and slim (about
     7" across and 16" high for 3 tons, on a 9.5" stamped base with a foot at each corner, a grommet and a bolt through each), glossy
     black with its weld bead low on the shell, the top cap a dome over a skirt with a little lug on top, the discharge fitting straight
     out the side of the dome, the suction fitting straight out the side of the shell about two thirds up, the terminal box about as high
     a third of the way round (a fence on the shell, a cover clipped over it with yellow warning stickers), and its big white label low
     on the front with the red warning strip. It faces the way the real one does: turned so its suction fitting points at the suction
     valve, the discharge coming off the dome toward the front, the terminal box facing front and to the left. The lines run straight,
     as they're piped (out of the suction fitting, down, straight back to its valve; out of the dome, up, straight over to the header),
     never round the compressor. Its wires go down out of the terminal box, round behind it and up into the bottom of the control box;
     the two-stage plug's wires go down into the terminal box's. The high-pressure switch is on the discharge line on every unit (it had
     been on the liquid line for Goodman's family). The driers wear their flow arrow.
     v136: the outdoor unit moves. Touch the condenser (or a part inside it) and the piece of the cabinet over the cutaway comes away
     (.ocutov, svg.anicut); touch the service panel (its own part, @panel: it picks the contactor) and it slides off the corner and fades
     (.opanov, svg.anipan); when they shut the piece goes back on (anicutin / anipanin: drawn open once more, then shut once everything
     playing has finished). renderOut keeps what was open (_outOpen) and the last view (_outCam, with where the drawing sat on the page)
     and, on a new pick, glides the scene from the old view to the new (svg.oglide; the tags come in once it's there). While the system
     runs or the compressor (or a part on it) is picked (svg.comppick) the refrigerant moves in its lines (.oflow), the compressor buzzes
     on its grommets (.ocvib: hums hard when locked, jolts when knocking, still when tripped or grounded) and the contactor's plunger
     pulls in (.oplng: not with a burnt coil, always with welded contacts); the failure rings land with a pulse. Reduced motion: none of
     it. The sides are a choice (bOut.side): louvered panels with the coil's fins upright through every opening, or a wire grille the
     way many are built (thin wires about every half inch, a heavier one where the sections meet, bands every five inches, round the
     rounded corners, the coil behind). The service corner is built the way it is (from the user's photos): the valves on a flat panel
     across the corner low down; above it the controls on a flat plate at the same angle, set just behind it (drawn in the plate's own
     frame and turned into place: ISO.rt, which P honors, outRT / rtPt); at its foot a shelf with its front edge curved round the corner,
     hanging out over the valves, the whip up into it from under (its connector hanging from the shelf) and the compressor's wires up
     through a grommet in it; the service panel wraps round the shelf's curve like a U (flat along the side, round the corner, back along
     the unit's back). Tags keep out from under the tool rail (#bTools).
     v137: the controls up close (OCTL, outCtlSVG). Once the service panel has slid off (or from "Up close" while the contactor, the
     capacitor or the wiring is picked) the drawing goes in close and straight on to the control plate: an elevation in the plate's own
     inches, the cabinet round the opening, the shelf with the whip and the grommets. The contactor is a single-pole definite-purpose one,
     drawn from the user's photos: its zinc plate, the black body, the line (L1, L2) at the bottom up from the whip and the load (T1, T2)
     at the top, each a saddle clamp under a combination screw with two quick-connect tabs; the cover over the switched pole, the shunt
     down the right; the coil's two terminals one out each side. The 24 V: the thermostat's Y nutted to the pressure switches' lead, down
     through the shelf to the switches and back up to the coil's left terminal (in series), its common to the right one. The capacitor's
     can, label and three terminals. "How it works" (CDEMO, ocStory) plays one cycle, all CSS, a card at a time: the 24 V through the
     switches, the cover going clear on the bridge with a contact at each end, the bridge pulled in, a cut-away of the contactor beside it
     (cut in half from the side: the coil on its iron core, the armature, the actuator and the bridge, the fixed contacts, the springs;
     placed where there's room, .ocins), the 240 V through, the capacitor's push, the call ending. What's marked changes the story (a
     burnt coil, ants, pitted or welded contacts, chatter, a weak capacitor). Reduced motion: one frame, held. Pinch works in close.
     v138: the 24 V wired the way it's really done (from the user, a tech). The furnace's 18/3 (18 gauge, three wires, a brown jacket)
     comes out with the lines, its slack in a neat coil outside the unit a third of the way before it goes in (the 3D view, owir), and up
     through its grommet in the bottom of the control box. In close (outCtlSVG) its jacket is cut back on the shelf: the white nutted to
     the unit's black common, up to the coil's left terminal; the red nutted to the yellow lead with the brown stripe, which runs into the
     compressor's hole to the pressure switches and comes back out up to the coil's right terminal (the switches in series with the coil);
     the green left in the jacket, a spare. The 24 V flows follow the same path; the signs read "from the furnace · 24 V" and "pressure
     switches ↑" (the disconnect's sign ends short of the 18/3's grommet). In 3D, with the panel off, the same: the 18/3 up through its
     grommet (where the run outside comes in: v140, at the far end of the shelf from the whip), its two wire nuts, the yellow lead to the
     compressor's grommet and out again up to the coil's near spade, the black common up behind the contactor to its far spade (the
     coil's spades now one out each side; the common and the far spade drawn before the contactor, so it hides them).
     v139: in close, the signs where the wires go off are links (data-ogo, .ocsign.link): "pressure switches ›" leaves the controls for
     the switches where they are (the corner cut away, both of them in view and named: either one picked frames and names both), "to the
     compressor ›", "to the fan motor ›" and "from the disconnect ›" for theirs (octlGo); Enter works on them too. And the whole unit
     running: while How it works plays (or holds its end), "The whole unit ›" shows the same cycle from outside the box (OCTL.whole,
     ouStory, ouWhole; outBigSVG's o.whole): the service panel off and the corner cut away at once, the unit in view with room for its air,
     its own cards in turn (the compressor and the fan starting, the hot gas pumped into the coil, the coil giving off the heat as the gas
     turns to liquid, the liquid back to the house and the cool gas back), the tags saying what each is doing (running, humming, tripped
     off, off; the contactor closed or open). While the contactor holds (svg.urun) the fan spins up and turns (coasting down when it
     stops), the air moves in through the coil and out the top, the compressor buzzes, the refrigerant moves in its lines, down the coil's
     header and row by row through the coil (.ocoilf: hot at the top, liquid at the bottom), each line named (hot gas, warm liquid, cool
     gas); what's marked changes it (a weak capacitor: the compressor humming then tripping, the fan slow, nothing moving in the lines;
     ants: it sputters; a burnt coil: nothing; welded contacts: it runs on). Drawn again only as the contactor closes, the unit starts,
     trips and stops (CDEMO.wt); "‹ The controls" goes back in close, on the same cycle. On a phone its buttons go up top, like the
     controls'. Reduced motion: one frame, running, one card. The close-up's signs keep clear of each other on a small drawing.
     v140: from the user. The furnace's 18/3 runs along the line set to the unit and its slack is coiled like a spring (wound round a
     screwdriver and let out), standing against the unit's side just past the service valves: tight turns up from the bottom, a loose one
     at the top, then over to the service panel's bottom lip and straight up through its own hole there, a black snap bushing in it, at
     the far end of the lip from the whip, never pinched under the panel (w24: drawn after everything else outside the unit, so the valves
     don't cover it; each turn's far half first, its near half over it; the bit up into the lip behind the panel's side, owc). Inside,
     the jacket comes up through the shelf at that end, its splices beside it (in the 3D box and in close; in close a little nearer the
     middle on a narrow screen so the signs don't cover the splices, and the pressure switches' sign goes up before the furnace's so
     they stack instead of overlapping). The filter drier the way they come from the supply house (drierS): a black
     steel shell, its ends swaged down round onto copper stubs with a dark collar where each goes in, a weld bead round its middle, its
     flow arrow printed on it in white; the same for the one built into the unit (drawn once the refrigerant's flows are on, so its shell
     hides the liquid line's flow through it) and the others' on the liquid line outside; frost, rust and a leak still show on it.
     v141: from the user (a photo of a real one). The contactor's pole is open in front, as on the real ones: the brass bridge with a
     copper contact at each end and the black actuator across its middle, the fixed contacts' straps and their screws above and below,
     in close (no cover over it any more, so nothing to clear while it plays) and on the carrier's front in 3D (moving in with the
     actuator, .oplng; the shunt in its channel beside it). "Contacts pitted or burnt" shows on the picture: the contacts black and
     cratered with a bead of melted copper, soot round them on the bridge and the straps, the fixed contacts charred, spatter in the
     hollow, scorch on the decks, the pole's straps and saddle clamps out to T1 and L1 heat-tinted; charred in the cut-away too while it
     plays; in 3D the contacts black in soot and the pole's terminals darkened.
     v142: from the user. Bad contacts hurt the unit two ways, each its own chip: "Contacts pitted (voltage drop)" (was "pitted or
     burnt") and "Contacts burnt open" (new, 'open'). Pitted: they close, but lose some of the 240 volts across themselves as heat, so
     the motors are starved: in close the contacts glow hot and arc, a "voltage drop" sign beside them, thinner power past them, the fan
     "running slow", the compressor "running hot" and then "tripped off" on its overload (E.trip 10.2); the cards tell it (the motors
     starved, the trip, the meter across the pole reading volts); the whole unit runs starved (.ulow: the fan slow, the compressor
     laboring, the refrigerant crawling) until the compressor trips (.utrip). Burnt open: it pulls in, but the contacts are eaten away and
     nothing gets through: "no contact", power only up to the contacts, no arcs, the compressor and the fan "off", one leg still live
     through the shunt; the whole unit pulled in (.uin) with nothing running; the contacts drawn as black craters with the bare metal in
     them. In the whole unit the motors' tags go amber (no " · attention", ns) while what's marked keeps them from running right. While
     the air runs, each unit's group carries its contactor's state (.kdead: its coil or contacts burnt open; .klow: pitted; .ksput: ants).
     In close the fan's status sits over the compressor's, so a long one doesn't run into the fan's link sign. And a fix: the default
     outdoor record (S_INIT.bOut) has the compressor and the sides (comp, side) that outClean fills in on load, so a new system saved and
     opened again is byte for byte what was saved (it wasn't since those two were added).
     v143: from the user: How it works run from the service panel, then out to the whole unit: the fan started, then stopped. The fan's
     spin-up (ofspinup, held at a full turn) and the steady spin after it (ofspin) turn the same thing, and ofspin had no start of its
     own, so it went from where the spin-up held (360°) to 360°: no motion until the next drawing. ofspin starts at 0° now, so the fan
     keeps turning through the run (and slow, for pitted contacts or a weak capacitor) until the thermostat is satisfied, then coasts.
     v144: from the user: the app explains a system well to someone curious, but a customer who doesn't care how it works needs something
     simpler. The customer walkthrough (WK, wkList / wkFind and the WKT words; the page at a glance #bWk, a finding's card #bWkCard):
     switching to Client opens a page at a glance (how many things need attention and how soon: fix now, soon, keep an eye on,
     recommended; the outdoor unit and the system drawn in two tiles with a numbered pin on each finding; a card per finding), and Walk me
     through it goes one finding per screen: the drawing closed in on the part (the controls up close for the contactor, the capacitor and
     the wiring), and beside it (under it on a phone or an upright tablet) what we found, what it means for you and what we'll do in plain
     words, As found / Fixed (Our Design, the same part put right), See why (the cycle up close), Next. A tap on another finding's part
     goes to its card; on a part with nothing wrong, out to explore it; on nothing, nothing. Esc: back to the page, then out to explore;
     the caption's "N issues found" brings the page back. Show this part to the client on a flagged part goes straight to its finding.
     The air rests while the page covers the drawing. The tiles are the same drawings (outBigSVG with a new frame, otile; bDrawSVG), drawn
     with their own ids and with each drawing function's record of its last view put back. And two fixes: the Diagnose screen's
     capacitor check never showed its result (its render had the same name as the caption's, renderCap, in the same scope, so the
     caption's won: it's renderCapTest now); and a view animation's first frame could land before its start time and run the zoom
     backwards past zero for a frame (a negative viewBox): the progress is held at 0 to 1.
     v145: from the user: the app is the tech's first: his notes (what he marks on a visit) are his alone, and he builds an option sheet for
     the customer from them. The option sheet (S.bOpt, one per system: {o:[{id,t:'eco'|'mid'|'prem',n,it:[line]}],lp}; a line is {id,k,n,p,
     sel,sub,kind:'fix'|'add',w,t1,t2,t3}): in Tech Mode the Options button (#bOptB, its count #bOptC; at the top right beside undo and redo, so the systems row and the switch
     keep v144's room) opens the sheet (buildSel 'opt',
     optPanel): his notes, the most urgent first, each with + Option; the tiers economy, mid-range and premium, as many options in each as
     he likes; each option a list of line items with his prices (typed, for now) and a total: a repair from one of his notes (optFromNote:
     the walkthrough's plain words for it, his own typed note left out), an add-on or replacement from the list (OPT_ADD), or his own; every
     line's words (where it goes, what it does, how it helps; for a repair where it is, what we found, what it means, what we'll do) are
     his to change (a line's name wraps in its box). Each action is its own undo step (optDo, AppCore.named); typing runs together as "Option sheet". The sheet is Your
     System's: opened from Our Design it goes back to Your System first, and Our Design coming up closes it. Client Presentation View opens
     on "Your options" (#bWk: the tiers side by side, under each other on a phone; an option's total, its lines with their prices unless he
     turned those off); a tap on a line puts it on its own screen (#bWkCard), the drawing closed in on its part, Now / With it (As found /
     Fixed for a repair) showing Our Design, See it work for the parts in the control box, Next within the option, Back to your options.
     With no options yet, Client is the drawing to explore as before; exploring with options, the caption's "Your options" brings them
     back. Tech Mode goes back to where he was (the sheet, if he showed from there). The v144 page at a glance and its tiles are gone. And
     fixes: the stage never scrolls (overflow:clip, and a guard: a field focused in its sheet on a phone scrolled the drawing up under the
     top bar); a finding's labels keep their capitals past the first letter (low µF, no GFCI).
     v146: from the user: the pan float switch can be marked missing (COMP.panswitch k 'ma': Installed / Needs attention / Missing; drawn
     faint where it belongs, flagged; its words, a recommendation while the pan's emergency drain is in, soon without it; "Add a pan
     float switch" on the option sheet; Our Design puts it in). And the drain fitting on the pan is in the middle of the pan's side, where
     it goes (the attic pan and the closet pan), not by the corner.
     v147: from the user: an animation of how a hard start kit helps, and options built up from one another. The hard start kit (drawn from
     the user's photos: the tall black start capacitor with its warning label and bleed resistor, and beside it the relay flat against the
     plate, face on, its mounting ear and screw up top, as in the user's photo; red and yellow leads to the run capacitor's HERM and C) shows in the controls up close while the compressor is started with one: "Start the compressor: Without a
     hard start kit / With one" (data-hsdemo; on the capacitor's sheet, its caption, and the hard start line's screen, where it takes the place
     of See it work). It's the How it works cycle with its own story (hsStory; CDEMO.hs): without, the compressor stalls, humming at
     locked-rotor amps, and trips off on its overload (the whole unit: .uhard); with, the kit kicks in for a split second and its relay takes
     it back out, and the compressor runs (the signs give the amps, hsAmps, from the tonnage). On a phone the line's card steps down while a
     demo plays (.wkdemo), its demo buttons at its top. The option sheet: + Add a mid-range (or premium) option offers to start it from an
     option already made, its lines copied in (optBases, optCopyTo), and an open economy or mid-range option has Build a mid-range (premium)
     option from this; the copy is its own after that.
     v148: from the user: the hard start kit is a part of its own (COMP.ohs, bOut.hs: none / yes / rec), its row under Inside the unit
     right after the capacitor's, like the surge protector's: None / Installed / Recommend one, and the demo moves into its row (and its
     caption) from the capacitor's. Installed, it's drawn in the control box, up close (still, but for With one; gone while Without one
     plays) and with the panel off (where it is up close: beside the capacitor, behind it from outside); recommended, a dashed outline where
     it goes, its words for the customer (a recommendation), in his notes for + Option ("Hard start kit"), and Our Design puts it in.
     Picked from its row it goes straight up close (it sits behind the capacitor from outside). One of the box's parts up close (OCTL_P);
     the list's Hard start kit closes in on it. And the surge protector's details say Installed only when it is.
     v149: from the user: photos of what he finds (a bulged capacitor, a pitted contactor) to show the customer, kept a month and then
     deleted on their own, never more than 1,000 (the oldest go first). In Your System, a part's row (Tech) has Photos · the customer sees
     these: Add a photo (camera or library, up to 12 at once); the customer sees them under that part's caption and on its walkthrough card
     (phShow), and a tap opens one full screen (phOpen: back and forth, Save a copy, Delete on a second tap). Each is shrunk on the device
     first (phShrink: 2048 px JPEG at 0.82, about 1 MB, and a 400 px preview), which also leaves the camera's location behind. The pictures
     go in the artifact's asset store, the list in its db (collection 'photos', a document per photo: a, t, at, h, u, sel, sub, w, hh, b),
     mirrored on the device (runout-photos); one taken with no signal waits on the device (IndexedDB runout-photos) and goes up when there
     is (phPump; backs off when it can't; the note under them says why one waits: No signal, Not sent yet, or reload the page when the
     store says he's signed out; the picker's input hears its own change too, so a redraw while the camera is up can't lose a photo).
     Deletions wait in a line on the device (runout-photos-del) till they go; one that fails goes to the back, so it never holds up the
     rest, and one that never can is let go. Each house has its own id (S.hid) and each system its own (bUid, a per-system key; an older
     save gets both on opening, before the history starts), so a photo shows on its own house and system only, and stays with its system
     when another is removed (Manage photos then lists a removed system's as such; Undo puts it back). Start a new house gives a new house
     id; so do Reset layout and a sample on a house of one system (taken as the next house), while on a house of more than one they start
     that system over and the photos stay; Manage photos (from the note under them) shows how many, the space used, and photos from
     earlier houses to delete. The sweep (phSweep: after the first live list, then every 6 hours) deletes photos older than 30 days, the
     oldest beyond 1,000, and pictures nothing points to (JPEGs only, 2 days old, so a manual is never touched). Under the 1,000 rule, a
     safety net (phRoom, on each add and sweep): the photos never take more of the store than what's left after everything else in it
     (the manuals) and 50 MB to spare (PH_SPARE); past that the oldest go first too; when even that couldn't make room, nothing goes.
     While a photo (or Manage photos) is up the keys are its own (Escape, the arrows; ⌘Z never undoes the house underneath). This session
     keeps its own full-size copies for the newest two dozen only (the rest show from the store), and the live list is started again if
     the platform's bridge drops it. Nothing about photos is in
     the saved state or the history; in a view without the asset store the photo boxes don't show.
     v150: from the user: a way to delete the photos he uploads, by hand. In his row (Tech Mode) and in Manage photos each photo has a ✕ on
     its corner (phThumb's third argument; never on the customer's): a tap arms it, the photo red with Delete? over all of it, a second tap
     deletes it for good (phDrop), and left alone it lets go in 4 s (phArm); a keyboard's two Enters work, the button keeping the focus
     through the redraw. Manage photos: Delete these on each of this house's parts too, not only each earlier house, its groups known by
     what they are (a part of this house, an earlier house's id: PH.mg), so the list changing between the two taps can't turn one group's
     Delete into another's; and Delete all photos at the bottom (Tap again: delete all N photos for good). The viewer's Delete stays.
     v151: from the user: the capacitor more modern; its size on it, put in by him; his meter's readings and how far off each reads, in
     percent, against its tolerance (±5, ±6 or ±10%), out of tolerance standing out to the customer. Its record (OUT_DEF, outClean): cH, cF
     (HERM and FAN µF, '' when not in: FAN blank is a single capacitor), cTol, cV (370/440), rH, rF (the readings, '' when not read; 0 is a
     reading), cAuto (the marks the readings put there; S's own default bOut carries them all, so a house saved and opened again reads back
     the same). capEval: each side with a size and a reading, how far off (%), past ±tol or not.
     The row (capIn): its size (typing "45/5" in HERM fills both), tolerance and voltage chips, the readings (C – HERM, C – FAN), and each
     side's result as it's typed (capSet: no redraw of the panel till the focus leaves the fields, so the keyboard stays up from one to the
     next; a FAN size shows its reading's field there and then); capSync marks it Needs attention · Tests weak (or the new Tests high) past
     its tolerance and takes back only what it put there when the readings come back in or are cleared; the row's summary leads with its
     size. Drawn (up close): a bright aluminum can, its rolled seam and groove, strapped low; its white label with a dark band across the top
     (DUAL RUN / RUN CAPACITOR) and a red rule, its size printed big with its tolerance and voltage under it (blank print till it's in); a
     black molded cover with the three terminals on their bosses; and, once read, a card under it (the size, each side's reading and how
     far off, red past its tolerance; left off when too small to read). The whole unit: the same can (isoCyl's band option for the label's
     bands and the strap), its tag "capacitor · HERM 13% low" in red, "tests good", or its size. The customer: under the caption (and on
     its walkthrough card), the test block: each side's reading against its size, the percent, a bar with the allowed band and the reading's
     mark, Out of tolerance in red; the walkthrough's story says the numbers. Our Design: a new capacitor, its size kept, no readings.
     v152: from the user: show what passing on a recommendation can cost the customer, cleverly, starting with the surge: where the unit
     gets damaged, red minus amounts on the parts that can fail. His price list (COSTS: what each part costs them to replace, parts and
     labor, and what the fixes cost; typical 2026 prices till he puts his own in, under the surge's and the kit's buttons; kept on the device
     in runout-costs, not the house: no undo). riskOf: what a recommendation guards, by the unit (a surge: the compressor and the fan motor,
     the contactor and the capacitor where it has them, a heat pump's defrost board, a variable-speed unit's inverter board; hard starts and
     a failing contactor: the compressor; a failing capacitor: the compressor and the fan motor). The surge without one: each part it takes
     out tagged with what it costs ("compressor: burned out −$2,400"; the tag's cost, ocost), coming in one after another (SD_STEP apart,
     --od) as the card's repair bill counts up to the total (each running total showing till the next: osstep); the card names this unit's
     parts. With one: Repair bill $0, saved up to the total. The customer's caption and walkthrough card (riskFor): IF A SURGE HITS WITHOUT
     ONE (or IF IT KEEPS STARTING HARD, IF IT ISN'T REPLACED): each part, minus its price, up to the total, and the fix's price (his on the
     options sheet if he's put one in, else his list's), on the surge protector till a working one's in, a hard start kit he recommends, a
     capacitor or contactor needing attention; never on Our Design. The hard start kit's story ends on the compressor's price.
     v153: from the user: the purifier and the outdoor coil cleaning get animations too, and the options page made to look like today's
     option sheets. The sheet (wkGlance), from modern good / better / best sheets and pricing tables: each option its own card side by side
     (its tier's color along its top), its name and its total big, then a checklist of every line any option has, its own checked and the
     rest muted with a dash, on the same row across every card (the cards a subgrid of the sheet's rows) in the order they first come; the
     tech's pick (bOpt.rec: "Mark as our pick" on an option in Tech Mode, one step to undo; it goes with its option) ringed in the accent
     with its ribbon, a star on its lines' screens; the cards wrap on a narrow screen; on a phone they stack and what an option leaves out
     is one line. The coil (SDEMO's other two kinds, dirty and clean: "See the coil at work" on the outdoor unit's row, its caption when
     the coil's marked dirty or a cleaning's on the sheet, and a coil cleaning's line): the unit running; dirty: the coil drawn dirty
     whatever's marked (dirt caked on, in strips), the heat glowing through the cabinet and shimmering off the top, a pressure gauge (no
     numbers) in the red, tagged with what it costs as the card's bill counts (the compressor at his price; the power: up to 30% more, the
     DOE's figure); cleaned: a spray wand down the front and then the side, each strip of dirt rinsing off as it passes, the fins glinting,
     the gauge back to normal, a green check, $0 saved up to the compressor's price. Its block on the customer's card (riskFor: IF THE COIL
     ISN'T CLEANED: the compressor, and up to 30% more on the power bill; a coil cleaning at his price, ccl in his list). The purifier
     (PDEMO: "See the air" on the plenum's sheet, its caption when a purifier's on the sheet, and a purifier's line): the supply plenum up
     close and cut open, over the drawing (#bPur; the drawing's own controls step away): the blower in the furnace or air handler, the coil
     as this one is (A, N or slab) and its pan, the plenum with this system's collars (on top, on the end cap, its sides' as openings in the
     far wall) and the ducts to the house; mold spores, germs, odors and dust riding the air along their ways (SMIL motion, picked up where
     it was when it's drawn again); without one: mold coming up on the coil and everything getting to the house; with one: a generic
     in-duct unit on the plenum right after the coil, its light, most of what passes treated in a flash (a few get by: it cuts them down)
     and the coil kept clean. Laid out along the air: across on a horizontal system, up on an upflow, down on a downflow, the words always
     upright. No dollar amounts on it: what it buys is the air.
     v154: from the user: mold inside the plenum too, in the purifier's animation and its words. Without one, colonies come up on the
     plenum's top and bottom, its far wall, round its collars and in its corners (a soft halo, darker spots in it), thickest right after
     the coil where the air is coldest and wettest, each in turn on down the plenum, and spores come off them into the air to the house;
     the tag says the coil and the plenum; the cards say why (the coil pulls the water out, so it and the plenum after it stay cool and
     damp) and that it grows in both. With one: both kept clean. A purifier's line says it helps keep mold off the coil and out of the
     plenum (an older line still in the old words gets the new ones; his own words stay his).

     v155: from the user: a cut-out opening on the supply plenum, to show the customer where the microbial growth is, and, tapping the
     plenum, the choice of what condition it's in. Its condition (bPlenC, one system's; plenCondRow, at the top of its sheet and open the
     first time): Good or Needs attention, what's wrong (microbial growth, dust and debris, water or wet board, sweating outside, seams or
     tape coming loose, leaking at the collars, crushed or torn board; tap any that apply) and, with growth, where it's growing (right after
     the coil, the bottom, the side walls, up top, around the collars, the end cap, all over; standing up: above the coil, the walls, the
     top) and how much (light, moderate, heavy); Good clears them; one step to undo each. The cut (plenCut): an inspection opening in a face
     you can see (the near side first, then the end you can see, then the top: the biggest patch clear of the collars, near where the growth
     is); through it the inside as the eye meets it (the view runs down and back: the far wall, the floor, the left end; the coil's fins
     where the plenum's built onto it; the far collars' openings), the growth where he marked it (colonies: a soft fuzz, darker spots,
     specks; heavy runs together; on the walls, up top or around the collars it fringes the cut's own edges too, on the board's inside),
     the dust, the water, the board's cut edges (foil, fiberglass, the black mat); outside, sweating (beads, drips) and a seam's tape
     peeling. Look inside (PLOOK: on its sheet, its caption and its line's card): closes in on the box (in Client Presentation View its
     spotlight frames the box itself), fades the ducts on it and names the spots; in Our Design, the same cut, clean. The customer's words
     (plenStory): microbial growth, said as growth like mold or mildew, how much of it and where; its option's name from what's most
     pressing (a new plenum, or a light spotting cleaned and treated).
     v156: from the user: Client Presentation View tidied up for the customer, nothing of Tech Mode left in it. Gone while presenting:
     the app's name and version, the Tech Mode / Client Presentation View switch, the zoom buttons (a pinch zooms), and on the system
     drawing every tech label (sizes, R-values, part names like TXV or P-trap, heights, the air flow arrow) and the dashed outlines. What
     the customer sees instead: the big parts named in plain words (Return duct, Air filter, Furnace, Cooling coil, Supply plenum) while
     nothing is pulled up; each thing found a numbered pin on the part (red missing, amber needs attention; its number is the caption's
     "Issue 1 of 3" and the list's; tapped, it opens that one); a duct named only when its room is short of air (Weak, Starved,
     Disconnected), the return only when it's too small, working hard or pulling attic air. Every name the customer reads is theirs
     (custName: the walkthrough's short names, so Cooling coil, not Evaporator; Drain trap, not P-trap; Duct to a room, not Supply duct
     6 · 7"): the caption's title, the spotlight's name, the list. The caption's Details tell what we found, what it means and what we'll
     do in the walkthrough's words (wkFind), never the tech's description of a part; a code item says it's required by building code,
     without the section number; with nothing at all to tell, no Details button. The ◎ list is the customer's (Take a closer look): what we
     found, numbered like the pins, then the system's main parts, no assemblies' pieces, no duct sizes, nothing to mark. The way back
     to Tech Mode is the small round button in the corner: a finger holds it (a ring fills, about half a second) so a stray tap can't drop
     the screen into Tech Mode, a short tap says to hold it; a click with the trackpad or a mouse, the keyboard, or Esc ends it at once.
     The supply plenum is the Supply plenum to the customer everywhere now (it was the Supply box on the walkthrough's cards).
     v157: from the user: the capacitor check tests it under load and tells its condition on its own. On the capacitor's sheet, How you
     tested it: Meter · power off (what the meter reads, as before) or Running · amps & volts: the amps on the start wire alone (HERM, and
     FAN on a dual one; never C, it carries both windings) and the volts across the capacitor (C to HERM, C to FAN) while it runs. The µF
     is worked out as amps × 2652 ÷ volts (2652 = 10⁶ ÷ (2π × 60 Hz), the capacitor's reactance at 60 cycles; HVAC School, ACHR News),
     shown with its sum, and stands where a meter's reading would: past its tolerance marks it Needs attention · Tests weak or Tests high,
     as v151's readings do. New: volts across it above its voltage rating (a "not to exceed" rating) mark it Over its voltage rating (it
     needs a 440 V capacitor). Each mark is taken back when the numbers come back in. Running, the tech also sees: a high reading usually
     means the clamp caught more than the start wire; only just past a tolerance under 10%, check it on the meter, power off, before
     quoting it (amps and volts each carry a little meter error); a small current (under 2 A) read to a tenth can be several percent off by
     rounding alone. The customer's card says it was measured running and, when they're over, the volts against its rating (and, presenting, no
     HERM or FAN on it or on its tag); the walkthrough's words say so too, and Our Design puts in a 440 V one. The size fields' examples (45, 5) were easy to take for a size
     already in: they're dashes now, like the readings'.
     v158: from the user: in Client Presentation View the animation shows what every finding does to the system as it runs, so the
     customer sees how it runs as found against how it runs right. On the system drawing, Your System, each finding (at its numbered
     pin) does its harm with the air: water spilling out of a pan with no trap or a backed-up drain, dripping onto the ceiling with no pan
     under the coil, beading on a cold bare line; cooled air leaking out of the joints or pouring into the attic from a duct off its box;
     exhaust out of the flue; gas at an old connector; dirt riding into the gas valve; sparks at a damaged thermostat wire; frost on a
     coil that isn't fed right; attic heat soaking through thin insulation or trapped under the roof; the air choked at a clogged
     filter, a pinched duct or a starved return; and spores (growth in the plenum) or dust (dust in it, or no filter) carried in the air
     itself down every duct to the rooms. A missing safety (the float switches, the pan switch, the gas shut-off, the disconnect) is a ring:
     nothing to watch run, only what's not there. A part marked with only the tech's note takes its effect from his words (dirty, frozen,
     leaking, burnt, noisy ...), or a ring. They're drawn with the air on its canvas (fxPaint), so the drawing never repaints for them;
     with a finding pulled up, its own is lifted with the spotlight and the rest step back; paused, they rest with the air; reduced
     motion, one still frame. On the outdoor unit, presenting (ofxSVG, in its drawing under the tags): heat off a dirty coil, a slow fan
     or a unit hemmed in; a motor or compressor humming against a weak capacitor; sparks at pitted contacts, burnt or bare wiring; refrigerant
     seeping from open ports; a bare cold line sweating; a ring for the rest. The caption says what's being watched ("As it runs: ..."),
     and with nothing pulled up the key says each numbered problem shows what it does and that Our Design shows it running right: flipped
     to Our Design every one is put right, so nothing is drawn and the air runs as it should (the wave down every duct, as before). How
     it works and the whole unit running keep their own stories.
     v159: from the user, a picture (an outdoor unit drawn flat, alarm marks flaring round it, a red glow behind it) to take as
     inspiration, and the unit to look like the one in it. The cabinet: each side a framed grille over the coil (bars up and down about an
     inch apart, rails across every few inches, the coil's fins upright behind every opening), the corner posts louvered (slats all the
     way up), a plain blue badge with its corners rounded and no name on it, the top as light as the sides on the plain gray finish (a
     brand keeps its own paint), a round collar standing up round the fan opening with the wire guard on its rim rising only a little to
     the crown, three broad dark blades on a light hub, and the concrete pad cast with its top edge beveled. Presenting it as found (Your
     System, nothing picked), the unit calls for attention: a glow behind it that pulses, red when something on it needs fixing now,
     amber when something needs fixing soon (nothing for what's only to keep an eye on, or a recommendation); strokes flaring off its top
     corners and zigzags at its sides; and, red, now and then it shudders. Our Design is calm. The wire grille sides stay as they were.
     v160: from the user. Looking at the whole unit, the customer still didn't see what a weak capacitor, no hard start kit or a noisy
     contactor does to it: the whole unit's cycle only knew a bulged or leaking capacitor and pitted contacts on their own, so a capacitor
     that tested weak, a chattering contactor or a recommended kit played a cycle that ran fine. Now it's told from everything marked on the
     unit at once (ouCase): how it starts (the hard start kit's push; stalled a second or two at locked-rotor amps first, for a weak
     capacitor or no kit where one's recommended; can't get turning and trips, for a dead capacitor or a compressor that hums; the
     breaker tripping, for one shorted to ground), what makes it run hot and pull high amps (a weak or wrong-size capacitor, pitted or
     chattering contacts, a dirty coil, a slow or stopped fan), and when it trips. Its cards tell each part as it happens and, at the end,
     what the fixes cost against a compressor (ouStoryC). Gauges beside it show it (How it's running: the amps it pulls, the compressor's
     heat, the lights in the house dimming, the volts at the motors), the compressor glows as it heats, sparks fly at the contactor, a ring
     as it trips. Presenting, Watch it run (on the whole unit, nothing picked) goes straight to it, and switching to Our Design plays it
     again, put right; ‹ The unit goes back. A capacitor that tests weak also reads weak up close.
     v161: from the user. On the animations, the amps it pulls as it starts matched to the LRA on the condenser's nameplate, and what a
     hard start kit changes; and, as he explains it, a picture of their nameplate, a picture of the starting (inrush) amps he recorded and
     a small animation of the before and after, the bad of not having one and the good of having one. The nameplate's RLA and LRA (read off
     the label with the rest of it, or typed in) and the inrush he measured (S.rla, S.lra, S.inrush; LRA and inrush on Diagnose too) are the
     numbers the cycles tell now (hsAmps; its size's until they're in), and the power gauge marks its LRA. Starting amps (#ampView, from
     the hard start kit's caption and line card, beside Up close, and its row) shows them to the customer: (1) the nameplate's photo with
     its LRA and RLA, (2) the meter's photo with what it read against that LRA, (3) the same start without a kit and with one, its amps
     drawn in against the LRA as it happens, with the lights, the compressor and the heat in its windings, and what each means and costs.
     A label read off an outdoor unit keeps its photo as the nameplate's (out|oplate; the meter's is out|oinrush). Kept to what a kit
     does (HVAC School, Nu-Calgon): the same jolt or a little more, over in a fraction of the time.
     v162: from the user. Easily show the customer an actual picture of their system, above all during the animations. Their photo of
     the part in focus (the part picked, a line's on its card, or with nothing picked the unit the view shows) sits over the drawing,
     picture in picture (#bPip): the newest, ‹ › through the rest, a tap opens it full; dragged it settles in the nearest corner, – makes
     it a small tab. It stays up through Up close, How it works, the whole unit running (where it follows the cards to the part each
     tells of: ouStoryC tags them) and the demos, clear of the screen's controls, the caption and the cards. Your System only. And a
     camera on the drawing's tools (tech mode, #bCam) takes one and files it under that part.
     v163: from the user. In close on the controls, the wires seen coming in from the bottom: the frame reaches lower, and under the shelf
     the whip (the high voltage, 240 V from the disconnect) comes straight up from the bottom of the view into its connector (sealing nut
     and hex body under the shelf), a stretch of its jacket cut away to show the black, white and green inside, and the furnace's 18/3
     (the low voltage, 24 V) comes up into its grommet; each with a two-line sign beside it (High voltage · 240 V / from the disconnect ›;
     Low voltage · 24 V / from the furnace), and How it works's 240 V and 24 V flow up them from the bottom. While it plays, on a
     wide screen the story card sits down at the left, clear of them (centred as before where there isn't room). The photo inset keeps
     clear of their signs (at a bottom corner it narrows to fit beside them), and is placed again once the close-up has zoomed in.
     v164: from the user's photos of a real Lennox system (two condensers, the disconnect, a horizontal SL280 furnace in the attic). The
     outdoor unit's louvered sides are real louvers now (they were v159's bars): a plain band top and bottom, the louvers in columns about
     4½" wide with a flat rib between, short slats straight across about every ¾", each a lit lip over a dark opening with the coil behind;
     the corner posts plain and rounded (no slats). The fan guard is black-coated wire with its rings about every ⅝", the plate at its
     crown painted like the top. A Lennox 80% furnace's doors carry a field of small punched rectangular holes each (o.brand), in place of
     the slot grilles the other brands keep.
     Then, from the user: Lennox's colors and its oval. A new finish, Lennox gray (lgray, Lennox's own from now on: a saved Lennox still on
     dark beige moves to it, brandFinV 5): the outdoor unit a warm medium gray with its top the same as its sides, the furnace a lighter
     gray, as the photos show them. On a Lennox the outdoor unit's badge is the oval (white, a red ring, the name in red italic capitals),
     and the furnace's dark plate carries the same oval; the other brands keep the plain badge and the plate with their name.
     And from the user, a tech: a Lennox furnace has no green status light window on its blower door, so it isn't drawn on one.
     Then, from the user: every brand redrawn from its maker's own product photos (Lennox, Carrier, Trane, Goodman, Amana, Ruud): colors
     (brandFinV 6), outdoor sides (OSTY), fan guard, badge (brandBadge), furnace doors and air handler panels.
     v165: from the user (an iPad): parts and label plates turned black under a finger or a pinch. The picture read its styles from <style>
     only, and the styles live in css/app.css now: it reads every stylesheet the page can (picSheets), and a picture made without the
     page's styles is never used. The offline cache fetches its files fresh when it updates (GitHub Pages lets a browser reuse a file
     for 10 minutes, which put the old app.js under the new version's name).
     v166: from the user: the Equipment screen's lookup finds free installer manuals. MAN_LIB holds 299 of them (Lennox, Carrier, Trane /
     American Standard, Goodman / Amana, Ruud), each link opened and checked to be a PDF with no login; manLibFor matches what was typed
     to their families and the lookup lists the best eight, each with a button that opens it on the maker's or distributor's site.
     v167: from the user, a premium look and feel (picked from three tries): the dark look is a gauge cluster (slate panels a tone
     apart with no outlines, key numbers in big condensed numerals with their labels small under them, choices in a dark track with the
     picked one raised and lit yellow, warnings as lamps, 20 / 14 / 12px corners, yellow only for what's picked and the main action;
     css Gauge cluster). The light look is unchanged. Both get the feel: presses that answer at once,
     sections that ease open and shut in place, and values carried to another screen ringed where they land (Feel, at the end).
     v168: from the user, manuals kept on the iPad and searchable offline (Manuals on this iPad, near the end). A PDF added from Files is
     saved in the browser's own storage (never the public repo) and read for search at once: each page's text, and a scanned page's
     words read on the iPad by Tesseract. The open manual gets a search box (this manual, or all of them) listing each match with its
     page and a snippet; a tap goes to the page with the word marked, and ‹ › step through. Related terms count as one word (the
     user's: airflow / CFM / blower speed, static / static pressure), plus groups the user adds. pdf.js and Tesseract ship in vendor/.
     v169: from the user, fault codes only from the manuals (Fault codes, at the end). Every code table in the free manuals was read two
     ways, from the PDF's text and from a picture of the page by a separate helper; js/codes.js holds each code, its page, its row's box
     and a hash of its words, never the words. The words and the row's picture come from the user's own copy on the iPad (matched by a
     fingerprint of its first pages). Typed codes are the lookup (prefix, exactly as typed); flashes only where the manual uses them. A
     manual added on the iPad is read for code tables there, its codes Auto-found until confirmed. Add to findings logs the code on the
     indoor unit's line (furnace, air handler, thermostat) or the condenser's.
   INVARIANTS (each has a test in the suite): the engine's output is identical to v105 · Tech ⇄ Client and Your System ⇄ Our Design leave
   the state, the history, every duct's length and airflow, the drawing's geometry and what's stored byte for byte unchanged · an idle app
   runs no loop task; a gesture sets one transform a frame and never rewrites the SVG; under a finger nothing is written, solved or
   recorded, and the lift saves once; a cancelled touch settles · the live view never drifts past the overscan (no edge of the box shows
   blank, zoomed in or out, mid-gesture or settled), and what is on screen is always the engine's own view · the picture is the drawing:
   mid-gesture it matches the live drawing released at the same offset pixel for pixel, in every state (picfid) · the air's health equals
   the duct's CFM ratio exactly, and on the canvas a choked path reads red and a healthy one green · every ID and data- attribute below is
   load-bearing for the code or the tests; keep them.
   ====================================================================================================================== */
