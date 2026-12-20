#!/usr/bin/env python3
"""Runout Check: the label reader, checked on made-up plates.

Draws a few nameplates that don't exist (text on a canvas, in tools/label-check.html), reads each one with the app's own
label reader, and says whether the serial came back as it should. It needs no photo and nothing goes online.

    python tools/label-check.py

What it checks:
  - a serial that was read right is never changed to fit the date code of a brand the plate doesn't prove (the brand on the
    job's card, say);
  - a look-alike character in a serial is still put right when the plate itself proves the brand: by a brand word printed on
    it, or by a model the app knows exactly as it was read (not one it knows only after changing a character, and not one it
    knows only by a Brand families prefix shorter than four characters);
  - the brand on the job's card may still pick out a serial that fits its date code exactly as read.

Options:
  --only 1,3    just these plates
  --log         also print the reader's own notes for each plate
  --debug       with --log: every row of text the reader saw
"""
import argparse, importlib.util, os, subprocess, sys, tempfile, threading, time, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('label_score', os.path.join(HERE, 'label-score.py'))   # the scoring script's own
score = importlib.util.module_from_spec(spec)                                                     # server and hidden browser
spec.loader.exec_module(score)
STATE = score.STATE
FROM = {'plate': 'the brand word on the plate', 'model': 'the model number', 'job': "the job's card"}


def main():
    ap = argparse.ArgumentParser(description='Check the label reader on made-up plates.')
    ap.add_argument('--only', default='')
    ap.add_argument('--log', action='store_true')
    ap.add_argument('--debug', action='store_true')
    ap.add_argument('--browser', default='')
    ap.add_argument('--timeout', type=int, default=900)
    a = ap.parse_args()
    try:
        sys.stdout.reconfigure(errors='replace')
    except Exception:
        pass
    browser = a.browser or score.find_browser()
    if not browser:
        sys.exit('Could not find Microsoft Edge or Google Chrome. Pass its path with --browser.')
    srv = score.Server(('127.0.0.1', 0), score.Handler)      # this PC only
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    q = {}
    if a.only:
        q['only'] = a.only
    if a.debug:
        q['debug'] = '1'
    url = 'http://127.0.0.1:%d/tools/label-check.html?%s' % (srv.server_address[1], urllib.parse.urlencode(q))
    prof = tempfile.mkdtemp(prefix='label-check-')
    t0 = time.time()
    print('Reading the made-up plates', end='', flush=True)
    proc = subprocess.Popen([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
                             '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--user-data-dir=' + prof, '--window-size=1200,900', url],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        while not STATE['done'].wait(1):
            if time.time() - t0 > a.timeout or time.time() - STATE['last'] > 300:
                STATE['err'] = 'it took too long and was stopped'
                break
    finally:
        score.close_browser(proc, prof)
        srv.shutdown()
    print('\n\nLABEL READER CHECK    made-up plates, read by the app\'s own reader')
    print('-' * 100)
    bad = skipped = 0
    for r in sorted(STATE['rows'], key=lambda v: v.get('n') or 0):
        on, got, want = r.get('onSerial') or '', r.get('serial') or '', r.get('want') or ''
        print('Plate %s   %s' % (r.get('n'), r.get('what')))
        print('   on the plate    model %s   %s' % (r.get('onModel'), ('serial %s' % on) if r.get('label') else 'a SERIAL label with nothing beside it' if r.get('slab') else ('%s, with no SERIAL label' % on)))
        if r.get('err'):
            print('   FAILED: %s' % r['err'])
            bad += 1
            continue
        if r.get('kind') == 'notknown':        # (v192) a model passed as not known: as read, with Did you mean, never changed
            nz = lambda t: ''.join(c for c in str(t).upper() if c.isalnum())
            print('   the reader says model %s (%s) · did you mean: %s' % (r.get('model') or 'none', r.get('modelKnown') or 'not known', ', '.join(r.get('modelSug') or []) or 'none'))
            ok = nz(r.get('model')) == nz(r['wantNear']) and not r.get('modelKnown') and [nz(x) for x in r.get('modelSug') or []] == [nz(r['wantSug'])]
            print('   as it should be' if ok else '   WRONG: it should report %s as read, not known, with the one suggestion %s' % (r['wantNear'], r['wantSug']))
            bad += 0 if ok else 1
            continue
        if r.get('kind') == 'near':            # (v192) a model line where nothing passed: shown as not checked, or left blank
            nm, nz = r.get('nearM'), lambda t: ''.join(c for c in str(t).upper() if c.isalnum())
            print('   the reader says %s' % (('model %s (passed the checks)' % r['model']) if r.get('model') else
                  ('not checked: %s · did you mean: %s · other readings: %s' % (nm['v'], ', '.join(nm['sug']) or 'none', ', '.join(nm['alts']) or 'none')) if nm else 'no model (left blank)'))
            if r['wantNear']:
                ok = not r.get('model') and nm and nz(nm['v']) == nz(r['wantNear']) and [nz(x) for x in nm['sug']] == [nz(r['wantSug'])]
                why = 'it should show %s as not checked, with the one suggestion %s' % (r['wantNear'], r['wantSug'])
            else:
                ok = not r.get('model') and not nm
                why = 'nothing should be shown for the model'
            print('   as it should be' if ok else '   WRONG: ' + why)
            bad += 0 if ok else 1
            if a.log:
                for line in r.get('log') or []:
                    print('      | %s' % line)
            continue
        if r.get('appKnowsModel') and r.get('onModel') == 'HX4827KT':
            print('   (the app now knows the model HX4827KT, so this plate no longer tests what it was drawn for)')
        if r.get('need') and not r.get('met'):
            print('   (the reader read the model as %s, and %s: this plate did not test its rule this time, so it is not counted)' % (r.get('model') or 'nothing',
                  'changed no character in it' if r['need'] == 'fix' else 'the app no longer knows it only by a prefix shorter than four characters'))
            skipped += 1
            continue
        note = []
        if got and r.get('fixed'):
            note.append('read as %s, then %d look-alike character%s changed' % (r.get('read'), r['fixed'], '' if r['fixed'] == 1 else 's'))
        if r.get('by'):
            note.append("date code used: %s's, a brand taken from %s" % (r['by'].capitalize(), FROM.get(r.get('from'), r.get('from') or '?')))
        if r.get('year'):
            note.append('made %s' % r['year'])
        print('   the reader says %s%s' % (('serial %s' % got) if got else 'no serial found', ('   (' + '; '.join(note) + ')') if note else ''))
        ok = got == want and (not r.get('wantBy') or (r.get('by') == r['wantBy'] and r.get('from') == r.get('wantFrom')))
        if ok:
            print('   as it should be')
        else:
            bad += 1
            why = ('the serial should be %s' % want) if want and got != want else ('no serial should be reported' if got != want else
                   "it should say it used %s's date code, a brand taken from %s" % (r['wantBy'].capitalize(), FROM.get(r.get('wantFrom'))))
            if got != want and r.get('fixed') and r.get('read') == on:
                why = 'the serial was read right, then changed to fit a brand the plate does not prove'
            print('   WRONG: %s' % why)
        if a.log:
            for line in r.get('log') or []:
                print('      | %s' % line)
    print('-' * 100)
    n = len(STATE['rows']) - skipped
    print('%d of %d plates as they should be.%s' % (n - bad, n, (' %d not counted.' % skipped) if skipped else ''))
    if STATE['err']:
        print('\nThe run did not finish cleanly: ' + STATE['err'])
    return 1 if bad or STATE['err'] else 0


if __name__ == '__main__':
    sys.exit(main())
