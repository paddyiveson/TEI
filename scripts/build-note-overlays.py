#!/usr/bin/env python3
"""Builds the company-page overlay ("lite") for every note in hub/suite/notes/manifest.json that has no
hand-written overlay. Everything comes from the existing long note (hub/suite/notes/<slug>.html): the
first sentences of its own sections, nothing is invented. Re-run after a note changes:
    python3 scripts/build-note-overlays.py
Hand-written overlays (no "lite" flag, e.g. onds) are left alone."""
import json, re, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from note_sections import secs

ROOT = os.path.join(os.path.dirname(__file__), '..')
MAN = os.path.join(ROOT, 'hub/suite/notes/manifest.json')
NO_SEC = {'lpkf', 'xfab', 'sive', 'iqe', 'vlx', 'krkn', 'jepq', 'xsop', 'ccxi', 'spcx'}  # not SEC filers or funds

def clean(t):
    t = t.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    t = t.replace('—', ', ').replace('–', '-').replace(' - ', ', ').replace(' ', ' ')
    t = re.sub(r'\s+', ' ', t); t = re.sub(r'\s+,', ',', t)
    return t.strip()

ABBR = ['Adj.', 'adj.', 'vs.', 'U.S.', 'approx.', 'No.', 'Inc.', 'Ltd.', 'Corp.', 'Co.', 'e.g.', 'i.e.', 'est.', 'St.', 'Mr.', 'Dr.', 'Q&A.']

def sentences(p):
    t = clean(p)
    for k, a in enumerate(ABBR): t = t.replace(a, a.replace('.', '\u2024'))
    out = [x.strip().replace('\u2024', '.') for x in re.split(r'(?<=[.!?])\s+(?=[A-Z0-9"(])', t) if x.strip()]
    return out

def first(p, n=190):
    s = sentences(p)
    out = s[0] if s else clean(p)
    if len(out) < 45 and len(s) > 1: out = out + ' ' + s[1]
    if len(out) <= n + 70: return out
    cut = out[:n + 40]
    for sep in ('; ', ', ', ' '):
        i = cut.rfind(sep)
        if i > 70: return cut[:i].rstrip(',;') + '.'
    return cut

def para(p, n=330):
    out = ''
    for s in sentences(p):
        if len(out) + len(s) > n and out: break
        out = (out + ' ' + s).strip()
    return out

def find(S, rx):
    for h, ps, lis in S:
        if re.search(rx, h, re.I): return h, ps, lis
    return None

def overlay(n):
    S = secs(n['slug']); o = {'lite': True}
    h0, p0, _ = S[0]
    o['viewTitle'] = clean(re.sub(r'^Start Here:\s*', '', h0))
    o['view'] = [para(p) for p in p0[:2]]
    o['facts'] = [n['ticker'], n['category']]
    o['links'] = [] if n['slug'] in NO_SEC or '.' in n['ticker'] else [{'t': 'SEC filings', 'm': 'Filings', 's': 'Annual and quarterly reports', 'href': 'https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=%s&type=&dateb=&owner=include&count=40' % n['ticker']}]
    c = find(S, r'catalyst|watch')
    if c:
        w = []
        for p in c[1][:4]:
            q = clean(p); dp = 0; cut = -1
            for i, ch in enumerate(q):
                if ch == '(': dp += 1
                elif ch == ')': dp -= 1
                elif ch == ':' and dp == 0 and 8 <= i <= 130 and q[i + 1:i + 2] == ' ': cut = i; break
            if cut < 0: continue
            t, s = q[:cut], first(q[cut + 2:], 150)
            d = re.search(r'\(([^)]*(?:20\d\d|H[12]|Q[1-4])[^)]*)\)', t)
            when = clean(d.group(1)) if d else ''
            w.append({'when': when, 't': re.sub(r'\s*\([^)]*\)', '', t).strip(), 's': s})
        if w: o['watch'] = w
    r = find(S, r'^risks?\b|key risks|understand before')
    if r:
        items = r[2] or r[1]
        bear = [first(p) for p in items if not re.match(r'(What would|What to)', clean(p))][:4]
        if bear: o['bear'] = bear
    b = find(S, r'thesis|undervalu|bull|why it sits|case')
    if b:
        bull = [first(p) for p in b[1][1:5] if len(first(p)) > 40][:3]
        if bull: o['bull'] = bull
    if len(o.get('bull', [])) < 2 or len(o.get('bear', [])) < 2:
        o.pop('bull', None); o.pop('bear', None)  # never show one side alone
    return o

HAND = json.load(open(os.path.join(os.path.dirname(__file__), 'note-bull-bear.json')))  # hand-written bull and bear, wins over extraction
STATS = json.load(open(os.path.join(os.path.dirname(__file__), 'note-stats.json')))  # hand-checked key numbers from each long note
m = json.load(open(MAN)); made = 0
for n in m:
    if n.get('overlay') and not n['overlay'].get('lite'): continue
    n['overlay'] = overlay(n); made += 1
    if n['slug'] in HAND: n['overlay'].update(HAND[n['slug']])
    if n['slug'] in STATS:
        n['overlay']['stats'] = [{'v': v, 'lab': l, 's': t} for v, l, t in STATS[n['slug']]]
        n['overlay']['numTitle'] = 'Three numbers worth knowing'
json.dump(m, open(MAN, 'w'), indent=2, ensure_ascii=False); open(MAN, 'a').write('\n')
print('overlays built:', made)
