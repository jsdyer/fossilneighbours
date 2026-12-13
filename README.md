# Fossil Neighbours

[Explore the fossil collections](https://coolcode.ca/fossilneighbours/)

<!-- coolcode:guide -->
Start at Scotty’s T. rex site in Saskatchewan and follow Triceratops to other Canadian collections. In Yukon, look for the woolly mammoth, mastodon and giant beaver in one Old Crow River collection. Pick a town to search nearby finds or compare the ages of the Joggins and Haslam rocks. Open Compare rock maps to check whether the mapped rock matches a fossil collection’s age and compare it with another point worldwide.
In Geological time machine, choose Drumheller and the Horseshoe Canyon Formation. Search for Albertosaurus or move the slider through the age of the layer. Switch to a rock unit in another country to see which Canadian finds overlap its age.
<!-- /coolcode:guide -->

## Familiar fossils

[Explore the 13 featured fossils](https://coolcode.ca/fossilneighbours/records/famous/). Each page opens with a question and a source for the story. Follow a second featured fossil from any shared collection, expand its other names or check the original PBDB data. The gallery and all of its records work without JavaScript. Its regional totals combine the source spelling “Brithish Columbia” with British Columbia. The linked source keeps the original spelling.

Edit `scripts/famous.json` to add a story, source, taxon and featured PBDB collection ID. The offline build matches the national index by full species name, or genus alone and names beginning with that genus followed by a space. Counts describe distinct matching collections in this edition. The named starting collection appears first. A missing starting match stops the build for editorial review. Recheck descriptions and shared names after changes in source identifications. Keep the first three entries aligned with the homepage introduction. The original town and formation searches remain separate.


## Starting with a fossil

Try [Hylonomus lyelli](https://coolcode.ca/fossilneighbours/?formation=Joggins&collection=28069&identification=Hylonomus+lyelli#record-heading), [Traskasaura](https://coolcode.ca/fossilneighbours/?formation=Haslam&collection=27722&identification=Traskasaura#record-heading) or [Albertosaurus near Drumheller](https://coolcode.ca/fossilneighbours/nearby/?place=drumheller&fossil=Albertosaurus#matches). These links preselect records. The interactive searches stay on your device. The national page reads optional `place` and `fossil` parameters. It never writes coordinates into the URL.

The everyday labels in `web/plain-names.json` are short editorial descriptions for selected scientific names. They supplement both searches and the collection profiles. An exact match takes priority over the first word of the accepted name. A broad search such as “dinosaur” can miss records without a label. Retain the scientific terms for precise searches. To extend the list, check the identification and published source, add the full name or genus and a short description, then rebuild and check the search. See the [Nova Scotia account of Hylonomus](https://novascotia.ca/NATR/MEB/DATA/pubs/mu/muv19n3.pdf#page=3), [Courtenay Museum on Traskasaura](https://www.courtenaymuseum.ca/traskasaura-a-brand-new-genus-and-species/) and [Royal Tyrrell Museum on Albertosaurus](https://www.tyrrellmuseum.com/sites/default/files/media/RTMP_LearningLounge_FactSheet2019.pdf#page=2).

The two rock comparison starters follow the matching accepted names in each edition. The national starter uses the configured Drumheller radius. The time strips span the oldest and youngest reported bounds in each formation, including possible gaps. All use the same scale ending today, with a five-pixel minimum mark for legibility. Overlap only establishes a possible overlap in age. Up to six comparison collections appear for each filter. The original collection names, environment labels, references and identifiers remain available in the source details and profiles.

## Reading the records

The formation view counts PBDB occurrence IDs, distinct collection IDs, and distinct nonzero accepted taxon IDs separately. One occurrence represents a published identification at a collection. A collection can contain several records of the same taxon, and an accepted taxon can be at genus, family or another rank. Identifications without an accepted taxon ID remain searchable and do not enter the accepted-taxon count. The database reflects the literature entered to date and sampling effort varies.

Choose a collection to read its occurrence records and source papers. Select “All collections in the starting formation” to search all its collections by identification or by an age that falls inside a recorded interval, including the bounds. Ages are the older and younger bounds assigned by the Paleobiology Database in millions of years before present. Overlap does not establish that two finds lived at the same moment. The environment filter requires identical, nonempty PBDB environment labels. “Marine indet.” and other broad labels retain their original meaning.

## Nearby fossil search across Canada

The [national search](https://coolcode.ca/fossilneighbours/nearby/) accepts any latitude, longitude and radius up to 20,020 km. Distance uses each collection’s published modern coordinates and a 6,371 km spherical Earth. Age filters include both geological bounds. Text matches collection names, formation, source region labels and fossil names. Fossil-name counts ordinarily use the accepted taxon name, falling back to the reported identification if no accepted name is available. A name can represent a family or genus as well as a species. The result count for a matched collection includes all of its occurrences. Spatial precision and database coverage vary. A coordinate in a scientific publication does not establish public access to a site.

The source downloads include [all Canadian collections](https://paleobiodb.org/data1.2/colls/list.json?cc=CA&show=loc,strat&limit=all) and [all Canadian occurrences](https://paleobiodb.org/data1.2/occs/list.json?cc=CA&limit=all). Each national collection links to its PBDB record, with published source information and identifiers. The national harvest reconciles every occurrence against its collection’s reported count and writes a separate success date and coverage totals to `data/nearby-status.json`. The nearby search and rock comparison load the national index on demand. Coordinates and filter text stay on the device.

## Compare rock maps

Choose [Compare rock maps](https://coolcode.ca/fossilneighbours/#rocks-28069) from the header, the selected formation collection or any interactive nearby result. Start at Joggins or filter the Canadian index by formation, published fossil name, collection, region or ID. The selector shows 50 matches at a time. Change the comparison point to Glasgow, Vancouver, Edinburgh or any public decimal coordinate and press **Compare maps**. The two map menus change layers without another request.

The strips compare the published PBDB fossil interval with the ages of the two selected map units. Each shared interval uses the smaller older bound and the larger younger bound, including a shared endpoint. Missing ages remain unknown. A modern map can show younger cover over an older fossil bed. Scale, location precision and depositional history matter. An overlap alone cannot establish a shared rock formation, habitat or fossils at the second location.

**Reusable public API** — [Macrostrat v2 geologic map units](https://www.macrostrat.org/docs/data-services), anonymous `GET https://macrostrat.org/api/geologic_units/map?lat=45.698612&lng=-64.451385&response=long`. Read `success.data` by modern decimal latitude and longitude. Keep `map_id`, `name`, `lith`, `descrip`, `scale`, the `b_age` and `t_age` bounds in Ma and link `source_id` to `success.refs`. This adapter can supply point geology for other educational maps. Follow [Macrostrat attribution guidance](https://macrostrat.org/about), cite the original source maps shown with each unit, and retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) with changes identified. The app formats and compares the age bounds independently. Browser-origin requests worked without a key or signup on 2026-12-12.

The monthly Canadian index remains local. Map queries run only when requested. They send the selected PBDB coordinates and the comparison coordinates to Macrostrat, omitting credentials and referrer. They never send fossil searches or the nearby search origin. No custom coordinates are written to the URL. A direct link such as `#rocks-28069` sets only a public PBDB ID. If a new request fails the prior display remains labelled.

## Expand or customize

Add public map comparison presets to `web/rock-places.json` with `name`, `latitude` and `longitude`. The first starts selected. Point and age validation lives in `web/rock-model.mjs`. The live view in `web/rocks.mjs` opens the national collection index on demand. These changes require only the offline build and normal Pages publish.

Edit `web/nearby-places.json` to add a named starting point and a static results page under `records/nearby/<slug>/`. Set a unique slug, label, decimal latitude and longitude, and radius in kilometres. The default example is the first place listed. Run the offline build to regenerate the saved comparisons. To extend the separate formation-comparison mode, edit the formation/province pairs in `scripts/refresh.py`, refresh both data products, test, then push to main. The existing monthly collector updates both editions without keys.

## Fossil profiles

The [profile directory](https://coolcode.ca/fossilneighbours/records/) includes each focal formation and every collection in the published snapshot. Collection URLs use their stable PBDB collection IDs. Each page lists reported fossils, accepted names, source papers, and selected collections with overlapping age bounds. A reverse link on an age neighbour opens the focal collection that led to it. Up to three additional collections share the most distinct nonzero accepted taxon IDs in this edition, with ties resolved by collection name and ID. The comparison counts database identifications across all ranks. A shared name alone does not establish a shared formation, environment or age.

The offline build regenerates the profile directory and native sitemap from the same source snapshot as the interactive search. On the fifth of each month at 07:27 UTC the refresh workflow is scheduled to fetch the PBDB data. Every published profile displays the successful retrieval date and opens the appropriate collection or formation in the explorer.

## Coverage and sources

The formation presets include Canadian PBDB collections explicitly assigned to Joggins in Nova Scotia and Haslam in British Columbia. For every focal collection, the refresh searches all Canadian collections overlapping its age range. Collections from a different or unnamed formation qualify when their numerical age intervals overlap for a positive duration. The tool retains up to six age peers and, separately, up to six peers with the same recorded environment. It ranks by the sum of absolute differences between the two older and two younger bounds, breaking ties by collection ID. The local snapshot includes all occurrence records returned for the selected collection IDs. The Joggins and Haslam formations have different geological ages.

Source data come from the [Paleobiology Database and its contributors](https://paleobiodb.org/), through version 1.2 of the [PBDB Data Service](https://paleobiodb.org/data1.2/). Each displayed record links to its PBDB identifier, with DOI links provided where available. [Peters & McClennen (2016)](https://doi.org/10.1017/pab.2015.39) describe the data service. See the [Joggins coal map](https://coolcode.ca/coalbelow/) for mine workings and seams. Searches and selections run on the device and are never stored. External links open the referenced sites.

## Build and refresh

Use Python 3.12 or later. Run `python3 scripts/refresh.py` to fetch source data. Run `python3 scripts/build.py` for an offline build from the checked-in snapshot. Scheduled monthly and manually dispatched refresh jobs retrieve and validate fresh data before deployment. The displayed retrieval date records that successful fetch. Failed refreshes leave the previously published deployment available.

Run `node --test tests/*.test.mjs` and `python3 -m unittest discover -s tests -v`. Run `python3 tests/browser_smoke.py` with Playwright Chromium installed, or set `CHROMIUM_PATH` to a compatible Chromium binary.

<!-- schedule-reliability -->
## Schedule reliability

Public GitHub repositories can have scheduled workflows disabled after 60 days of inactivity. A separate weekly [schedule guard](.github/workflows/schedule-guard.yml) calls GitHub's enable-workflow API for an explicit list of refresh workflows and itself. It can restore workflows disabled for inactivity, preserves manually disabled workflows, and runs independently of collection failures.

This is an interim mitigation, not a scheduling guarantee: GitHub does not document active-workflow renewal as a permanent exemption, and scheduled runs can be delayed or dropped. A scheduler on our own Linux server is the planned independent trigger. The guard does not collect data, create dummy commits, or change source/check timestamps; successful collection and published data freshness still need monitoring.
<!-- /schedule-reliability -->

## [Geological time machine](https://coolcode.ca/fossilneighbours/#ages)

Choose a saved map point or enter public coordinates. Maps from [Macrostrat](https://macrostrat.org/) use CC BY 4.0. Source references, map IDs, geographic scale labels and retrieval times remain with each unit. The existing public PBDB collection index supplies Canadian ranges, approximate coordinates, names and original collection links. A map offers context, not access or prospecting guidance.

Age comparisons in Ma include both bounds. Whole-range mode includes every Canadian collection with an intersecting published age range. Each of the 31 equally spaced positions counts collections containing that age, including broad dates, in the filtered result. Map units without numerical bounds or citations are omitted. The regional filter consolidates clear spelling variants and older names. The original wording appears on changed entries. Multi-region and unclear rows stay in the results without counting toward the number of individually named provinces and territories. Counts describe database coverage, never abundance. Modern great-circle distances sort the matching records. World locations compare to Canadian collections throughout.

Run `python3 scripts/age_maps.py` to update the saved points in `web/data/age-maps.json` from `nearby-places.json` and `rock-places.json`. Use unique first words for additional international names. This historical edition is independent of PBDB updates. Preset comparisons place filters, unit and age in the shareable URL fragment. Custom coordinate lookup sends only the entered point to Macrostrat on explicit submission and stays out of the shared URL. It never uploads fossil search text.
