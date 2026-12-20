#!/usr/bin/env python3
"""Runout Check: unpack an export of label lessons for training.

    python tools/lesson-unpack.py runout-lessons-2026-12-19-12.json [more exports...]

An export is the file the app's Export button makes (Equipment screen, Label lessons). It ends in .json, or in .txt where it went
through Android's share menu, which takes no .json file; the contents are the same, and both are read the same way. Each lesson is unpacked into
label-tests/lessons/, in the layout Tesseract's tesstrain expects for line training: one picture and one text file per line,
with the same name.

  label-tests/lessons/<id>.png          the line the reader read, cut where the value's words start and end
  label-tests/lessons/<id>.gt.txt       the text the tech confirmed for it, on one line
  label-tests/lessons/as-read/<id>.png  the whole close-up strip as the reader read it (the label left of the value was read
                                        only as context, so it is not a training picture: it is kept to look at)
  label-tests/lessons/index.tsv         one row per lesson: id, date, model or serial, changed under Fix, practice scan,
                                        what the reader reported, what that strip read, the confirmed text

A lesson already there (its .gt.txt and .png both exist) is skipped, so the same export, or a later one that overlaps it, can be
unpacked again. label-tests/ is private (git-ignored): the lessons show real plates. Python 3 standard library only.
"""
import base64, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'label-tests', 'lessons')
COLS = ['id', 'at', 'field', 'changed', 'practice', 'read', 'saw', 'text']
PNG = b'\x89PNG\r\n\x1a\n'


def clean(s):
    return re.sub(r'\s+', ' ', str(s or '')).strip()


def main(paths):
    if not paths:
        sys.exit(__doc__)
    os.makedirs(os.path.join(OUT, 'as-read'), exist_ok=True)
    idx = os.path.join(OUT, 'index.tsv')
    have = set()
    if os.path.isfile(idx):
        with open(idx, encoding='utf-8') as f:
            for line in f:
                have.add(line.split('\t', 1)[0])
    else:
        with open(idx, 'w', encoding='utf-8', newline='\n') as f:
            f.write('\t'.join(COLS) + '\n')
    new = skip = bad = 0
    for path in paths:
        try:
            with open(path, encoding='utf-8') as f:
                d = json.load(f)
        except (OSError, ValueError) as e:
            print('%s: not an export (%s)' % (path, e))
            bad += 1
            continue
        if d.get('kind') != 'runout-lessons' or not isinstance(d.get('lessons'), list):
            print('%s: not an export of label lessons' % path)
            bad += 1
            continue
        for L in d['lessons']:
            lid = str(L.get('id') or '')
            text = clean(L.get('text'))
            if not re.fullmatch(r'[a-z0-9-]{6,40}', lid) or not text:
                bad += 1
                continue
            png, gt = os.path.join(OUT, lid + '.png'), os.path.join(OUT, lid + '.gt.txt')
            if os.path.isfile(png) and os.path.isfile(gt):
                skip += 1
                continue
            try:
                line, strip = base64.b64decode(L.get('line') or ''), base64.b64decode(L.get('strip') or '')
            except ValueError:
                line = strip = b''
            if not line.startswith(PNG):
                bad += 1
                continue
            with open(png, 'wb') as f:
                f.write(line)
            if strip.startswith(PNG):
                with open(os.path.join(OUT, 'as-read', lid + '.png'), 'wb') as f:
                    f.write(strip)
            with open(gt, 'w', encoding='utf-8', newline='\n') as f:
                f.write(text + '\n')
            if lid not in have:
                row = {'id': lid, 'at': clean(L.get('at')), 'field': clean(L.get('field')), 'changed': 'yes' if L.get('changed') else 'no',
                       'practice': 'yes' if L.get('practice') else 'no', 'read': clean(L.get('read')), 'saw': clean(L.get('saw')), 'text': text}
                with open(idx, 'a', encoding='utf-8', newline='\n') as f:
                    f.write('\t'.join(row[c].replace('\t', ' ') for c in COLS) + '\n')
                have.add(lid)
            new += 1
    print('Unpacked %d new lesson%s into %s; %d already there, skipped%s.' % (new, '' if new == 1 else 's', OUT, skip, ('; %d not usable' % bad) if bad else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
