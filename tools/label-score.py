#!/usr/bin/env python3
"""Runout Check: the label reader's score.

Runs the app's own on-device label reader on every photo in label-tests/ and prints how many models and serials it got right.

    python tools/label-score.py

What it needs (all on this PC; nothing goes online):
  label-tests/answers.txt   one line per photo:  photo file name, model, serial     (a ? means "don't score this one")
  label-tests/boxes.txt     one line per photo:  photo file name, left, top, right, bottom
                            the box a finger would drag around the label, as shares of the photo's width and height.
                            A photo with no line here is read whole.
  Microsoft Edge or Google Chrome, which it starts hidden and closes when it is done.

A read counts as right only when every letter and digit matches the answer. Dashes, slashes and spaces are ignored.

Options:
  --only 03,07        just these photos
  --boxes FILE        another boxes file inside label-tests/ (or "none" to read each whole photo)
  --brand KEY         run the way the app runs on a job whose card has this brand: it is handed to the reader as the job's
                      brand. KEY is the app's own name for it: lennox, carrier, trane, goodman, rheem, ...
  --log               also print the reader's own notes for each photo
  --set psm:6,flat:0  reader settings to try (for tuning)
  --cache DIR         keep finished readings in DIR so the next run with the same pictures is quicker
  --json FILE         also save everything that was read to FILE
  --debug             with --log: every row of text the reader saw
  --types            also count what the plate's words say the unit is, against the kind the app knows for the answer's model (counts
                      and photo numbers only)
  --dump DIR          save the cleaned crop and the close-ups of each photo to DIR (they show the plates: keep DIR private)
"""
import argparse, http.server, json, os, re, shutil, socketserver, subprocess, sys, tempfile, threading, time, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TESTS = os.path.join(ROOT, 'label-tests')
STATE = {'rows': [], 'done': threading.Event(), 'err': '', 'names': [], 'settings': {}, 'cache': None, 'last': time.time()}


def norm(s):
    return ''.join(ch for ch in str(s).upper() if ch.isascii() and ch.isalnum())


def rows(path):
    out = []
    with open(path, encoding='utf-8') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#'):
                out.append([p.strip() for p in line.split(',')])
    return out


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def _plain(self, code, body=b'', ctype='application/json'):
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _cache_path(self):
        key = self.path[len('/_cache/'):]
        if not STATE['cache'] or not key or any(c not in '0123456789abcdefghijklmnopqrstuvwxyz-' for c in key):
            return None
        return os.path.join(STATE['cache'], key + '.json')

    def do_GET(self):
        path = urllib.parse.urlsplit(self.path).path
        if path == '/sw.js':            # no offline cache here: every run reads the files as they are now
            return self._plain(404)
        if path.startswith('/_cache/'):
            p = self._cache_path()
            if p and os.path.isfile(p):
                with open(p, 'rb') as f:
                    return self._plain(200, f.read())
            return self._plain(404)
        return super().do_GET()

    def do_PUT(self):
        n = int(self.headers.get('Content-Length') or 0)
        body = self.rfile.read(n)
        p = self._cache_path() if self.path.startswith('/_cache/') else None
        if p:
            with open(p, 'wb') as f:
                f.write(body)
            return self._plain(200, b'{}')
        return self._plain(404)

    def do_POST(self):
        n = int(self.headers.get('Content-Length') or 0)
        try:
            data = json.loads(self.rfile.read(n) or b'{}')
        except ValueError:
            data = {}
        STATE['last'] = time.time()
        if self.path == '/_start':
            STATE['names'] = data.get('names') or []
            STATE['settings'] = data.get('settings') or {}
            print('Reading %d photos' % len(STATE['names']), end='', flush=True)
        elif self.path == '/_row':
            STATE['rows'].append(data)
            print('.', end='', flush=True)
        elif self.path == '/_dump' and STATE.get('dump'):
            import base64
            name = ''.join(c for c in str(data.get('name') or '') if c.isalnum() or c in '._-')
            what = ''.join(c for c in str(data.get('what') or '') if c.isalnum())
            b64 = str(data.get('data') or '').split(',', 1)[-1]
            with open(os.path.join(STATE['dump'], '%s-%s.jpg' % (os.path.splitext(name)[0], what)), 'wb') as f:
                f.write(base64.b64decode(b64))
        elif self.path == '/_done':
            STATE['err'] = data.get('err') or ''
            STATE['done'].set()
        self._plain(200, b'{}')


class Server(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def find_browser():
    cands = []
    for base in (os.environ.get('ProgramFiles(x86)'), os.environ.get('ProgramFiles'), os.environ.get('LocalAppData')):
        if base:
            cands.append(os.path.join(base, 'Microsoft', 'Edge', 'Application', 'msedge.exe'))
            cands.append(os.path.join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    cands += ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge']
    for c in cands:
        if os.path.isfile(c):
            return c
    for name in ('msedge', 'google-chrome', 'chrome', 'chromium', 'chromium-browser'):
        p = shutil.which(name)
        if p:
            return p
    return None


def close_browser(proc, prof):
    """Closes the hidden browser this script started, and only that one: it is told apart by its own temporary profile folder.
    (Edge on Windows hands over to a second process and lets the first one end, so the first one's id is not enough.)"""
    try:
        proc.terminate()
        proc.wait(5)
    except Exception:
        pass
    tag = os.path.basename(prof)
    if os.name == 'nt':
        ps = ("Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*%s*' -and $_.Name -match 'msedge|chrome' } | "
              "ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }") % tag
        try:
            subprocess.run(['powershell', '-NoProfile', '-NonInteractive', '-Command', ps], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
        except Exception:
            pass
    else:
        try:
            subprocess.run(['pkill', '-f', tag], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20)
        except Exception:
            pass
    for _ in range(10):
        shutil.rmtree(prof, ignore_errors=True)
        if not os.path.exists(prof):
            break
        time.sleep(0.5)


def print_types(rs):
    """(v187) the plate's words, counts only: for each word, on how many photos two readings agreed on it, and how many of those it
    pointed the right way, the wrong way, or to a kind that couldn't be checked (the answer's model isn't one the app knows)"""
    NAME = {'furnace': 'Furnace', 'ah': 'Air handler', 'coil': 'Evaporator coil', 'ac': 'AC condenser', 'hp': 'Heat pump'}
    num = lambda n: os.path.splitext(n or '')[0]
    print('-' * 100)
    print('Plate words (a word counts on a photo when two readings agree on it)')
    kinds = {}
    for r in rs:
        kinds[r.get('truth') or '?'] = kinds.get(r.get('truth') or '?', 0) + 1
    print('  Kind known from the answer\'s model: ' + ', '.join('%s %d' % (NAME.get(k, 'not known'), n) for k, n in sorted(kinds.items())))
    keys = sorted({k for r in rs for k, n in (r.get('words') or {}).items() if n >= 2})
    for k in keys:
        on = [r for r in rs if (r.get('words') or {}).get(k, 0) >= 2]
        print('  %-11s on %2d photos (%s)' % (k, len(on), ' '.join(num(r['name']) + ':' + (NAME.get(r.get('truth'), '?')) for r in on)))
    print('  Readings made per photo: ' + ' '.join('%s:%d' % (num(r['name']), r.get('wn') or 0) for r in rs))
    right = wrong = narrow = none = unk = 0
    bad = []
    for r in rs:
        st, t = r.get('ptype') or [], r.get('truth') or ''
        if r.get('pkg') or not st:
            none += 1
        elif not t:
            unk += 1
        elif len(st) == 1:
            if st[0] == t:
                right += 1
            else:
                wrong += 1
                bad.append(num(r['name']))
        elif t in st:
            narrow += 1
        else:
            wrong += 1
            bad.append(num(r['name']))
    print('  The words decided: %d right, %d wrong%s, %d narrowed it rightly, %d said nothing, %d not checkable' % (right, wrong, (' (' + ' '.join(bad) + ')') if bad else '', narrow, none, unk))


def print_near(names, got, answers):
    """(v192) apart from the score above, which counts only what the reader passed: the values it shows as not checked (near-misses)
    where it found nothing, and whether the plate's answer was among what one tap would put in: the value as read, a "Did you mean"
    suggestion, or another reading. And the other readings of a value it got wrong. Photo numbers only"""
    num = lambda n: os.path.splitext(n or '')[0]
    print('Shown for me to fix (not scored above: a near-miss is never filled in until you act)')
    for i, kind in enumerate(('model', 'serial')):
        shown, how, blank, wrong_alt = [], {'as read': [], 'suggestion': [], 'other reading': [], 'not offered': []}, [], []
        for name in names:
            r, want = got.get(name), norm(answers.get(name, ('?', '?'))[i])
            if not r or want in ('', '?'):
                continue
            if not r.get(kind):
                n = (r.get('near') or {}).get(kind)
                if not n:
                    blank.append(num(name))
                    continue
                shown.append(num(name))
                if norm(n['v']) == want:
                    how['as read'].append(num(name))
                elif any(norm(x) == want for x in n.get('sug') or []):
                    how['suggestion'].append(num(name))
                elif any(norm(x) == want for x in n.get('alts') or []):
                    how['other reading'].append(num(name))
                else:
                    how['not offered'].append(num(name))
            elif norm(r[kind]) != want and any(norm(x) == want for x in ((r.get('alts') or {}).get(kind) or []) + ((r.get('sugs') or {}).get(kind) or [])):
                wrong_alt.append(num(name))
        j = lambda L: ' '.join(L) if L else 'none'
        print('  %-7s %d of the blanks shown as not checked (%s); still blank: %s' % (kind.capitalize() + 's', len(shown), j(shown), j(blank)))
        print('          the right answer one tap away: as read %s · as a suggestion %s · as another reading %s · not offered %s' % tuple(j(how[k]) for k in ('as read', 'suggestion', 'other reading', 'not offered')))
        print('          read wrong, the right answer among its suggestions or other readings: %s' % j(wrong_alt))
    ms = [(num(n), (got.get(n) or {}).get('nearMs') or 0) for n in names if (got.get(n) or {}).get('nearMs')]
    if ms:
        print('  Time the near-miss looks added (only where something found nothing): ' + ', '.join('%s %.1f s' % (n, t / 1000.0) for n, t in ms))


def main():
    ap = argparse.ArgumentParser(description='Score the label reader on the photos in label-tests/.')
    ap.add_argument('--only', default='')
    ap.add_argument('--boxes', default='boxes.txt')
    ap.add_argument('--brand', default='')
    ap.add_argument('--log', action='store_true')
    ap.add_argument('--set', dest='settings', default='')
    ap.add_argument('--cache', default='')
    ap.add_argument('--json', default='')
    ap.add_argument('--debug', action='store_true')
    ap.add_argument('--dump', default='')
    ap.add_argument('--types', action='store_true')
    ap.add_argument('--browser', default='')
    ap.add_argument('--timeout', type=int, default=3600)
    a = ap.parse_args()
    try:                                # a console that can't show a character prints ? instead of stopping
        sys.stdout.reconfigure(errors='replace')
    except Exception:
        pass

    ans_path = os.path.join(TESTS, 'answers.txt')
    if not os.path.isfile(ans_path):
        sys.exit('No label-tests/answers.txt. Put the photos and answers.txt in:\n  %s' % TESTS)
    answers = {r[0]: (r[1] if len(r) > 1 else '?', r[2] if len(r) > 2 else '?') for r in rows(ans_path)}
    browser = a.browser or find_browser()
    if not browser:
        sys.exit('Could not find Microsoft Edge or Google Chrome. Pass its path with --browser.')
    if a.cache:
        os.makedirs(a.cache, exist_ok=True)
        STATE['cache'] = os.path.abspath(a.cache)

    srv = Server(('127.0.0.1', 0), Handler)      # this PC only: the photos are never offered to the network
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    q = {'boxes': a.boxes}
    if a.only:
        q['only'] = a.only
    if a.brand:
        # a name the app doesn't have would run exactly like no brand at all, and look like a clean result: stop instead
        a.brand = a.brand.strip().lower()
        try:
            src = open(os.path.join(ROOT, 'js', 'app.js'), encoding='utf-8').read()
            keys = [k for k in re.findall(r"\['([a-z]+)','", re.search(r'const BRANDS=\[(.*?)\];', src).group(1)) if k != 'other']
        except Exception:
            keys = []
        if keys and a.brand not in keys:
            sys.exit("--brand %s is not a brand the app has. Its names for them: %s" % (a.brand, ', '.join(keys)))
        q['brand'] = a.brand
    if a.settings:
        q['set'] = a.settings
    if a.cache:
        q['cache'] = '1'
    if a.debug:
        q['debug'] = '1'
    if a.dump:
        os.makedirs(a.dump, exist_ok=True)
        STATE['dump'] = os.path.abspath(a.dump)
        q['dump'] = '1'
    url = 'http://127.0.0.1:%d/tools/label-score.html?%s' % (srv.server_address[1], urllib.parse.urlencode(q))
    prof = tempfile.mkdtemp(prefix='label-score-')
    t0 = time.time()
    proc = subprocess.Popen([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
                             '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--user-data-dir=' + prof, '--window-size=1200,900', url],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        while not STATE['done'].wait(1):
            if time.time() - t0 > a.timeout or time.time() - STATE['last'] > 600:
                STATE['err'] = 'it took too long and was stopped'
                break
    finally:
        close_browser(proc, prof)
        srv.shutdown()
    print()
    got = {r.get('name'): r for r in STATE['rows']}
    tally = {'model': [0, 0, 0], 'serial': [0, 0, 0]}        # right, wrong, nothing found
    skipped = []

    def judge(kind, name, want, read):
        if want == '?' or not want:
            skipped.append('%s %s' % (name, kind))
            return 'not scored' + (' (read %s)' % read if read else '')
        if not read:
            tally[kind][2] += 1
            return 'NOTHING FOUND   (plate: %s)' % want
        if norm(read) == norm(want):
            tally[kind][0] += 1
            return 'right'
        tally[kind][1] += 1
        return 'WRONG   read %s   (plate: %s)' % (read, want)

    names = STATE['names'] or list(answers)
    print('\nLABEL READER SCORE    boxes: %s%s%s' % (a.boxes, ("    brand on the job's card: " + a.brand.strip().lower()) if a.brand else '', ('    settings tried: ' + a.settings) if a.settings else ''))
    print('-' * 100)
    secs = []
    for name in names:
        r = got.get(name)
        want = answers.get(name, ('?', '?'))
        if not r:
            print('%-8s not read (the run stopped first)' % name)
            continue
        if r.get('err'):
            print('%-8s FAILED: %s' % (name, r['err']))
        secs.append((r.get('ms') or 0) / 1000.0)
        print('%-8s model   %s' % (name, judge('model', name, want[0], r.get('model') or '')))
        print('%-8s serial  %s' % ('', judge('serial', name, want[1], r.get('serial') or '')))
        extra = ['%s %s' % (k.upper() if k != 'refr' else 'refrigerant', r[k]) for k in ('rla', 'lra', 'refr') if r.get(k)]
        fixes = (r.get('fixedM') or 0) + (r.get('fixedS') or 0)
        note = []
        if r.get('turn'):
            note.append('turned %s°' % r['turn'])
        if fixes:
            note.append('%d look-alike character%s swapped' % (fixes, '' if fixes == 1 else 's'))
        if r.get('by') and r.get('serial'):
            note.append("serial's date code: %s's (a brand from %s)" % (r['by'], {'plate': "the plate's brand word", 'model': 'the model', 'job': "the job's card"}.get(r.get('from'), '?')))
        if extra:
            note.append('also read: ' + ', '.join(extra))
        note.append('%.0f s' % ((r.get('ms') or 0) / 1000.0))
        print('%-8s         %s' % ('', ' · '.join(note)))
        if a.log:
            for line in r.get('log') or []:
                print('%-8s   | %s' % ('', line))
    print('-' * 100)
    for kind, label in (('model', 'Models '), ('serial', 'Serials')):
        t = tally[kind]
        n = sum(t)
        print('%s  %d of %d right     %d wrong, %d nothing found' % (label, t[0], n, t[1], t[2]))
    if skipped:
        print('Not scored (marked ? in answers.txt): ' + ', '.join(skipped))
    print_near(names, got, answers)
    if a.brand:
        used = [os.path.splitext(r.get('name') or '')[0] for r in STATE['rows'] if r.get('from') == 'job' and r.get('serial')]
        print("Serials dated by the job's card brand (%s): %s" % (a.brand.strip().lower(), ', '.join(used) if used else 'none'))
    if secs:
        print('Time on this PC: about %.0f s a photo (%.0f s in all). An iPad or a phone will be slower.' % (sum(secs) / len(secs), time.time() - t0))
    if STATE['err']:
        print('\nThe run did not finish cleanly: ' + STATE['err'])
    if a.types:
        print_types(STATE['rows'])
    if a.json:
        with open(a.json, 'w', encoding='utf-8') as f:
            json.dump({'settings': STATE['settings'], 'rows': STATE['rows']}, f, indent=1)
    return 1 if STATE['err'] else 0


if __name__ == '__main__':
    sys.exit(main())
