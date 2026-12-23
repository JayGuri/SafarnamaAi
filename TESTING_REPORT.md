# Testing Report

Every result here was produced by actually running the command shown. Environment: Windows 11,
Node 20.19.3, Python 3.12.4, Ollama with `qwen2.5:3b` (RTX 3050 4 GB). No cloud LLM key is
available in this environment.

## Baseline (original code, commit `45cf655`)

| Check | Command | Result |
|---|---|---|
| Frontend install | `npm ci` | ✅ 494 packages (~8 min, OneDrive folder) |
| Frontend build | `npx next build` | ❌ `Build optimization failed: found page without a React Component as default export in pages/routeTesting` |
| Frontend audit | `npm audit --omit=dev` | ❌ 12 vulnerabilities (3 critical, 5 high, 4 moderate) |
| Backend install | `pip install -r agent/requirements.txt` (fresh venv) | ✅ installs (unpinned → 2026 versions) |
| Backend import | `python -c "import api"` | ❌ `ImportError: Google Gen AI native provider not available, to install: uv add "crewai[google-genai]"` raised from `agents.py:35` |
| Existing tests | — | None exist. `test_api.py` is a manual script that needs a live server and sends dates the API rejects |
| UI → API | — | ❌ Frontend posts to a dead ngrok URL |

Conclusion: no user journey worked at the start of the rebuild.

## Rebuilt app (2026-12-17, branch `worktree-agent-ae1085262e879ca02` before merge)

| Check | Command | Result |
|---|---|---|
| Backend tests | `pytest -q` | ✅ 32 passed (auth, trips, refinement, versions, community, journal, LLM wire formats, weather, guide trim, geocoder fallback, migrations) |
| Backend lint | `ruff check .` | ✅ clean |
| Backend deps | `pip-audit --skip-editable` | ✅ no known vulnerabilities |
| Frontend types | `npx tsc --noEmit` | ✅ clean |
| Frontend lint | `npm run lint` | ✅ clean |
| Frontend tests | `npm test` | ✅ 13 passed (3 files) |
| Frontend build | `npm run build` | ✅ 14 routes |
| Frontend deps | `npm audit --omit=dev --audit-level=high` | ✅ 0 vulnerabilities |

### Live end-to-end (production build + backend + Ollama `qwen2.5:3b`), driven with Playwright

| Step | Result |
|---|---|
| Home page | ✅ Cesium globe renders and turns; only console errors are the expected 401 from `/api/auth/me` when signed out and a missing favicon (since added) |
| Sign up from `127.0.0.1` while the API allows `localhost` | ✅ refused with "Cross-site request blocked" (Origin check working) |
| Sign up on `localhost` | ✅ 201, session cookie set |
| Planner: type Mumbai → Jaipur | ✅ both found through Nominatim; globe draws both pins and the arc; caption "about 925 km as the crow flies" |
| Create trip | ✅ 202, progress view advances through the stages; plan ready in about 2 minutes |
| Trip workspace | ✅ plan, budget (₹41,900 vs ₹40,000, flagged over), warnings, chat panel; globe flies orbit → route → Jaipur (camera measured at 20,000 km → 1,473 km → 11 km) with numbered stops and the day route |

Not yet run in the browser this round: restore a version, share link while signed out, publish
and join from a second account. The API tests cover each of these. Refinement and a journal photo
upload were run in the browser in the deployment round below.

### AI evaluation (`python -m evals.run`, `qwen2.5:3b`, `LLM_CONCURRENCY=1`)

| Case | Seconds | Valid | Days OK | Unchecked | Repeats | Budget ratio | Meals/day |
|---|---|---|---|---|---|---|---|
| jaipur-couple-culture | 134 | ✅ | ✅ | 16 | 1 | 0.92 | 3.7 |
| goa-friends-tight | 142 | ✅ | ✅ | 17 | 0 | 0.45 | 3.0 |
| kyoto-family | 130 | ✅ | ✅ | 15 | 1 | 0.92 | 3.3 |
| paris-solo-luxury (EUR) | 109 | ✅ | ✅ | 10 | 0 | 1.31 (over) | 3.5 |
| manali-adventure-1day | 62 | ✅ | ✅ | 5 | 0 | 0.53 | 5.0 |

All five plans validated and matched the requested day counts and interests. "Unchecked" is high
because Photon was timing out from this machine during the run; the Nominatim fallback added
afterwards addresses that. One day needed the single repair retry and then passed.

## Deployment readiness (2026-12-17)

| Check | Result |
|---|---|
| Backend tests on SQLite | ✅ 35 passed (adds proxy secret, Postgres URL handling, photo move from disk to database) |
| Backend tests on Postgres 17 (Docker, `TEST_DATABASE_URL`) | ✅ 35 passed; tables, `bytea` photo column and migration head confirmed with `psql` |
| Migrations on Postgres via the Alembic CLI | ✅ `downgrade base` then `upgrade head`, both exit 0 |
| Frontend types, lint, tests, build | ✅ clean, clean, 13 passed, build OK |
| API reached directly without `PROXY_SECRET` | ✅ 403 `forbidden`; the same request through the web app's proxy: 200 |
| Live run on localhost (dev server + API + Ollama) with the secret on both sides | ✅ sign up 201; trip generated ("A Rainy Romance in Jaipur", 2 days); refinement by chat 200 in 12 s, saved as version 2; globe flies to the stops |
| GitHub Actions CI | ✅ green on `d003b96`, both jobs: the first green run. Every earlier run failed because test trips called the real Open-Meteo and Wikivoyage, which can outlast the tests' 10 s on a runner's network (reproduced in a Linux container by black-holing both hosts); tests now get an instant 503 for every outside request |
| `docker compose build` from clean | ✅ backend 340 MB, frontend 351 MB |
| Images run as Render would (`PORT=10000`, `PROXY_SECRET`) | ✅ API on :10000 runs both migrations, health 200, `/api/meta` without the secret 403; web image serves `/cesium/Cesium.js` (6.1 MB) and proxies `/api/meta` with the secret (200) |
| Journal photo of 11.1 MB (the API accepts at most 8 MB) | ✅ shrunk in the browser, uploaded, shown at 2400 × 1800; bytes stored in `photos.data`, nothing written to disk |

Not tested: an actual deployment to Vercel, Render and Neon (needs the owner's accounts), and the
hosted AI providers (no keys here; only Ollama was used).

### Known issues

- Photon and Wikivoyage both block or throttle this machine's IP at times. Plans still complete,
  with warnings; set `HTTP_USER_AGENT` with contact details for heavier use.
- The 3B local model sometimes repeats a sight across days (flagged as a warning) and can overshoot
  a luxury budget (flagged as over budget). A larger model does better.
- Password reset is out of scope (no email service).
- The per-email login ceiling (20 failures per 15 minutes) can lock out a real user under attack;
  removing that needs a CAPTCHA.
- `docker compose up` itself (volumes, health-check ordering) has not been run; both images were built
  from clean and run on their own.

## 2026-12-22 — Overhaul

Run on Windows 11 against a production build of the web app and the API with a canned AI model (no paid API was called).

| Check | Result |
|---|---|
| Backend tests, SQLite | 91 passed; ruff clean |
| Backend tests, Postgres 17 (Docker) | 91 passed, including the new migration |
| Frontend tests, types, lint, build | 21 passed; all clean |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Lighthouse, phone: planner, Jaipur guide | 100 for accessibility, best practices and SEO |
| Lighthouse, phone: home | 97 accessibility, 100 best practices, 100 SEO. The Indian markers sit close together on a small globe; the same places can be typed into the form |
| Home page on slow 4G with a 4x slower processor | Main content in 1.9 s, layout shift 0.04 |
| Sideways scrolling at 390 px | None on 11 pages |
| Walked through in a browser | Plan while signed out, sign up, create, open the trip, share, open as a stranger, publish, join as a second person, copy, journal, versions, calendar file, asking for a change in the chat, changing the password |

Firefox (Playwright build): the home globe and a guide's map both draw correctly. Playwright's WebKit build for Windows draws both
too, but shows headings in a thin weight; whether real Safari does the same is unknown.

Not tested: a plan from the live AI provider after this change, Safari on a Mac or iPhone, and real phones.

## 2026-12-23: cost estimates and budget limits

| Check | Result |
|---|---|
| Backend tests, SQLite | 93 passed; ruff clean |
| Frontend tests, types, lint, build | 26 passed; all clean |
| Browser, 1366 px and 390 px, canned API | Planner, short-budget warning, home estimates and plan-in-progress page checked by eye |

Not tested: a live AI plan with the new budget limits, Safari, and real phones.

## 2026-12-23: final end-to-end check

| Check | Result |
|---|---|
| Fresh `git clone --depth 1`, installed as the README says | Works; 10 MB of history instead of 326 MB |
| Tests, lint and types on that clone, `npm audit` | 93 backend and 26 frontend tests passed; clean; 0 vulnerabilities |
| `docker compose up --build` from that clone | Failed: `.env.example`'s `./data` overrode the container's `/data`. Fixed; site up, sign-up works, the account survives `down` and `up` |
| Live site, 19 public pages at 1366 px and 390 px | No script errors, broken images, broken links or sideways scrolling |
| Live site, real AI plan, Mumbai to Jaipur, 3 days | Ready in 196 s, ₹32,140 of a ₹50,000 budget. Changing by chat (11 s), sharing, restoring, journal photo and deleting the account all work |
| Live site, real AI plan, Mumbai to Sri Lanka, 6 days | Ready in 280 s, ₹265,000 of a ₹360,000 budget |
| Group trip between three people, production build, canned plans | Publish, join, full trip refused, copy, leave; contact details stay private |
| Backend tests after the fixes | 94 passed; ruff clean |

Most of the planning time is spent waiting for the free AI provider's per-minute limit. In these two plans 7 of 15 and 14
of 45 places were not found on the map; the lookup was fixed afterwards.

Not tested: Safari and real phones.
