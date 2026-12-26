// The four made-up houses, each as a finished job record: the app's starting values, the app's own sample (BUILD_PRESETS) and made-up
// readings. Nothing in here is a real customer, street or measurement. They are the same houses the app's private tests use.

/* What a technician would have typed or tapped, screen by screen. avail is what the app itself fills in from the supply static, and bMeter
   follows the metering device picked on Diagnose. */
const JOBS = {
  attic: { name: 'Houston attic', job: 'Test Customer 1 - 101 Sample St', systems: [{ sample: 'attic',
    system: { sup: .52, avail: .52, ret: .38, fdrop: .08, cdrop: .15, rated: .5, tons: 3, cfmTon: 400, bcfm: 1100 },
    diagnose: { refr: '410', sysType: 'ac', stages: '1', meter: 'txv', psuc: 128, phead: 345, odt: 94, rat: 77, rwb: 64, tsuc: 58, tliq: 98,
      tdis: 175, camp: 12.4, rla: 14.1, lra: 73, dt: 19, cRated: 45, cAmps: 6.2, cVolts: 370 },
    gas: { gIn: 80000, gDial: 1, gSec: 48, gAfue: 80, gRise: 48 } }],
    runout: { cfm: 110, mat: 'flex', dia: 6, len: 28, stretch: 2, sag: 1, kinks: 1, path: 'plenum', damper: .03, bend1: 2, boot: 'ceil' } },

  closet: { name: 'Closet upflow', job: 'Test Customer 3 - 303 Example Rd', systems: [{ sample: 'closet',
    system: { sup: .45, avail: .45, ret: .3, fdrop: .1, cdrop: .22, rated: .5, tons: 2.5, cfmTon: 350, bcfm: 950 },
    diagnose: { refr: '454', sysType: 'ac', stages: '2', meter: 'txv', psuc: 120, phead: 320, odt: 92, rat: 76, rwb: 63, tsuc: 55, tliq: 96,
      tdis: 165, camp: 10.2, rla: 12.8, lra: 58, dt: 20, cRated: 35, cAmps: 4.9, cVolts: 372 },
    gas: { gIn: 60000, gDial: .5, gSec: 30, gAfue: 80, gRise: 45 } }],
    runout: { cfm: 90, mat: 'metal', dia: 7, len: 22, path: 'trunk', down: 3, damper: 0, bend2: 1, boot: 'b90' } },

  hp: { name: 'Heat pump AH', job: 'Test Customer 2 - 202 Sample Ave', systems: [{ sample: 'hp',
    system: { sup: .4, avail: .4, ret: .32, fdrop: .08, cdrop: .2, rated: .5, tons: 3, cfmTon: 400, bcfm: 1150 },
    diagnose: { refr: '454', sysType: 'hp', mode: 'cool', stages: 'v', meter: 'txv', psuc: 118, phead: 330, odt: 96, rat: 75, rwb: 62, tsuc: 54,
      tliq: 99, tdis: 160, camp: 9.5, rla: 13.5, lra: 0, dt: 18, cRated: 5, cAmps: .5, cVolts: 260 } }],
    runout: { cfm: 120, mat: 'flex', dia: 7, len: 35, stretch: 3.4, sag: 2, path: 'wye', tdia: 10, tlen: 15, bend45: 1, boot: 'str' } },

  two: { name: 'Two systems', job: 'Test Customer 4 - 404 Placeholder Ln', systems: [{ sample: 'attic',
    system: { sup: .48, avail: .48, ret: .36, fdrop: .09, cdrop: .17, rated: .5, tons: 3, cfmTon: 400, bcfm: 1080 },
    diagnose: { refr: '410', sysType: 'ac', stages: '1', meter: 'piston', bMeter: 'piston', psuc: 126, phead: 340, odt: 95, rat: 78, rwb: 65,
      tsuc: 57, tliq: 97, tdis: 172, camp: 12, rla: 14.1, lra: 73, dt: 20, cRated: 45, cAmps: 6.1, cVolts: 368 },
    gas: { gIn: 80000, gDial: 1, gSec: 50, gAfue: 80, gRise: 46 } }, { sample: 'hp',
    system: { sup: .42, avail: .42, ret: .3, fdrop: .09, cdrop: .14, rated: .8, tons: 2, cfmTon: 350, bcfm: 720 },
    diagnose: { refr: '454', sysType: 'hp', mode: 'cool', stages: 'v', meter: 'txv', psuc: 116, phead: 325, odt: 97, rat: 76, rwb: 63, tsuc: 53,
      tliq: 98, tdis: 158, camp: 7.8, rla: 10.9, lra: 0, dt: 19, cRated: 5, cAmps: .5, cVolts: 262 } }],
    runout: { cfm: 95, mat: 'flex', dia: 6, len: 30, cut: 34, sag: 1, path: 'plenum', boot: 'ceil' } },
};

/** The houses there are, in the order of the app's own sample buttons. */
export const HOUSES = Object.entries(JOBS).map(([id, j]) => ({ id, name: j.name }));

/** One finished job record, ready for app.set(). A house with two systems comes with system 1 on screen, saved the way the app saves it:
 *  S.units holds each system's own copy, and the record itself is a second copy of the one on screen. */
export function house(app, id) {
  const j = JOBS[id]; if (!j) throw new Error('no made-up house called ' + id);
  const copy = (v) => JSON.parse(JSON.stringify(v));
  const units = j.systems.map((s, i) => ({
    ...Object.fromEntries(app.UNITKEYS.map((k) => [k, copy(app.S_INIT[k])])),
    ...app.BUILD_PRESETS[s.sample], ...s.system, ...s.diagnose, ...s.gas, bUid: `u3d${id}${i + 1}`,
    bOpt: { o: [], lp: 1, rec: '' } }));                 // the option sheet: empty, no pick of ours
  return { ...copy(app.S_INIT), ...j.runout, ...copy(units[0]), units, unitIx: 0, hid: 'h3d' + id, jobName: j.job };
}
