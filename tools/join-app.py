"""Joins the section files in src/ into js/app.js. Python 3, nothing to install.

  python tools/join-app.py          joins, and writes js/app.js
  python tools/join-app.py --check  changes nothing; says whether src/ and js/app.js match

src/order.txt says which files, in which order: one file a line, a bar, then what it holds.
The files are put end to end exactly as they are, nothing added between them.
"""
import hashlib, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC, LIST, APP = ROOT / 'src', ROOT / 'src' / 'order.txt', ROOT / 'js' / 'app.js'


def stop(words):
    print('STOPPED, nothing written: ' + words)
    sys.exit(2)


def names():
    out = []
    for row in LIST.read_text(encoding='utf-8').splitlines():
        name = row.split('|')[0].strip()
        if name and not name.startswith('#'):
            out.append(name)
    twice = sorted({n for n in out if out.count(n) > 1})
    if twice:
        stop('on the list twice: ' + ', '.join(twice))
    have = {p.relative_to(SRC).as_posix() for p in SRC.rglob('*.js')}
    if set(out) - have:
        stop('on the list but not in src/: ' + ', '.join(sorted(set(out) - have)))
    if have - set(out):
        stop('in src/ but not on the list: ' + ', '.join(sorted(have - set(out))))
    return out


def joined():
    parts = []
    for n in names():
        b = (SRC / n).read_bytes()
        if b.startswith(b'\xef\xbb\xbf') or b'\r' in b:
            stop(n + ' was saved with Windows line endings or a byte mark; save it as plain UTF-8 with LF')
        if not b.endswith(b'\n'):
            stop(n + ' does not end with a line end')
        parts.append((n, b))
    return parts


def main():
    args = sys.argv[1:]
    if args not in ([], ['--check']):
        stop('the only option is --check')
    parts = joined()
    new = b''.join(b for _, b in parts)
    old = APP.read_bytes() if APP.exists() else b''
    sha = hashlib.sha256(new).hexdigest()
    if new == old:
        print(f'MATCH: {len(parts)} files, {len(new):,} bytes, sha256 {sha}')
        return 0
    if args:
        at = next((i for i, (a, b) in enumerate(zip(new, old)) if a != b), min(len(new), len(old)))
        seen = 0
        for n, b in parts:
            if at < seen + len(b):
                break
            seen += len(b)
        line = b[:at - seen].count(b'\n') + 1
        print(f'DIFFERENT: src/ and js/app.js part ways at src/{n}, line {line} (js/app.js line {new[:at].count(10) + 1})')
        return 1
    APP.write_bytes(new)
    print(f'JOINED: {len(parts)} files, {len(new):,} bytes, sha256 {sha}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
