"""Cities, regions and countries, shipped with the app so that finding a destination never depends on
someone else's server. Data: GeoNames (CC BY 4.0); rebuilt by scripts/build_gazetteer.py."""

import gzip
import re
import unicodedata
from pathlib import Path

from ..schemas import Place

DATA = Path(__file__).parent.parent / "gazetteer" / "places.tsv.gz"
CITY = 100_000  # a city this big is what people mean by its name; smaller namesakes are a guess


def fold(s: str) -> str:
    s = unicodedata.normalize("NFKD", s.replace("ø", "o").replace("Ø", "O")).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", s.lower()).split())


def _rows(*keys: str) -> list[list[str]]:
    # ponytail: scans the file (about 0.1 s) rather than holding it in a small server's memory.
    starts = tuple(f"{k}\t" for k in keys)
    with gzip.open(DATA, "rt", encoding="utf-8") as f:
        return [line.rstrip("\n").split("\t") for line in f if line.startswith(starts)]


def find(typed: str) -> tuple[Place, bool] | None:
    """The best match and whether it is a sure one, for "Sri Lanka", "Kerala", "Ella, Sri Lanka" or
    "Paris, Texas". None when nothing here has that name (in that country or state)."""
    head, *rest = [p for p in map(fold, typed.split(",")) if p] or [""]
    if not head:
        return None
    where = rest[-1] if rest else None
    rows = _rows(head, *([where] if where else []))
    found = [r for r in rows if r[0] == head]
    if where:
        nations = {r[2] for r in rows if r[0] == where and r[1] == "country"}
        found = [r for r in found if r[1] != "country" and (r[3] in nations or fold(r[4]) == where
                                                          or fold(r[3]) == where)]

    def rank(r: list[str]) -> tuple[int, int]:
        big = r[1] == "town" and int(r[7]) >= CITY
        return (4 if r[1] == "known" else 3 if r[1] == "country" else 2 if big else 1 if r[1] == "region" else 0,
                int(r[7]))

    if not found:
        return None
    best = max(found, key=rank)
    place = Place(name=best[2], country=best[3], lat=float(best[5]), lng=float(best[6]),
                  radius_km=float(best[8]) or None)
    alone = bool(where) and len({(r[5], r[6]) for r in found}) == 1
    return place, rank(best)[0] > 0 or alone
