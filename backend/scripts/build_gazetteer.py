"""Rebuild app/gazetteer/places.tsv.gz from GeoNames (CC BY 4.0) and the web app's own city list.

Download cities1000.zip, admin1CodesASCII.txt and countryInfo.txt from
https://download.geonames.org/export/dump/ into a folder, then from backend/:
    python -m scripts.build_gazetteer <folder>
"""

import gzip
import re
import sys
import zipfile
from collections import defaultdict
from pathlib import Path
from statistics import median

from app.schemas import LatLng
from app.services.gazetteer import DATA, fold
from app.services.geo import distance_km

ALIASES = {  # other names people type for a country
    "US": ["usa", "us", "america"], "GB": ["uk", "great britain", "england"], "AE": ["uae"],
    "TR": ["turkey"], "CZ": ["czech republic", "czechia"], "KR": ["korea"], "NL": ["netherlands", "holland"],
    "MM": ["burma"], "LK": ["ceylon"], "CI": ["ivory coast"],
}


def region(points: list[tuple[float, float]]) -> tuple[float, float, int]:
    """Middle of a region's towns, and how far out nearly all of them are."""
    mid = LatLng(lat=round(median(p[0] for p in points), 3), lng=round(median(p[1] for p in points), 3))
    far = sorted(distance_km(mid, LatLng(lat=a, lng=b)) for a, b in points)
    return mid.lat, mid.lng, round(far[int(len(far) * 0.97)])


def main(src: Path) -> None:
    countries = {c[0]: c[4] for line in (src / "countryInfo.txt").read_text("utf-8").splitlines()
                 if line and not line.startswith("#") and (c := line.split("\t"))}
    admins = {c[0]: (c[1], c[2]) for line in (src / "admin1CodesASCII.txt").read_text("utf-8").splitlines()
              if (c := line.split("\t"))}
    rows, towns = [], defaultdict(list)
    people: dict[str, int] = defaultdict(int)
    raw = zipfile.ZipFile(src / "cities1000.zip").read("cities1000.txt").decode()
    for line in raw.splitlines():
        c = line.split("\t")
        name, ascii_name, cc, pop = c[1], c[2], c[8], int(c[14])
        lat, lng = round(float(c[4]), 3), round(float(c[5]), 3)
        admin = f"{cc}.{c[10]}"
        for key in (cc, admin):
            towns[key].append((lat, lng))
            people[key] += pop
        if c[7] in ("PPLX", "PPLH", "PPLQ", "PPLW"):  # districts, and places nobody lives in any more
            continue
        keys = {fold(ascii_name), fold(name)}
        if pop >= 100_000:
            keys |= {fold(a) for a in c[3].split(",") if a.isascii() and len(a) > 3 and not a.isupper()}
        for key in filter(None, keys):
            rows.append((key, "town", name, countries[cc], admins.get(admin, ("", ""))[1], lat, lng, pop, 0))
    for cc, country in countries.items():
        if towns[cc]:
            lat, lng, km = region(towns[cc])
            for key in {fold(country), *ALIASES.get(cc, [])}:
                rows.append((key, "country", country, country, "", lat, lng, people[cc], km))
    for code, (name, ascii_name) in admins.items():
        if towns[code]:
            lat, lng, km = region(towns[code])
            for key in {fold(name), fold(ascii_name)} - {""}:
                rows.append((key, "region", name, countries[code[:2]], ascii_name, lat, lng, people[code], km))
    # The planner's suggestions win over namesakes: "Manali, India" is the hill town, not the Chennai suburb.
    web = Path("../frontend/src/lib/places.ts").read_text("utf-8")
    curated = {}
    for line in re.search(r"DATA = `(.*?)`", web, re.S)[1].splitlines():
        country, *places = line.split("|")
        for name, lat, lng in (p.split(",") for p in places):
            curated[fold(name)] = (name, country, float(lat), float(lng))
    aliases = re.findall(r'"?([a-z][a-z ]*)"?: "([a-z ]+)"', re.search(r"ALIAS.*?= \{(.*?)\};", web, re.S)[1])
    for key, target in [(k, k) for k in curated] + aliases:
        name, country, lat, lng = curated[target]
        rows.append((key, "known", name, country, "", lat, lng, 0, 0))
    text = "".join("\t".join(map(str, r)) + "\n" for r in sorted(set(rows)))
    DATA.write_bytes(gzip.compress(text.encode(), 9, mtime=0))
    print(f"{len(rows)} rows, {DATA.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
