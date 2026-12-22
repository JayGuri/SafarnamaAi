from tests.conftest import other_client, register

GOOD = {"email": "a@example.com", "password": "correct-horse"}


def test_register_sets_session_and_me(client):
    user = register(client)
    assert user["email"] == "a@example.com"
    assert "puja_session" in client.cookies
    assert client.get("/api/auth/me").json()["id"] == user["id"]


def test_duplicate_email_is_case_insensitive(client):
    register(client)
    r = client.post("/api/auth/register", json={"email": "A@Example.com", "name": "X", "password": "another-pass"})
    assert r.status_code == 409 and r.json()["error"]["code"] == "email_taken"


def test_validation_errors_do_not_echo_password(client):
    r = client.post("/api/auth/register", json={"email": "bad", "name": "", "password": "short-pw"})
    assert r.status_code == 422
    assert "short-pw" not in r.text
    fields = {d["field"] for d in r.json()["error"]["details"]}
    assert {"email", "name"} <= fields


def test_login_logout_and_wrong_password(app, client):
    register(client)
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/login", json={"email": "a@example.com", "password": "nope"}).status_code == 401
    assert client.post("/api/auth/login", json=GOOD).status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_logout_revokes_token_server_side(app, client):
    register(client)
    token = client.cookies.get("puja_session")
    client.post("/api/auth/logout")
    with other_client(app) as c2:
        c2.cookies.set("puja_session", token)
        assert c2.get("/api/auth/me").status_code == 401


def test_login_throttled_after_repeated_failures(client):
    register(client, email="t@example.com")
    for _ in range(5):
        client.post("/api/auth/login", json={"email": "t@example.com", "password": "wrong"})
    r = client.post("/api/auth/login", json={"email": "t@example.com", "password": "correct-horse"})
    assert r.status_code == 429


def test_cross_origin_writes_blocked(client):
    r = client.post("/api/auth/register", headers={"Origin": "https://evil.example"},
                    json={"email": "e@example.com", "name": "E", "password": "correct-horse"})
    assert r.status_code == 403


def test_delete_account_removes_data(client, ready_trip):
    assert client.delete("/api/auth/me").status_code == 204
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/auth/login", json=GOOD).status_code == 401


def test_health_and_meta(client):
    assert client.get("/api/health").json() == {"status": "ok"}
    assert client.get("/api/health/ready").json()["llm_configured"] is True
    meta = client.get("/api/meta").json()
    assert "INR" in meta["currencies"] and meta["limits"]["max_trip_days"] == 14


def test_place_lookup_works_signed_out_within_limits(client):
    for _ in range(30):
        assert client.get("/api/places", params={"q": "Jaipur"}).status_code == 200
    assert client.get("/api/places", params={"q": "Jaipur"}).status_code == 429
    register(client)
    r = client.get("/api/places", params={"q": "Jaipur"})
    assert r.status_code == 200 and r.json()["lat"] == 26.9
    r = client.get("/api/places", params={"q": "Nowhere Land"})
    assert r.status_code == 404 and r.json()["error"]["code"] == "place_not_found"
    client.app.state.settings.place_lookups_per_day = 2
    r = client.get("/api/places", params={"q": "Jaipur"})
    assert r.status_code == 429 and "place lookups" in r.json()["error"]["message"]


def test_proxy_secret_keeps_direct_callers_out(app, client, settings):
    settings.proxy_secret = "from-the-web-app"
    assert client.get("/api/health").status_code == 200  # platform health checks need no secret
    blocked = client.get("/api/meta")
    assert blocked.status_code == 403 and blocked.json()["error"]["code"] == "forbidden"
    assert client.get("/api/meta", headers={"X-Proxy-Secret": "wrong"}).status_code == 403
    assert client.get("/api/meta", headers={"X-Proxy-Secret": "from-the-web-app"}).status_code == 200


def test_hosted_postgres_urls_use_psycopg():
    from app.config import Settings

    url = Settings(database_url="postgres://u:p%40ss@db.example/app?sslmode=require", _env_file=None).database_url
    assert url == "postgresql+psycopg://u:p%40ss@db.example/app?sslmode=require"


def test_session_answers_signed_out_visitors_without_an_error(client):
    """The web app checks this on every page; a 401 there shows as a console error for every visitor."""
    r = client.get("/api/auth/session")
    assert r.status_code == 200 and r.json() is None
    register(client)
    assert client.get("/api/auth/session").json()["email"]


def test_new_accounts_are_rationed_per_address(client):
    for i in range(10):
        register(client, email=f"u{i}@example.com")
    r = client.post("/api/auth/register", json={**GOOD, "email": "u11@example.com", "name": "Late"})
    assert r.status_code == 429


def test_change_password_signs_other_browsers_out(app, client):
    register(client)
    with other_client(app) as other:
        other.post("/api/auth/login", json={"email": "a@example.com", "password": "correct-horse"})
        bad = client.post("/api/auth/password", json={"current_password": "nope", "new_password": "battery-staple"})
        assert bad.status_code == 422 and bad.json()["error"]["details"][0]["field"] == "current_password"
        ok = client.post("/api/auth/password",
                         json={"current_password": "correct-horse", "new_password": "battery-staple"})
        assert ok.status_code == 204
        assert client.get("/api/auth/me").status_code == 200
        assert other.get("/api/auth/me").status_code == 401


def test_throttle_take_holds_under_simultaneous_requests():
    from concurrent.futures import ThreadPoolExecutor

    from app.errors import ApiError
    from app.security import LoginThrottle

    throttle = LoginThrottle(max_failures=5, window_s=60)

    def attempt(_):
        try:
            throttle.take("ip")
        except ApiError:
            return False
        return True

    with ThreadPoolExecutor(16) as pool:
        assert sum(pool.map(attempt, range(200))) == 5


def test_api_keeps_itself_awake_on_render(settings):
    import time

    import httpx
    import respx
    from fastapi.testclient import TestClient

    from app.main import create_app

    settings.render_external_url, settings.keep_awake_every_s = "https://api.example.com", 0.01
    with respx.mock(assert_all_called=False) as mock:
        ping = mock.get("https://api.example.com/api/health").mock(
            side_effect=[httpx.ConnectError("x"), *[httpx.Response(200)] * 999])
        with TestClient(create_app(settings)):
            time.sleep(0.5)
    assert ping.call_count >= 2  # and a failed visit doesn't stop the next one
