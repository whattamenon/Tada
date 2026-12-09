"""Builds data/<lang>.js from content/<lang>.tsv. Adds wordfreq rank and audio clip mapping.
Run: python3 tools/build-content.py  (needs: pip install wordfreq)"""
import json, os, re, shutil, unicodedata
from wordfreq import zipf_frequency, top_n_list
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PROTO = {  # feel-prototype word order (index = clip number)
 'es': 'agua casa comer perro hoy calle bonito tiempo hablar mañana siempre libro pequeño noche querer trabajo ahora ciudad saber playa'.split(),
 'de': 'Wasser Haus essen Hund heute Straße schön Zeit sprechen Morgen immer Buch klein Nacht wollen Arbeit jetzt Stadt wissen Strand'.split()}
LL_SRC = os.environ.get('LL_DIR', '/mnt/user-data/uploads/Tadá/tada-audio')
def slug(w):
    s = unicodedata.normalize('NFKD', w.lower().replace('ß', 'ss').replace('ä', 'ae').replace('ö', 'oe').replace('ü', 'ue').replace('ñ', 'ny').replace('’', '-').replace("'", '-')).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')
ll = []
p = os.path.join(LL_SRC, 'll-credits.min.json')
if os.path.exists(p):
    ll = json.loads(open(p, encoding='latin-1').read())
    json.dump(ll, open(os.path.join(ROOT, 'content', 'll-credits.json'), 'w'), ensure_ascii=False, indent=1)
else:
    ll = json.load(open(os.path.join(ROOT, 'content', 'll-credits.json')))
# Packs, in unlock order. First 100 keeps the strict top-10,000 rule; topic packs may go to the top 25,000,
# because everyday topic words (fork, lemon) are rarer in text than in life.
PACKS = [('first100', 'First 100', '', 10000), ('food', 'Food and drink', '-food', 25000)]
def build_list(lang, suffix, TOP):
    rows = []
    ranks = {w: i + 1 for i, w in enumerate(top_n_list(lang, TOP))}
    for line in open(os.path.join(ROOT, 'content', f'{lang}{suffix}.tsv'), encoding='utf-8'):
        if line.startswith('#') or not line.strip(): continue
        f = line.rstrip('\n').split('\t') + [''] * 8
        word, art, en, note, sen, sen_en, pos, o419 = f[:8]
        z = zipf_frequency(word, lang)
        toks = [x.lower().replace('ß', 'ss') for x in word.split()]
        wf = max(ranks.get(x, 10**9) for x in toks)
        assert wf <= TOP, f'{lang}: {word} is not in the wordfreq top {TOP}'
        r = {'id': slug(word) if lang == 'es' else slug(word) + ('-n' if pos == 'noun' and slug(word) in ('morgen',) else ''),
             'w': word, 'a': art, 'en': en, 'n': note, 's': sen, 'se': sen_en, 'pos': pos, 'z': round(z, 2), 'wf': wf}
        if o419:
            ow, os_ = (o419.split('|') + [''])[:2]
            r['v419'] = {k: v for k, v in (('w', ow), ('s', os_)) if v}
        r['au'] = {}
        variants = {'es': ['es', 'es-419'], 'de': ['de'], 'it': ['it']}[lang]
        for v in variants:
            c = next((c for c in ll if c['variant'] == v and c['word'] == word), None)
            src = os.path.join(LL_SRC, 'audio', 'll', v, f"w{c['i']}.mp3") if c else None
            dst = os.path.join(ROOT, 'audio', 'll', v, slug(word) + '.mp3')
            if c and (os.path.exists(src) or os.path.exists(dst)):
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                if os.path.exists(src): shutil.copyfile(src, dst)
                r['au'][v] = {'ll': [c['author'], c['speaker_place'], c['licence'], c['commons_url']]}
            if word in PROTO.get(lang, []):
                i = PROTO[lang].index(word)
                src = os.path.join(os.environ.get('PROTO_AUDIO', '/mnt/project-files/prototype/audio'), v, f'w{i}.mp3')
                dst = os.path.join(ROOT, 'audio', 'tts', v, slug(word) + '.mp3')
                if os.path.exists(src):
                    os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(src, dst)
                    r['au'].setdefault(v, {})['tts'] = 1
        if art.endswith(('’', "'")): r['w'], r['a'] = art + word, ''  # elided article (l’acqua) has no space
        if not r['au']: del r['au']
        rows.append(r)
    # Order: most frequent first within each kind of word, then woven together so every round
    # mixes things, actions, greetings and describing words (pure frequency front-loads adverbs).
    rows.sort(key=lambda r: -r['z'])
    buckets = {k: [r for r in rows if r['pos'] == k] for k in ('noun', 'verb', 'phrase', 'adj', 'adv', 'pron')}
    weave, pattern = [], ['phrase', 'noun', 'verb', 'noun', 'adj', 'noun', 'verb', 'adv']
    while any(buckets.values()):
        for k in pattern:
            if buckets[k]: weave.append(buckets[k].pop(0))
        for k in buckets:  # anything outside the pattern
            if k not in pattern and buckets[k]: weave.append(buckets[k].pop(0))
    rows = weave
    return rows
for lang in ['es', 'de', 'it']:
    lists = []
    for pid, pname, suffix, top in PACKS:
        if not os.path.exists(os.path.join(ROOT, 'content', f'{lang}{suffix}.tsv')): continue
        rows = build_list(lang, suffix, top)
        for i, r in enumerate(rows): r['rank'] = i + 1
        lists.append({'id': pid, 'name': pname, 'words': rows})
    ids = [r['id'] for l in lists for r in l['words']]; assert len(ids) == len(set(ids)), f'duplicate ids in {lang}'
    data = {'lang': lang, 'lists': lists,
            'review': 'Draft content: translations and sentences written by Claude, not yet checked by a native speaker.'}
    open(os.path.join(ROOT, 'data', f'{lang}.js'), 'w', encoding='utf-8').write(
        '// Generated by tools/build-content.py. Edit content/' + lang + '.tsv instead.\nexport default ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print(lang, [len(l['words']) for l in lists], 'words;', sum(1 for l in lists for r in l['words'] if 'au' in r and any('ll' in a for a in r['au'].values())), 'with human clips')
