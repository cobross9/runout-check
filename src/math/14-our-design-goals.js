/* ==================== Our Design: the duct sizes the recommendation calls for ====================
   Our Design starts as the house with everything put right (fixHere, in AppCore) and then takes its sizes from the engine's own airflow math,
   the same math that colors every tag, so a design that passes here is one the drawing shows green:
   · the returns first: each flex return big enough for its share of the system's design airflow within the return sheet's limit (RETMAX), and
     another return when the biggest flex isn't enough; a return chase too small for what it carries gets a second return beside it, or a
     bigger chase when three returns already come back;
   · then the supply side, one standard size at a time: the room worst off steps up (with any tied with it), and everything is
     solved again after each step, because every duct shares the one blower, until every room gets what it wants (90 %, the usual ±10 %). A wye's trunk keeps
     up with its two branches (the common wye sizes). If the sizes run out with rooms still short, a run that floods its room comes down a
     size so its air goes where it's needed; the returns are checked again at the airflow the new ducts really move; and last, every duct
     the design made bigger gives back what it can spare, so each ends up the smallest size that does the job (never below what was found).
   When the filter, coil and return leave the ducts almost nothing (the static budget's own test), the filter goes to a 5" media cabinet
   first, as the budget advises. The lengths are this system's as drawn, measured once without disturbing the drawing on screen.
   Plain state changes: no drawing, no history. */
const DESIGN=Object.freeze({goal:0.9,tie:0.02,legMax:12,flood:1.3});// goal: within the usual ±10 % a balanced system is held to
const SIZE_GRP={top:'bTopS',near:'bNearS',far:'bFarS',end:'bEndS'},RET_SIZES=[10,12,14,16,18,20];
