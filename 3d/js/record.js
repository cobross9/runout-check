// The app's own numbers on a page without the app: reads the app's section files from src/, runs them in one sealed function and
// hands back its job record S and its own functions. So this page has no copy of any sum, and can never drift from the app.

/* THE ONE LIST of section files, in the order of src/order.txt. Only these 35 of the app's 241: they hold the record, the sums, the part
   names, the marks and the findings. The rest draw the screens, listen for fingers or store things, and none of that may run here.
   If a section is renamed or split in src/, this is the only place to change. (A file that is not found stops the page with its name;
   a function the list lacks shows up in the private numbers test, which asks the real app the same questions and compares.) */
export const SECTIONS = [
  'state/01-starting-values.js', 'state/02-saved-value-checks.js', 'state/03-plenum-condition.js', 'state/04-load-a-save.js', 'state/05-save.js',
  'math/01-runout-friction-and-fittings.js', 'build/01-picked-part-and-samples.js', 'math/02-static-budget.js',
  'math/03-cabinet-plenum-takeoffs.js', 'drawing-kit/02-round-pipe.js', 'math/04-duct-done-right.js', 'math/05-flex-outside-size.js',
  'parts/01-names-and-words.js', 'parts/02-ducts-as-found.js', 'math/06-return-chase-size.js', 'parts/03-duct-findings.js',
  'math/07-supply-airflow.js', 'math/08-return-airflow.js', 'math/09-wye-sizes.js', 'parts/04-part-status.js', 'attic/01-findings.js',
  'parts/05-findings-list.js', 'attic/02-records.js', 'math/10-attic-heat.js', 'customer/03-tap-to-explain.js', 'outdoor/01-parts-and-faults.js',
  'outdoor/02-record.js', 'outdoor/03-status-and-findings.js', 'outdoor/05-capacitor.js', 'customer/07-plenum-words.js',
  'build/12-codes-and-condition-row.js', 'equipment/04-brand-and-serial.js', 'build/25-several-systems.js', 'build/27-how-it-sits.js',
  'build/29-unit-names.js',
];

/* What the page may ask the app for: its own names, unchanged. */
const WANTED = `S S_INIT UNITKEYS BUILD_PRESETS BLAB ENUMS NUMR OUT_DEF OUT_EN loadSaved unitSnap unitLoad freshUnit unitName
  cabW DEPTH plenFit plenZ fitTxt takeoffs runCount flexOD DUCT_DEF ductRec ductCond ductPieces pieceOf ductTight ductBad hasWye
  closetRet vAttic chaseOn chaseDim atticRec atticView joistOf joistShow insR HEADRM INSUL JOISTS lowHead atticLoad
  ductLen ductFlows roomTarget retSize retPieces retFor buildBudget issues findingsText partList pstat cstat ostat canMiss
  PART ASM ASM_ORDER COMP METER asmComps selName unitWord mType outRec outDims outComps outIssues FINISHES finNow bDrawSVG`.split(/\s+/);

/* What the sections would otherwise find on a page. The drawing is only the place where the duct lengths are kept (bDrawSVG.len). */
const STAND_INS = `function bDrawSVG(){}bDrawSVG.len={};const isDarkUI=()=>false,reduceMotion=false,BO={on:false};let SHOW=false,VIEW='sys';\n`;

/* A page element that is not there: anything may be asked of it and nothing happens. */
const nothing = new Proxy(function () {}, {
  get: (_, k) => k === Symbol.toPrimitive ? () => '' : k === 'length' ? 0 : nothing, apply: () => nothing, set: () => true });

/** The app's numbers. base = the way from this page to the site's root. */
export async function loadApp(base = '../') {
  const texts = await Promise.all(SECTIONS.map(async (f) => {
    const r = await fetch(base + 'src/' + f, { cache: 'no-cache' }).catch(() => null);
    if (!r || !r.ok) throw new Error('could not read the app\'s own file src/' + f);
    return r.text();
  }));

  /* THE DEVICE'S STORAGE IS OUT OF REACH, in both directions: these names are the function's own, so the sections cannot see the browser's.
     localStorage is an empty object: the app finds no saved job in it, starts clean, and its save() fails quietly as it does when a
     device refuses storage. The timers do nothing either: nothing of the app runs on this page by itself. */
  const page = { getElementById: () => nothing, querySelector: () => nothing, querySelectorAll: () => [], createElement: () => nothing,
    body: nothing, documentElement: nothing, addEventListener() {} };
  const win = { addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
  const own = { document: page, window: win, self: win, globalThis: win, localStorage: {}, sessionStorage: {}, indexedDB: undefined,
    caches: undefined, navigator: {}, fetch: undefined, setTimeout: () => 0, setInterval: () => 0, requestAnimationFrame: () => 0 };
  const run = new Function(...Object.keys(own),
    STAND_INS + texts.join('\n') + `\nreturn{${WANTED.join()}};\n//# sourceURL=the-app's-own-sums.js`);
  const app = run.apply(win, Object.values(own));

  /** Every duct the app's sums need a length for. No length, and that is right: a closet's platform or return box, and a return chase that is
   *  butted up or joined with duct board (they are no ducts). A length typed in by hand (S.bLen) wins, so that duct needs none either. */
  app.ductsToMeasure = () => {
    const S = app.S, out = [];
    for (const t of app.takeoffs()) out.push(...((S.bWye || {})[t.id] ? [t.id, t.id + 'a', t.id + 'b'] : [t.id]));
    for (let i = 0; i < S.bRet; i++) if (!(i === 0 && (app.closetRet() || (app.chaseOn() && S.bChaseHook !== 'duct')))) out.push('g' + i);
    return out.filter((id) => !((S.bLen || {})[id] > 0));
  };
  const say = (id) => id[0] === 'g' ? `return duct ${+id.slice(1) + 1} (${id})` : `supply duct ${(app.pieceOf(id) || {}).n || '?'} (${id})`;

  /* THE GUARD. The app takes a duct without a length for 12 feet long and says nothing (src/math/07, ductLen): every airflow would be a
     little wrong and nobody would see it. So here the app reads the lengths through this door, and a missing one stops the page. */
  const guard = (len) => new Proxy(len, { get(all, id) {
    if (typeof id === 'string' && !(all[id] > 0) && app.ductsToMeasure().includes(id))
      throw new Error(`no length for ${say(id)}: set the lengths from the layout before asking for any airflow`);
    return all[id];
  } });

  /** Puts a job in, the way the app opens a saved one (its own checks on every value). S stays the same object. */
  app.set = (record) => {
    app.loadSaved(JSON.parse(JSON.stringify(record)));
    app.bDrawSVG.len = guard({});         // the last house's lengths must not be used for this one
    return app.S;
  };
  /** The duct lengths in inches, under the app's own names (layout().len). FIRST this, then any airflow, budget or finding. */
  app.setLengths = (len) => {
    const none = app.ductsToMeasure().filter((id) => !(len[id] > 0));
    if (none.length) throw new Error(`no length for ${none.map(say).join(', ')}: its path was not worked out`);
    app.bDrawSVG.len = guard({ ...len });
  };
  app.set({});
  return app;
}
