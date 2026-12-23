import re

import httpx
import pytest
import respx

from app.config import Settings
from app.db import make_engine, make_sessionmaker
from app.main import run_migrations
from app.schemas import LatLng
from app.services.gazetteer import find
from app.services.geo import Geocoder, GeoUnavailable

from .conftest import register, trip_body, wait_ready

KANDY = LatLng(lat=7.29, lng=80.64)


@pytest.fixture
async def geo(tmp_path):
    url = f"sqlite:///{tmp_path / 'g.db'}"
    run_migrations(url)
    async with httpx.AsyncClient() as http:
        yield Geocoder(http, Settings(_env_file=None), make_sessionmaker(make_engine(url)))


@pytest.mark.parametrize(("typed", "name", "country"), [
    ("Sri Lanka", "Sri Lanka", "Sri Lanka"), ("Ella, Sri Lanka", "Ella", "Sri Lanka"), ("Kerala", "Kerala", "India"),
    ("Bombay", "Mumbai", "India"), ("Manali, India", "Manali", "India"), ("Paris", "Paris", "France"),
    ("Paris, Texas", "Paris", "United States"), ("New York", "New York", "United States"),
    ("são paulo", "São Paulo", "Brazil"),
])
def test_known_places_need_no_network(typed, name, country):
    place, sure = find(typed)
    assert (place.name, place.country, sure) == (name, country, True)


def test_gazetteer_does_not_guess_or_crash():
    assert find("Paris, Narnia") is None and find("Xyzzy") is None and find(", ,") is None
    assert find("Sigiriya")[1] is False  # a village: other services are asked first
    assert find("Sri Lanka")[0].radius_km > 200


@respx.mock
async def test_city_falls_back_to_the_gazetteers_guess(geo):
    respx.get(re.compile("nominatim")).respond(403)
    assert (await geo.city("Sigiriya")).country == "Sri Lanka"
    assert geo.status == {"nominatim": "HTTP 403"}


@respx.mock
async def test_places_are_found_on_wikipedia_when_openstreetmap_refuses(geo):
    osm = respx.get(re.compile("photon|nominatim")).respond(403)
    wiki = respx.get(re.compile("wikipedia")).respond(json={"query": {"pages": [
        {"index": 1, "title": "Temple of the Tooth Museum", "coordinates": [{"lat": 1, "lon": 80}]},
        {"index": 2, "title": "Temple of the Tooth", "coordinates": [{"lat": 7.2936, "lon": 80.6413}],
         "redirects": [{"title": "Sri Dalada Maligawa"}]}]}})
    assert await geo.near("Temple of the Tooth", KANDY) == LatLng(lat=7.2936, lng=80.6413)
    assert await geo.near("Sri Dalada Maligawa", KANDY) == LatLng(lat=7.2936, lng=80.6413)
    assert osm.call_count == 2 and "nearcoord:60km,7.29,80.64" in wiki.calls[0].request.url.params["gsrsearch"]
    with pytest.raises(GeoUnavailable):  # no article is not proof that a cafe doesn't exist
        await geo.near("Some Cafe", KANDY)


@respx.mock
async def test_geoapify_is_used_when_a_key_is_set(geo):
    geo.s.geoapify_key = "k"
    respx.get(re.compile("photon")).respond(403)
    respx.get(re.compile("geoapify")).respond(json={"results": [
        {"name": "Kandy", "lat": 7.29, "lon": 80.64}, {"name": "The Empire Cafe", "lat": 7.2935, "lon": 80.641}]})
    assert await geo.near("Empire Cafe", KANDY) == LatLng(lat=7.2935, lng=80.641)


@respx.mock
async def test_a_place_one_service_does_not_know_is_asked_of_the_next(geo):
    geo.s.geoapify_key = "k"
    respx.get(re.compile("photon")).respond(503)
    respx.get(re.compile("geoapify")).respond(json={"results": [{"name": "Kandy", "lat": 7.29, "lon": 80.64}]})
    respx.get(re.compile("nominatim")).respond(json=[])
    wiki = respx.get(re.compile("wikipedia")).respond(json={"query": {"pages": [
        {"index": 1, "title": "Temple of the Tooth", "coordinates": [{"lat": 7.2936, "lon": 80.6413}]}]}})
    assert await geo.near("Temple of the Tooth", KANDY) == LatLng(lat=7.2936, lng=80.6413)
    assert await geo.near("Imaginary Cafe", KANDY) is None  # two services answered: it isn't there
    await geo.near("Imaginary Cafe", KANDY)
    assert wiki.call_count == 2  # and that answer is remembered


def test_a_trip_is_planned_even_if_every_lookup_service_is_down(client, app, settings):
    down = httpx.AsyncClient(transport=httpx.MockTransport(lambda _: httpx.Response(403)))
    app.state.geo = app.state.planner.geo = Geocoder(down, settings, app.state.sessionmaker)
    assert client.get("/api/places", params={"q": "Sri Lanka"}).json()["country"] == "Sri Lanka"
    register(client)
    trip = wait_ready(client, client.post("/api/trips", json=trip_body(destination="Sri Lanka")).json()["id"])
    assert trip["status"] == "ready", trip["error"]
    assert "could not be checked" in " ".join(trip["itinerary"]["warnings"])
    assert client.get("/api/health/ready").json()["place_lookups"]["photon"] == "HTTP 403"


@respx.mock
async def test_one_bad_search_does_not_switch_a_service_off(geo):
    respx.get(re.compile("nominatim|wikipedia")).respond(503)
    photon = respx.get(re.compile("photon")).mock(side_effect=[
        httpx.Response(400), httpx.Response(200, json={"features": [{"geometry": {"coordinates": [80.64, 7.29]}}]})])
    with pytest.raises(GeoUnavailable):
        await geo.near("???", KANDY)
    assert await geo.near("Kandy Lake", KANDY) == KANDY
    assert photon.call_count == 2
