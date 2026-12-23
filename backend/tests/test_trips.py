from app.models import UsageEvent
from tests.conftest import other_client, register, trip_body, wait_ready


def test_generation_produces_verified_budgeted_itinerary(ready_trip, fake_llm):
    t = ready_trip
    assert t["status"] == "ready" and t["version"] == 1 and t["title"] == "Pink City Escape"
    itin = t["itinerary"]
    assert len(itin["days"]) == 3
    day = itin["days"][0]
    # sorted by time, ids assigned
    assert [i["start_time"] for i in day["items"]] == ["09:00", "13:00", "15:00", "19:00"]  # same-day dup dropped
    fort, _, mystery, flaky = day["items"]
    assert flaky["unchecked"] and not flaky["verified"]
    assert any("map service was unavailable, so 3 places" in w for w in itin["warnings"])
    assert fort["verified"] and fort["location"]
    assert not mystery["verified"] and mystery["location"] is None
    assert any(w.startswith("3 places could not be found") for w in itin["warnings"])
    b = itin["budget"]
    # food 500*2*3 + sights 1000*2*3 + train 2000*2 + hotel 5000*2 nights
    assert b["breakdown"] == {"transport": 4000, "lodging": 10000, "food": 3000, "activities": 6000, "other": 0}
    assert b["estimated_total"] == 23000 and b["status"] == "under" and b["per_person"] == 11500
    # personalisation reaches the prompt (the original ignored interests)
    outline_prompt = next(u for n, u in fake_llm.calls if n == "outline")
    assert "Culture & history" in outline_prompt and "vegetarian" in outline_prompt
    day3 = [u for n, u in fake_llm.calls if n == "day_plan"][2]
    # restaurants and shops count as used too
    assert "do NOT include them again: Real Cafe, Amber Fort, Imaginary Palace, Flaky Bazaar, Zephyr Real Cafe" in day3
    assert day["items"][1]["title"] == "Lunch at Real Cafe"  # every meal names its venue
    assert t["progress"]["stage"] == "done"


def test_overlapping_items_are_pushed_later():
    from app.schemas import ItemDraft
    from app.services.planner import build_items

    d = [ItemDraft(start_time="09:00", duration_minutes=120, title="a", place_name="a", category="sight",
                   description="", est_cost_per_person=0),
         ItemDraft(start_time="10:00", duration_minutes=30, title="b", place_name="b", category="food",
                   description="", est_cost_per_person=0)]
    assert [i.start_time for i in build_items(1, d)] == ["09:00", "11:00"]


def test_unknown_destination_fails_with_clear_message(client):
    register(client)
    trip = client.post("/api/trips", json=trip_body(destination="Nowhereville")).json()
    t = wait_ready(client, trip["id"])
    assert t["status"] == "failed" and "Nowhereville" in t["error"]


def test_llm_failure_marks_trip_failed_and_retry_works(client, fake_llm):
    register(client)
    fake_llm.fail.add("day_plan")
    t = wait_ready(client, client.post("/api/trips", json=trip_body()).json()["id"])
    assert t["status"] == "failed" and "try again" in t["error"].lower()
    assert "boom" not in t["error"]  # internals never leak
    fake_llm.fail.clear()
    assert client.post(f"/api/trips/{t['id']}/retry").status_code == 202
    assert wait_ready(client, t["id"])["status"] == "ready"


def test_request_validation(client):
    register(client)
    r = client.post("/api/trips", json=trip_body(start_date="2020-01-01", end_date="2020-01-02"))
    assert r.status_code == 422 and r.json()["error"]["details"][0]["field"] == "start_date"
    r = client.post("/api/trips", json=trip_body(end_date=trip_body()["start_date"].replace("-", "-"),
                                                 start_date="2099-01-01"))
    assert r.status_code == 422
    assert client.post("/api/trips", json=trip_body(interests=[])).status_code == 422


def test_quota_enforced(client, app):
    register(client)
    app.state.settings.generations_per_day = 1
    assert client.post("/api/trips", json=trip_body()).status_code == 202
    r = client.post("/api/trips", json=trip_body())
    assert r.status_code == 429
    with app.state.sessionmaker() as db:
        assert db.query(UsageEvent).count() == 1


def test_other_users_cannot_see_or_touch_trip(app, ready_trip):
    with other_client(app) as c2:
        register(c2, email="b@example.com")
        tid = ready_trip["id"]
        assert c2.get(f"/api/trips/{tid}").status_code == 404
        assert c2.delete(f"/api/trips/{tid}").status_code == 404
        assert c2.post(f"/api/trips/{tid}/messages", json={"content": "hi"}).status_code == 404
        assert c2.get("/api/trips").json() == []


def test_refinement_changes_only_target_day_and_versions_restore(client, ready_trip, fake_llm):
    tid = ready_trip["id"]
    fake_llm.refinement = {"reply": "Added a food walk on day 2.", "changed_days": [
        {"day": 2, "theme": "Food walk", "area": "Johari Bazaar", "items": [
            {"start_time": "18:00", "duration_minutes": 120, "title": "Food walk", "place_name": "Johari Bazaar",
             "category": "food", "description": "Street food", "est_cost_per_person": 300}]},
        {"day": 9, "theme": "bogus", "area": "x", "items": [
            {"start_time": "10:00", "duration_minutes": 60, "title": "x", "place_name": "x", "category": "rest",
             "description": "", "est_cost_per_person": 0}]}]}
    r = client.post(f"/api/trips/{tid}/messages", json={"content": "Add street food on day 2"})
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["changed"] and out["trip"]["version"] == 2
    new_days, old_days = out["trip"]["itinerary"]["days"], ready_trip["itinerary"]["days"]
    assert new_days[0] == old_days[0] and new_days[2] == old_days[2]
    assert new_days[1]["theme"] == "Food walk" and len(new_days) == 3
    assert out["assistant_message"]["version"] == 2

    fake_llm.refinement = {"reply": "Amber Fort opens at 8am.", "changed_days": []}
    r = client.post(f"/api/trips/{tid}/messages", json={"content": "When does the fort open?"}).json()
    assert not r["changed"] and r["trip"]["version"] == 2
    assert len(client.get(f"/api/trips/{tid}/messages").json()) == 4

    versions = client.get(f"/api/trips/{tid}/versions").json()
    assert [v["number"] for v in versions] == [2, 1] and versions[0]["is_current"]
    restored = client.post(f"/api/trips/{tid}/versions/1/restore").json()
    assert restored["version"] == 3 and restored["itinerary"]["days"] == old_days


def test_share_link_is_public_and_revocable(app, client, ready_trip):
    tid = ready_trip["id"]
    share_id = client.patch(f"/api/trips/{tid}", json={"shared": True, "title": "Our trip"}).json()["share_id"]
    with other_client(app) as anon:
        r = anon.get(f"/api/shared/{share_id}")
        assert r.status_code == 200 and r.json()["owner_name"] == "Asha" and r.json()["title"] == "Our trip"
        client.patch(f"/api/trips/{tid}", json={"shared": False})
        assert anon.get(f"/api/shared/{share_id}").status_code == 404


def test_no_llm_configured_returns_503(client, app):
    register(client)
    app.state.settings.llm_provider = ""
    r = client.post("/api/trips", json=trip_body())
    assert r.status_code == 503 and r.json()["error"]["code"] == "llm_unavailable"


def test_repeated_places_are_asked_again_then_dropped(client, fake_llm):
    """A model that keeps reusing places: each later day is asked once more, then repeats are cut."""
    fake_llm.same_every_day = True
    register(client)
    tid = client.post("/api/trips", json=trip_body()).json()["id"]
    t = wait_ready(client, tid)
    names = [[i["place_name"] for i in d["items"]] for d in t["itinerary"]["days"]]
    assert names[0] == ["Amber Fort", "Real Cafe", "Imaginary Palace", "Flaky Bazaar"]
    assert names[1] == names[2] == []
    prompts_ = [u for n, u in fake_llm.calls if n == "day_plan"]
    assert len(prompts_) == 5 and "Your previous answer reused places" in prompts_[2]


def test_same_place_catches_spelling_and_area_variants():
    from app.services.geo import same_place

    assert same_place("Café Chocolatti, Calangute", "Cafe Chocolatti, Anjuna")
    assert same_place("Club Cabana", "Club Cubana")
    assert same_place("The Fat Fish", "Fat Fish Goa")
    assert same_place("Hotel Pearl Palace", "Pearl Palace Hotel")
    assert not same_place("Baga Beach", "Calangute Beach")
    assert not same_place("Anjuna Beach", "Vagator Beach")


def test_breakfast_at_the_hotel_may_repeat():
    from app.schemas import ItemDraft
    from app.services.planner import build_items

    meal = dict(start_time="08:00", duration_minutes=45, category="food", description="x", est_cost_per_person=0)
    items = build_items(2, [ItemDraft(title="Hotel breakfast", place_name="Casa De Goa", **meal)],
                        used=["Casa De Goa"], stays=["Casa De Goa"])
    assert [i.title for i in items] == ["Breakfast at Casa De Goa"]


def _change(day, *places):
    return {"day": day, "theme": "New", "area": "Old City", "items": [
        {"start_time": f"{9 + 2 * i:02d}:00", "duration_minutes": 60, "title": p, "place_name": p,
         "category": "sight", "description": "x", "est_cost_per_person": 0} for i, p in enumerate(places)]}


def test_refining_never_reuses_another_days_place_and_can_change_the_stay(client, ready_trip, fake_llm):
    fake_llm.refinement = {
        "reply": "Done", "changed_days": [_change(1, "Zephyr Amber Fort", "Brand New Garden")],
        "lodging": [{"name": "Cheap Hostel", "area": "Old City", "est_cost_per_night": 1000, "why": "Cheaper"}]}
    r = client.post(f"/api/trips/{ready_trip['id']}/messages", json={"content": "cheaper please"})
    it = r.json()["trip"]["itinerary"]
    assert [i["place_name"] for i in it["days"][0]["items"]] == ["Brand New Garden"]  # day 2 has the fort
    assert it["lodging"][0]["name"] == "Cheap Hostel" and it["budget"]["breakdown"]["lodging"] == 2000


def test_failed_refinement_is_refunded_and_one_runs_at_a_time(client, app, ready_trip, fake_llm):
    app.state.settings.refinements_per_day = 1
    url = f"/api/trips/{ready_trip['id']}/messages"
    fake_llm.fail = {"refinement"}
    assert client.post(url, json={"content": "hi"}).status_code == 503
    fake_llm.fail = set()
    app.state.refining.add(ready_trip["id"])
    assert client.post(url, json={"content": "hi"}).json()["error"]["code"] == "busy"
    app.state.refining.clear()
    assert client.post(url, json={"content": "hi"}).status_code == 200  # the failure didn't use it up


def test_refinement_the_ai_answered_badly_still_counts(client, app, ready_trip, fake_llm, monkeypatch):
    from app.services.llm import LLMError

    async def unusable(*_):
        raise LLMError("did not match the schema", used=True)

    app.state.settings.refinements_per_day = 1
    url = f"/api/trips/{ready_trip['id']}/messages"
    monkeypatch.setattr(fake_llm, "json", unusable)
    assert client.post(url, json={"content": "hi"}).status_code == 503
    assert client.post(url, json={"content": "hi"}).status_code == 429


def test_deleting_an_account_does_not_reset_the_site_wide_cap(client, app, ready_trip):
    app.state.settings.generations_per_day_total = 1
    assert client.delete("/api/auth/me").status_code == 204
    register(client, email="again@example.com")
    assert client.post("/api/trips", json=trip_body()).json()["error"]["code"] == "site_busy"


def test_site_wide_cap_stops_generation(client, app):
    register(client)
    app.state.settings.generations_per_day_total = 0
    r = client.post("/api/trips", json=trip_body())
    assert r.status_code == 429 and r.json()["error"]["code"] == "site_busy"


def test_map_outage_is_not_reported_as_a_typo(client, app):
    from app.services.geo import GeoUnavailable

    async def down(*_):
        raise GeoUnavailable

    register(client)
    app.state.geo.city = down
    trip = wait_ready(client, client.post("/api/trips", json=trip_body()).json()["id"])
    assert trip["status"] == "failed" and "look that place up" in trip["error"]
    # The journal still saves the note, just without a pin.
    e = client.post(f"/api/trips/{trip['id']}/journal", json={"place_name": "Somewhere"})
    assert e.status_code == 201 and e.json()["location"] is None


def test_plans_that_blow_the_budget_are_asked_for_again_once(client, fake_llm):
    register(client)
    # The fake journey and hotel cost 14,000 and each day 1,500 a head: far beyond 15,000 for two.
    trip = wait_ready(client, client.post("/api/trips", json=trip_body(budget=15000)).json()["id"])
    assert trip["status"] == "ready"
    outlines = [u for n, u in fake_llm.calls if n == "outline"]
    days = [u for n, u in fake_llm.calls if n == "day_plan"]
    assert len(outlines) == 2 and "too much of the 15,000 budget" in outlines[1]
    assert len(days) == 6 and "over today's limit" in days[1]
    assert "over your budget" in " ".join(trip["itinerary"]["warnings"])  # honest when it still doesn't fit


def test_cheaper_stay_leads_when_the_first_is_too_dear():
    from app.schemas import OutlineDraft, TripRequest
    from app.services.planner import affordable_stay_first

    stay = {"area": "x", "why": "y"}
    plan = OutlineDraft.model_validate({
        "title": "t", "summary": "s", "getting_there": None, "days": [{"day": 1, "theme": "a", "area": "b"}],
        "lodging": [{"name": "Palace", "est_cost_per_night": 20000, **stay},
                    {"name": "Inn", "est_cost_per_night": 3000, **stay}],
        "tips": [], "packing": []})
    names = [affordable_stay_first(plan, TripRequest(**trip_body(budget=b))).lodging[0].name for b in (30000, 90000)]
    assert names == ["Inn", "Palace"]
