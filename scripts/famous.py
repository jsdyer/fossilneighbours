"""Build a small, source-linked tour from the national collection index."""
from collections import Counter
import json
from pathlib import Path
import re

from profiles import count, e, link, pbdb

BASE = 'records/famous/'


def matches(name, taxon):
    # A genus can include its species. Never infer a genus from a family name.
    return name == taxon or (' ' not in taxon and name.startswith(taxon + ' '))


def region(row):
    # Preserve the published spelling in the raw source while combining the two labels here.
    return {'Brithish Columbia': 'British Columbia'}.get(row['province'], row['province'])


def when(row):
    scale, unit = (1_000_000, 'years') if row['older'] < 1 else (1, 'million years')
    values = [f'{row[k]*scale:,.6f}'.rstrip('0').rstrip('.') for k in ('older', 'younger')]
    return '–'.join(dict.fromkeys(values)) + ' ' + unit + ' ago'


def card(item, prefix):
    return (f'<a href="{prefix}{item["slug"]}/"><span class="location">{e(item["region"])}</span>'
            f'<strong>{e(item["name"])} →</strong><span>{e(item["hook"])}</span></a>')


def record(row, item, items, labels):
    names = [n for n, _ in row['fossils']]
    hit = [n for n in names if matches(n, item['taxon'])]
    other = [n for n in names if n not in hit]
    neighbours = [link('../'+x['slug']+'/', x['name']) for x in items
                  if x != item and any(matches(n, x['taxon']) for n in other)]
    cross = '<p>In this collection too · '+' · '.join(neighbours)+'</p>' if neighbours else ''
    def describe(name):
        label = labels.get(name, labels.get(name.split()[0]))
        return e(name) + (' · ' + e(label) if label else '')
    more = ('<details><summary>See '+count(len(other), 'other name')+' in this collection</summary>'
            '<ul class="profile-list">'+''.join('<li>'+describe(n)+'</li>' for n in other)+'</ul></details>') if other else ''
    place = ' · '.join(filter(None, [region(row), row['formation']]))
    return f'''<article class="focus find" id="collection-{row['id']}">
        <p class="location">{e(place)}</p><h3>{e(row['name'])}</h3>
        <p>{when(row)} · <i>{e(', '.join(hit))}</i></p>{cross}{more}
        {link(pbdb('colls', row['id']), 'Collection data · PBDB '+str(row['id']))} ·
        {link('https://paleobiodb.org/data1.2/occs/list.json?coll_id='+str(row['id']), 'Fossil records (JSON)')}</article>'''


def publish(stage, rows, save):
    items = json.loads(Path(__file__).with_suffix('.json').read_text())
    labels = json.loads((stage/'plain-names.json').read_text())
    seen = set()
    for item in items:
        slug = item['slug']
        if (not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', slug) or slug in seen
                or not item['url'].startswith('https://')):
            raise ValueError('Invalid fossil highlight '+slug)
        seen.add(slug)
        hits = [r for r in rows if any(matches(n, item['taxon']) for n, _ in r['fossils'])]
        hits.sort(key=lambda r: (r['id'] != item['site'], region(r), r['name'], r['id']))
        # Stories refer to named finds. Stop for review if a future revision drops one.
        if not hits or hits[0]['id'] != item['site']:
            raise ValueError('Review the featured collection for '+slug)
        item.update(hits=hits, region=region(hits[0]))
    for i, item in enumerate(items):
        hits = item['hits']
        regions = Counter(region(r) for r in hits)
        first = {region(r): r['id'] for r in reversed(hits)}
        area = ' · '.join(link('#collection-'+str(first[k]), f'{k} ({v})') for k,v in regions.items())
        records = ''.join(record(r,item,items,labels) for r in hits)
        following = items[(i+1)%len(items)]
        rule = 'the genus and its named species' if ' ' not in item['taxon'] else 'the exact species name'
        body = f'''<p><i>{e(item["taxon"])}</i> · {link('../','All featured fossils')}</p>
        <p>{link(item['url'],item['source'])}</p>
        <h2>Where did it turn up?</h2><p><strong>{count(len(hits),'Canadian collection')}</strong> · {area}</p>
        <p>We looked for {rule} in this edition. Choose a province or territory to jump to its first record.
        A collection can include finds of different ages. Its dates describe the deposit and its names tell us what researchers recorded there.
        They cannot tell us how many animals lived there or whether they met.</p>
        {records}<div class="chips">{link('../','All featured fossils')}{link('../'+following['slug']+'/', 'Next · '+following['name']+' →')}{link('../../../nearby/', 'Search near a town')}</div>'''
        save(BASE+item['slug']+'/', item['name']+' · '+item['hook'], item['story'], body)
    gallery = ''.join(card(x,'./') for x in items)
    save(BASE, 'Famous fossils found in Canada',
         'Follow a fossil to a Canadian collection. Look for another familiar name in the same rocks and follow it to a different part of the country.',
         '<div class="famous">'+gallery+'</div><p>Each place on a card points to one example. Open the card for all matching collections in this edition.</p>')
    return '<div class="famous">'+''.join(card(x,'./'+BASE) for x in items[:3])+'</div>'
