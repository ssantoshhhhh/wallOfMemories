#!/usr/bin/env python3
"""
Match class photos to students and export web-sized copies.

Reads:   src/assets/names.json            [{ name, regd_number }]
         src/assets/Images/*              portraits, named "<regd>.jpg" or "<anything> - <Uploader Name>.jpg"
         src/assets/childhoodImages/*     optional childhood photos, named "<regd>.*"
Writes:  public/people/<regd>.jpg         (1200px, for profiles)
         public/people/thumb/<regd>.jpg   (480px, for the wall & grids)
         public/people/childhood/<regd>.jpg
         src/data/photos.json             manifest the app reads

Re-run any time you add photos:  python3 scripts/process-photos.py
Uses macOS `sips` (handles HEIC). Originals are never modified.
"""
import json, os, re, subprocess, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'src', 'assets')
OUT = os.path.join(ROOT, 'public', 'people')
REGD = re.compile(r'\b(2\dB9[0-9A-Z]A07\d\d)\b', re.I)
IMG_EXT = {'.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'}

students = json.load(open(os.path.join(ASSETS, 'names.json')))
students = [s for s in students if REGD.fullmatch(s['regd_number'].strip())]
by_regd = {s['regd_number'].upper(): s for s in students}
tokens = {r: s['name'].lower().split() for r, s in by_regd.items()}


def score(r, words):
    st = tokens[r]
    sc = 0
    for w in words:
        if len(w) == 1:  # an initial, e.g. "B. Jnanendra"
            sc += 1 if any(t[0] == w for t in st) else 0
        elif w in st:
            sc += 2
        elif any(st[i] + st[i + 1] == w for i in range(len(st) - 1)):  # "saivikas" = sai + vikas
            sc += 2
        elif len(w) >= 2 and any(t.startswith(w) or (len(t) >= 4 and w.startswith(t)) for t in st):
            sc += 1
    return sc


def regd_for(filename):
    stem = os.path.splitext(filename)[0]
    m = REGD.search(stem)
    if m and m.group(1).upper() in by_regd:
        return m.group(1).upper(), 'regd'
    if m:
        return None, 'regd'  # a registration number that isn't on the roster: report it, don't export it
    label = stem.split(' - ')[-1]
    words = [w for w in re.split(r'[^a-z]+', label.lower()) if w]
    ranked = sorted(((score(r, words), r) for r in by_regd), reverse=True)
    best = [r for sc, r in ranked if sc == ranked[0][0] and sc >= 2]
    return (best if len(best) > 1 else (best[0] if best else None)), 'name'


def convert(src, dst, size, quality):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', str(quality), '-Z', str(size), src, '--out', dst],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def files(folder):
    d = os.path.join(ASSETS, folder)
    return sorted(f for f in os.listdir(d) if os.path.splitext(f)[1].lower() in IMG_EXT) if os.path.isdir(d) else []


# 1. match
matches = defaultdict(list)
ambiguous, unmatched = [], []
pending = []
for f in files('Images'):
    r, how = regd_for(f)
    if isinstance(r, list):
        pending.append((f, r))
    elif r:
        matches[r].append((how, f))
    else:
        unmatched.append(f)
# ties: give the photo to whichever candidate doesn't have one yet
for f, cands in pending:
    free = [r for r in cands if r not in matches]
    if len(free) == 1:
        matches[free[0]].append(('name', f))
    else:
        ambiguous.append((f, cands))

# 2. de-duplicate: one portrait per student (prefer the file named by registration number,
#    then the most recently added one, so re-uploading a better photo replaces the old one)
chosen, dupes = {}, []
mtime = lambda f: os.path.getmtime(os.path.join(ASSETS, 'Images', f))
for r, lst in matches.items():
    lst.sort(key=lambda x: (x[0] != 'regd', -mtime(x[1])))
    chosen[r] = lst[0][1]
    dupes += [(r, f) for _, f in lst[1:]]

# 3. the name people call themselves, taken from the upload label ("Navadeep Gidugu" → Navadeep)
SKIP = {'sri', 'sai', 'naga', 'venkata', 'satya', 'lakshmi'}


def preferred_name(r, filename):
    stem = os.path.splitext(filename)[0]
    if REGD.search(stem):
        return None
    st = tokens[r]
    given = st[1:]  # roster names are surname-first
    for w in [w for w in re.split(r'[^a-z]+', stem.split(' - ')[-1].lower()) if len(w) > 2]:
        if w in given and w not in SKIP:
            return w.capitalize()
        if any(given[i] + given[i + 1] == w for i in range(len(given) - 1)):
            return w.capitalize()  # "Udayasri", "Navyasri"
    return None


# 4. export
manifest = {}
for r, f in sorted(chosen.items()):
    src = os.path.join(ASSETS, 'Images', f)
    convert(src, os.path.join(OUT, f'{r}.jpg'), 1200, 82)
    convert(src, os.path.join(OUT, 'thumb', f'{r}.jpg'), 480, 78)
    manifest[r] = {'photo': True}
    short = preferred_name(r, f)
    if short:
        manifest[r]['short'] = short
# childhood photos that were scanned sideways: degrees to turn them clockwise so the head is up
ROTATE = {'23B91A0703': 270}
for f in files('childhoodImages'):
    m = REGD.search(f)
    if m and m.group(1).upper() in by_regd:
        r = m.group(1).upper()
        dst = os.path.join(OUT, 'childhood', f'{r}.jpg')
        convert(os.path.join(ASSETS, 'childhoodImages', f), dst, 1000, 82)
        if r in ROTATE:
            subprocess.run(['sips', '-r', str(ROTATE[r]), dst], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # small copy for grids (the guessing game), made from the (rotated) export
        convert(dst, os.path.join(OUT, 'childhood', 'thumb', f'{r}.jpg'), 480, 78)
        dims = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', dst], capture_output=True, text=True).stdout
        w, h = (int(x) for x in re.findall(r'pixel(?:Width|Height): (\d+)', dims))
        manifest.setdefault(r, {})['childhood'] = round(w / h, 4)  # aspect ratio

json.dump(manifest, open(os.path.join(ROOT, 'src', 'data', 'photos.json'), 'w'), indent=1, sort_keys=True)

# drop exported copies whose source photo was renamed or removed, so stale pictures can't linger
removed = []
for sub, key in (('', 'photo'), ('thumb', 'photo'), ('childhood', 'childhood'), (os.path.join('childhood', 'thumb'), 'childhood')):
    d = os.path.join(OUT, sub)
    for f in os.listdir(d) if os.path.isdir(d) else []:
        r = os.path.splitext(f)[0]
        if f.endswith('.jpg') and not manifest.get(r, {}).get(key):
            os.remove(os.path.join(d, f))
            removed.append(os.path.join(sub, f))

# 5. report
print(f'students: {len(by_regd)}  with portrait: {sum(1 for v in manifest.values() if v.get("photo"))}  '
      f'with childhood photo: {sum(1 for v in manifest.values() if v.get("childhood"))}')
for r, f in sorted(chosen.items()):
    print(f'  {r}  {by_regd[r]["name"]:<42} <- {f}')
if dupes:
    print('duplicates skipped:')
    for r, f in dupes:
        print(f'  {r}  {by_regd[r]["name"]:<42} x {f}')
for f, c in ambiguous:
    print(f'AMBIGUOUS {f}: {c}')
for f in unmatched:
    print(f'UNMATCHED {f}')
if removed:
    print('removed stale exports:', ', '.join(removed))
missing = sorted(set(by_regd) - {r for r, v in manifest.items() if v.get('photo')})
print(f'no portrait yet ({len(missing)}):', ', '.join(f'{r} {by_regd[r]["name"].title()}' for r in missing))
