"""Generate six sourced locality comparisons and one editable national search."""

from collections import Counter
import json
from math import radians, sin, cos, asin, sqrt
from xml.etree import ElementTree as ET
from profiles import age, e, link, pbdb


def km(place, row):
    lat1, lat2 = map(radians, [place["latitude"], row["latitude"]])
    delta = radians(row["longitude"] - place["longitude"])
    square = sin((lat2 - lat1) / 2) ** 2 + cos(lat1) * cos(lat2) * sin(delta / 2) ** 2
    return 12742 * asin(min(1, sqrt(square)))


def nearby(rows, place):
    distances = ((km(place, row), row) for row in rows)
    return sorted(
        ((distance, row) for distance, row in distances if distance <= place["radius"]),
        key=lambda pair: (pair[0], pair[1]["id"]),
    )


def source_table(matches):
    lines = []
    for distance, row in matches:
        labels = (
            ", ".join(name for name, _ in row["fossils"][:3]) or "No identifications"
        )
        lines.append(
            f"<tr><td>{link(pbdb('colls',row['id']),row['name'])}</td><td>{distance:.1f}</td><td>{e(age(row['older'],row['younger']))}</td><td>{row['count']:,}</td><td>{e(labels)}</td></tr>"
        )
    return (
        '<div class="nearby-scroll"><table><thead><tr><th>PBDB collection</th><th>Distance (km)</th><th>Published age</th><th>Occurrences</th><th>Frequent fossil names</th></tr></thead><tbody>'
        + "".join(lines)
        + "</tbody></table></div>"
    )


def publish_nearby(stage, base, sitemap):
    rows = json.loads((stage / "data/nearby.json").read_text())
    status = json.loads((stage / "data/nearby-status.json").read_text())
    places = json.loads((stage / "nearby-places.json").read_text())
    if (
        not places
        or len({p["slug"] for p in places}) != len(places)
        or len(rows) != status["collections"]
        or sum(r["count"] for r in rows) != status["occurrences"]
    ):
        raise ValueError("National index, routes or manifest totals disagree")
    guide = (
        "Sources: "
        + link("https://paleobiodb.org/", "Paleobiology Database and contributors")
        + " · "
        + link("https://paleobiodb.org/data1.2/", "PBDB Data Service")
        + " · "
        + link("https://doi.org/10.1017/pab.2015.39", "Peters & McClennen (2016)")
    )
    for_index = []

    def save(route, title, description, body, script=""):
        root = "../" * route.count("/")
        canonical = base + route
        file = stage / route / "index.html"
        file.parent.mkdir(exist_ok=True, parents=True)
        content = f"""<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} · Fossil Neighbours</title><meta name="description" content="{e(description)}"><link rel="canonical" href="{e(canonical)}"><meta name="theme-color" content="#46352a"><link rel="icon" type="image/svg+xml" href="{root}fossil.svg"><link rel="stylesheet" href="{root}style.css?v=2"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script>{script}</head>
<body data-tool="fossilneighbours" class="profile"><a class="skip" href="#main">Skip to fossil collections</a><header><nav><a class="brand" href="{root}"><img src="{root}fossil.svg" alt="" width="44" height="44">Fossil Neighbours</a>{link(root+'records/','All fossil profiles')}{link('https://coolcode.ca/','CoolCode.ca')}</nav></header>
<main id="main"><h1>{e(title)}</h1><p>{e(description)}</p><p data-coolcode-commitments><small>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></small></p>
{body}<footer><p>Canadian PBDB records retrieved {e(status['retrieved'])}. Distances are great-circle estimates from the chosen point to the collection coordinates as recorded. Locality precision and the amount of published research vary. Ma means millions of years before present.</p><p>{guide}</p>
<p>{link('https://coolcode.ca/cratershelf/','Canadian impact structures')} · {link('https://coolcode.ca/coalbelow/','Nova Scotia coal workings')}</p></footer></main></body></html>"""
        file.write_text(content)
        ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = canonical

    from famous import publish
    featured = publish(stage, rows, save)
    tour = '<p>'+link('../records/famous/', 'Famous Canadian fossils · T. rex, mammoths and more')+'</p>'
    for place in places:
        matches = nearby(rows, place)
        if not matches:
            raise ValueError("No collections for configured place " + place["name"])
        count = sum(row["count"] for _, row in matches)
        names = Counter()
        for _, r in matches:
            names.update(dict(r["fossils"]))
        route = f"records/nearby/{place['slug']}/"
        title = f"Fossils within {place['radius']} km of {place['name']}"
        desc = f"The Paleobiology Database records {len(matches):,} collections with {count:,} fossil occurrences within {place['radius']} km of {place['name']}. Compare geological ages, identifications and source records."
        examples = "".join(
            f"<li>{e(name)} · {number:,} occurrence records</li>"
            for name, number in names.most_common(8)
        )
        body = f"""<p>{link("../../../nearby/?place="+place["slug"],"Explore this radius and filter every matching collection")}</p>
<h2>Nearest recorded collections</h2><p>Circle centred at {place['latitude']:g}°, {place['longitude']:g}°. The table shows the first {min(len(matches),8)} collections by distance. Each collection links to its PBDB source.</p>{source_table(matches[:8])}
<h2>Frequently recorded fossil names</h2><p>Ranked by the number of occurrence records in these collections, using the accepted taxon name where available and the reported identification otherwise. Names include multiple taxonomic ranks.</p><ul>{examples}</ul>"""
        save(route, title, desc, body)
        for_index.append((place, route, len(matches), count))
    directory = (
        "<ul>"
        + "".join(
            f'<li>{link("../"+route,place["name"])} · {len_} collections · {n:,} occurrences</li>'
            for place, route, len_, n in for_index
        )
        + "</ul>"
    )
    default = places[0]
    opts = "".join(
        f'<option value="{e(p["slug"])}">{e(p["name"])}</option>' for p in places
    )
    form = f"""<form id="near-search"><label>Starting point<select id="n-place">{opts}<option value="">Custom coordinates</option></select></label>
<details id="n-coordinates"><summary>Use your own coordinates</summary><label>Latitude<input id="n-lat" type="number" min="-90" max="90" step="any" required value="{default['latitude']}"></label>
<label>Longitude<input id="n-lon" type="number" min="-180" max="180" step="any" required value="{default['longitude']}"></label></details>
<label>Radius (km)<input id="n-radius" type="number" min="0.1" max="20020" step="any" required value="{default['radius']}"></label>
<label>Place, fossil or rock layer<input type="search" id="n-query" placeholder="Try Albertosaurus"></label>
<label>Millions of years ago<input id="n-age" type="number" min="0" step="any" placeholder="Any age"></label><label>Sort by<select id="n-sort"><option value="distance">Nearest</option><option value="oldest">Oldest age bound</option><option value="youngest">Youngest age bound</option></select></label>
<button type="submit">Find fossil collections</button></form>"""
    body = f"""{form}<section id="matches"><h2>What turned up nearby?</h2>
<p id="n-story"></p><p>Open a name to see all the fossils reported together. A published location does not imply public access.</p>
<div id="n-picks" class="chips"></div><p id="n-status" role="status">Nearest collections to {e(default["name"])}.</p><div id="n-results">{source_table(nearby(rows,default)[:5])}</div><div class="nearby-buttons"><button type="button" id="n-prev" disabled>Previous</button><button type="button" id="n-next" disabled>Next</button></div></section>
<p>{status["collections"]:,} Canadian collections · {status["occurrences"]:,} published identifications · retrieved {e(status["retrieved"])}. Coordinates and filters stay on your device. We added everyday descriptions for selected fossils. Searches also match scientific names.</p>
<h2>Fossil collections by place</h2>{directory}"""
    save(
        "nearby/",
        "What fossils turned up near you?",
        "Choose a town or enter coordinates. The search starts with the area around your chosen point. Change the distance or try a name such as Albertosaurus.",
        tour + body,
        '<script type="module" src="../nearby.mjs?v=3"></script>',
    )
    return tour + "<h2>Nearby fossil collections</h2>" + directory, featured
