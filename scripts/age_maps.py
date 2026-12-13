"""Cache the preset points. Preserve complete unit citations and map identifiers."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import urlopen
import json
import time

WEB = Path(__file__).resolve().parents[1] / "web"
URL = 'https://macrostrat.org/api/geologic_units/map'


def main():
    places = json.loads((WEB/'nearby-places.json').read_text())
    places += [dict(slug=r['name'].split(' ')[0].lower(),**r) for r in json.loads((WEB/'rock-places.json').read_text()) if r['name'].split(' ')[0].lower() not in {p['slug'] for p in places}]
    samples = []
    for point in places:
        url = URL + '?' + urlencode(dict(lat=point['latitude'],lng=point['longitude'],response='long'))
        for i in range(3):
            try:
                record = json.load(urlopen(url,timeout=25))
                break
            except OSError:
                if i==2: raise
                time.sleep(2)
        result=record['success']
        if result['v']!=2 or result['license']!='CC-BY 4.0':
            raise ValueError('Check map licence')
        result['data'] = [u for u in result['data'] if result['refs'].get(str(u['source_id']),'').strip()]
        print(point['slug'],len(result['data']),flush=True)
        if result['data']:
            samples.append(dict(**point,url=url,record=record,retrieved=datetime.now(timezone.utc).isoformat()))
        time.sleep(.35)
    if not any(s['slug']=='drumheller' for s in samples):
        raise ValueError('Missing worked example')
    (WEB / 'data' / 'age-maps.json').write_text(json.dumps(samples,ensure_ascii=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
