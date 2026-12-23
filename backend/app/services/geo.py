"""Finding places. Cities, regions and countries come from the gazetteer shipped with the app, so a trip
can always be planned. Everything else asks free public services in turn: Photon, Geoapify (if a key
is set), OpenStreetMap's Nominatim, then Wikipedia. Shared hosts are often refused by the public
OpenStreetMap servers, so one that fails is left alone for a few minutes and the next one answers.

Answers (including "not found") are cached in the database. Each service gets one request at a time,
and Nominatim at most one per second, as its usage policy asks.
"""

import asyncio
import logging
import math
import re
import time
import unicodedata
from collections import defaultdict
from difflib import SequenceMatcher
from typing import Any

import httpx
from sqlalchemy.orm import Session, sessionmaker

from ..config import Settings
from ..models import GeocodeCache
from ..schemas import LatLng, Place
from . import gazetteer

log = logging.getLogger("puja.geo")


class GeoUnavailable(Exception):
    """The geocoder could not be reached; the place was not checked (not the same as not found)."""


def distance_km(a: LatLng, b: LatLng) -> float:
    la1, lo1, la2, lo2 = map(math.radians, (a.lat, a.lng, b.lat, b.lng))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(h))


def place_key(name: str) -> str:
    """'Café Chocolatti, Calangute' and 'Cafe Chocolatti, Anjuna' are one place: drop the area after
    the comma, accents, punctuation and a leading 'the'."""
    s = unicodedata.normalize("NFKD", name.split(",")[0]).encode("ascii", "ignore").decode().lower()
    s = " ".join(re.sub(r"[^a-z0-9]+", " ", s).split())
    return s.removeprefix("the ")


def same_place(a: str, b: str) -> bool:
    """Exact after normalising, one name extending the other ('Fat Fish' / 'Fat Fish Goa'), the same
    words in another order ('Hotel Pearl Palace' / 'Pearl Palace Hotel'), or a near spelling
    ('Club Cabana' / 'Club Cubana')."""
    a, b = place_key(a), place_key(b)
    return (a == b or a.startswith(b + " ") or b.startswith(a + " ")
            or sorted(a.split()) == sorted(b.split())
            or SequenceMatcher(None, a, b).ratio() >= 0.85)


BACKOFF_S = 300


def _extent_km(box: list | None) -> float | None:
    """Half the diagonal of Nominatim's [south, north, west, east] box: how far out a region reaches."""
    try:
        south, north, west, east = map(float, box)
        return round(distance_km(LatLng(lat=south, lng=west), LatLng(lat=north, lng=east)) / 2, 1)
    except (TypeError, ValueError):
        return None


class Geocoder:
    def __init__(self, http: httpx.AsyncClient, settings: Settings, sm: sessionmaker[Session]):
        self.http, self.s, self.sm = http, settings, sm
        self._locks: dict[str, asyncio.Lock] = defaultdict(asyncio.Lock)
        self._down_until: dict[str, float] = {}
        self._last_nominatim = 0.0
        self.status: dict[str, str] = {}  # each service's last answer, shown by /api/health/ready

    def _cache_get(self, key: str) -> tuple[bool, dict | None]:
        with self.sm() as db:
            row = db.get(GeocodeCache, key)
            return (row is not None, row.result if row else None)

    def _cache_put(self, key: str, result: dict | None) -> None:
        with self.sm() as db:
            db.merge(GeocodeCache(key=key, result=result))
            db.commit()

    async def _get(self, service: str, url: str, params: dict) -> Any:
        """One request to a lookup service, or GeoUnavailable at once if it failed a moment ago."""
        async with self._locks[service]:
            if time.monotonic() < self._down_until.get(service, 0):
                raise GeoUnavailable
            if service == "nominatim":
                await asyncio.sleep(max(0.0, 1.0 - (time.monotonic() - self._last_nominatim)))
            try:
                r = await self.http.get(url, params=params)
                r.raise_for_status()
                data = r.json()
            except (httpx.HTTPError, ValueError) as exc:
                code = exc.response.status_code if isinstance(exc, httpx.HTTPStatusError) else 0
                if code in (400, 404, 413, 414, 422):  # this one search is at fault, not the service
                    log.info("%s rejected a search: HTTP %d", service, code)
                    raise GeoUnavailable from exc
                why = f"HTTP {code}" if code else type(exc).__name__
                log.warning("%s failed: %s; skipping it for %d s", service, why, BACKOFF_S)
                self.status[service] = why
                self._down_until[service] = time.monotonic() + BACKOFF_S
                raise GeoUnavailable from exc
            finally:
                if service == "nominatim":
                    self._last_nominatim = time.monotonic()
            self.status[service] = "ok"
            return data

    async def _nominatim(self, params: dict) -> list[dict]:
        return await self._get("nominatim", f"{self.s.nominatim_url}/search",
                               {"format": "jsonv2", "accept-language": "en", **params})

    async def _photon(self, name: str, center: LatLng, radius: float) -> list[LatLng]:
        data = await self._get("photon", f"{self.s.photon_url}/api/",
                               {"q": name, "lat": center.lat, "lon": center.lng, "limit": 5, "lang": "en"})
        return [LatLng(lat=f["geometry"]["coordinates"][1], lng=f["geometry"]["coordinates"][0])
                for f in data.get("features", [])]

    async def _geoapify(self, name: str, center: LatLng, radius: float) -> list[LatLng]:
        if not self.s.geoapify_key:
            raise GeoUnavailable
        spot = f"{center.lng},{center.lat}"
        data = await self._get("geoapify", "https://api.geoapify.com/v1/geocode/search", {
            "text": name, "filter": f"circle:{spot},{radius * 1000:.0f}", "bias": f"proximity:{spot}",
            "limit": 5, "format": "json", "lang": "en", "apiKey": self.s.geoapify_key})
        # Geoapify offers the nearest thing it knows, such as the city, when it doesn't know the place.
        return [LatLng(lat=r["lat"], lng=r["lon"]) for r in data.get("results", [])
                if r.get("name") and same_place(r["name"], name)]

    async def _nominatim_near(self, name: str, center: LatLng, radius: float) -> list[LatLng]:
        dlat = radius / 111
        dlng = dlat / max(math.cos(math.radians(center.lat)), 0.2)
        box = f"{center.lng - dlng},{center.lat + dlat},{center.lng + dlng},{center.lat - dlat}"
        rows = await self._nominatim({"q": name, "limit": 5, "bounded": 1, "viewbox": box})
        return [LatLng(lat=float(r["lat"]), lng=float(r["lon"])) for r in rows]

    async def _wikipedia(self, name: str, center: LatLng | None = None, radius: float = 0) -> list[LatLng]:
        """Sights and towns with an article of that name. Most cafes and hotels have none, so finding
        nothing here means the place wasn't checked, not that it doesn't exist."""
        nearby = f"nearcoord:{radius:.0f}km,{center.lat},{center.lng} " if center else ""
        data = await self._get("wikipedia", self.s.wikipedia_api, {
            "action": "query", "format": "json", "formatversion": 2, "generator": "search",
            "gsrsearch": nearby + name.replace(":", " "), "gsrlimit": 5, "prop": "coordinates|redirects",
            "colimit": "max", "rdlimit": "max"})
        pages = sorted(data.get("query", {}).get("pages", []), key=lambda p: p.get("index", 99))
        found = [LatLng(lat=p["coordinates"][0]["lat"], lng=p["coordinates"][0]["lon"]) for p in pages
                 if p.get("coordinates") and any(
                     SequenceMatcher(None, place_key(t), place_key(name)).ratio() >= 0.9
                     for t in [p["title"], *(r["title"] for r in p.get("redirects", []))])]
        if not found:
            raise GeoUnavailable
        return found

    async def city(self, name: str) -> Place | None:
        """Locate a city or region; None means it doesn't exist. Raises GeoUnavailable on an outage."""
        local = await asyncio.to_thread(gazetteer.find, name)
        if local and local[1]:
            return local[0]
        key = f"city2:{name.strip().lower()}"[:400]
        hit, cached = await asyncio.to_thread(self._cache_get, key)
        if hit:
            return Place(**cached) if cached else None
        try:
            rows = await self._nominatim({"q": name, "limit": 1, "addressdetails": 1})
        except GeoUnavailable:  # the next best answer, not cached, so a better one can replace it
            if local:
                return local[0]
            spot = (await self._wikipedia(name))[0]
            return Place(name=name.split(",")[0].strip(), lat=spot.lat, lng=spot.lng)
        place = None
        if rows:
            row = rows[0]
            place = Place(
                name=row.get("name") or name.strip(),
                country=row.get("address", {}).get("country"),
                lat=float(row["lat"]),
                lng=float(row["lon"]),
                radius_km=_extent_km(row.get("boundingbox")),
            )
        await asyncio.to_thread(self._cache_put, key, place.model_dump() if place else None)
        return place

    def _radius(self, center: LatLng) -> float:
        # "Kerala" is 300 km from its middle to its ends; "Jaipur" keeps the ordinary city radius.
        return max(self.s.verify_radius_km, min(getattr(center, "radius_km", None) or 0, self.s.max_region_km))

    async def near(self, name: str, center: LatLng) -> LatLng | None:
        """Find a named place within the verification radius of `center`.

        A service that doesn't know the place isn't the last word: the next one is asked. Raises
        GeoUnavailable when no service answers (the place is unchecked, not missing)."""
        radius = self._radius(center)
        key = f"poi2:{center.lat:.2f},{center.lng:.2f},{radius:.0f}:{name.strip().lower()}"[:400]
        hit, cached = await asyncio.to_thread(self._cache_get, key)
        if hit:
            return LatLng(**cached) if cached else None
        answered, found = False, None
        for service in (self._photon, self._geoapify, self._nominatim_near, self._wikipedia):
            try:
                points = await service(name, center, radius)
            except (GeoUnavailable, KeyError, IndexError, TypeError):
                continue
            answered = True
            if found := next((p for p in points if distance_km(p, center) <= radius), None):
                break
        if not answered:
            raise GeoUnavailable
        await asyncio.to_thread(self._cache_put, key, found.model_dump() if found else None)
        return found
