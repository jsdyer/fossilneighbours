"""Build a joined, national PBDB collection and fossil-name index for local search."""

from collections import Counter, defaultdict
from datetime import datetime, timezone
import gzip
import json
from math import isfinite
from pathlib import Path
from time import sleep
from urllib.request import Request, urlopen

BASE = "https://paleobiodb.org/data1.2/"
SOURCES = {
    "collections": BASE + "colls/list.json?cc=CA&show=loc,strat&limit=all",
    "occurrences": BASE + "occs/list.json?cc=CA&limit=all",
}


def number(oid, prefix):
    kind, value = oid.split(":")
    if kind != prefix or int(value) < 1:
        raise ValueError(f"Unexpected PBDB identifier {oid}")
    return int(value)


def load(url):
    for attempt in range(3):
        try:
            with urlopen(
                Request(
                    url,
                    headers={
                        "User-Agent": "CoolCode Fossil Neighbours (+https://coolcode.ca/fossilneighbours/)"
                    },
                ),
                timeout=150,
            ) as stream:
                payload = json.load(stream)
            if (
                payload.get("errors")
                or payload.get("warnings")
                or not payload["records"]
            ):
                raise ValueError("Missing or incomplete PBDB results")
            return payload["records"]
        except OSError:
            if attempt == 2:
                raise
            sleep(3 * (attempt + 1))


def compile_catalogue(collections, occurrences):
    """Reconcile national extracts before persisting a new check date."""
    seen = set()
    names = defaultdict(Counter)
    for row in occurrences:
        identifier = number(row["oid"], "occ")
        cid = number(row["cid"], "col")
        display = row.get("tna") or row.get("idn")
        if identifier in seen or not display:
            raise ValueError("Duplicate occurrence or missing fossil name")
        seen.add(identifier)
        names[cid][display] += 1
    output = []
    collection_ids = set()
    for row in collections:
        cid = number(row["oid"], "col")
        if cid in collection_ids or row["cc2"] != "CA":
            raise ValueError("Non-Canadian or duplicate PBDB collection")
        collection_ids.add(cid)
        lat, lon = float(row["lat"]), float(row["lng"])
        older, younger = float(row["eag"]), float(row["lag"])
        if not (
            -90 <= lat <= 90
            and -180 <= lon <= 180
            and isfinite(older)
            and 0 <= younger <= older
        ):
            raise ValueError("Invalid PBDB locality or geological age")
        labels = names.pop(cid, {})
        count = sum(labels.values())
        if count != int(row["noc"]):
            raise ValueError(f"Occurrence count mismatch in PBDB collection {cid}")
        output.append(
            dict(
                id=cid,
                name=row["nam"],
                province=row.get("stp", "").strip(),
                formation=row.get("sfm", ""),
                latitude=lat,
                longitude=lon,
                older=older,
                younger=younger,
                interval=" – ".join(
                    dict.fromkeys(v for v in (row["oei"], row.get("oli")) if v)
                ),
                reference=number(row["rid"], "ref"),
                count=count,
                fossils=sorted(labels.items(), key=lambda p: (-p[1], p[0])),
            )
        )
    if names or not seen or not output:
        raise ValueError("National PBDB extracts have unmatched or empty results")
    return sorted(output, key=lambda row: row["id"])


def collect():
    return compile_catalogue(load(SOURCES["collections"]), load(SOURCES["occurrences"]))


def publish(rows, out, retrieved=None):
    summary = dict(
        retrieved=retrieved or datetime.now(timezone.utc).date().isoformat(),
        collections=len(rows),
        occurrences=sum(r["count"] for r in rows),
    )
    # A public source can serve a valid truncated page. Require review for large losses.
    status = out / "nearby-status.json"
    if status.exists():
        old = json.loads(status.read_text())
        for key in ("collections", "occurrences"):
            if summary[key] < 0.9 * old[key]:
                raise ValueError(
                    f"National PBDB {key} fell by over 10%; inspect the source"
                )
    archive = out / "nearby.json.gz"
    packed = gzip.compress(
        json.dumps(rows, ensure_ascii=False, separators=(",", ":")).encode(), mtime=0
    )
    temp = archive.with_suffix(".tmp")
    temp.write_bytes(packed)
    temp.replace(archive)
    temp = status.with_suffix(".tmp")
    temp.write_text(json.dumps(summary, indent=2) + "\n")
    temp.replace(status)
    return summary
