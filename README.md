<div align="center">

# Safarnama

**Pick a place. Get every day planned.**

A free AI trip planner that checks its own work: every place is looked up on the map, and the budget is added up by code.

### [Open the live site: safarnamaai.vercel.app](https://safarnamaai.vercel.app)

[![CI](https://github.com/JayGuri/SafarnamaAi/actions/workflows/ci.yml/badge.svg)](https://github.com/JayGuri/SafarnamaAi/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-0d1b4c.svg)](LICENSE)

<a href="https://safarnamaai.vercel.app"><img src="frontend/public/images/og.jpg" width="900" alt="The Safarnama home page: a live globe with destinations marked, lit by where the sun is right now"></a>

</div>

*Safarnama* is Urdu and Hindi for "the story of a journey". Tell it where you're going, when, with whom and for
how much, and it writes a day-by-day plan with real places, photos, weather, routes and costs. Then change
anything by asking.

## What you can do

- **Start from the globe.** Turn the Earth, choose a marker or type any city. Day and night follow the real sun.
- **See the cost before you plan.** Each travel style shows a typical price per person, and a budget that looks too small is
  flagged straight away, not after the plan is made.
- **Get a plan you can check.** Each stop has a time, a cost, a tip and directions from the one before. Places that
  can't be found on the map are marked, not pinned somewhere wrong.
- **Follow it on the map.** Every day has its own colour and runs along real streets. Choose a stop and the map goes there.
- **Change it by asking.** "Slower morning on day 2" changes only the days it needs to. Every version can be restored.
- **Take it with you.** Share a read-only link, add it to your calendar, open a day in Google Maps, or print it.
- **Travel together.** Publish a plan as a group trip with seats and a price. Only members see how to reach the organiser.
- **Keep a journal** of notes and photos, pinned on the trip's map.
- **Read a guide first.** [Fourteen destination guides](https://safarnamaai.vercel.app/destinations) cover when to go,
  how long to stay and what to eat.

<img src="frontend/public/images/trip.webp" alt="A finished Jaipur plan: photo cards for each stop on the left, the day's route on a street map on the right">

<sub>City Palace photo by [Jakub Hałun](https://commons.wikimedia.org/wiki/File:Chandra_Mahal,_City_Palace,_Jaipur,_20191218_0951_9043.jpg), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0).</sub>

## How a plan is made

The language model writes the plan. It doesn't supply the facts, and it doesn't get the last word.

| Step | What happens | Done by |
|---|---|---|
| Locate | Origin and destination are found in a place list shipped with the API, then OpenStreetMap | Code |
| Research | Daily weather (the forecast, or the same dates last year) and the Wikivoyage guide are fetched | Code |
| Outline | Title, a theme and area per day, stays, getting there, tips and packing | Model, fixed schema |
| Days | One call per day, with that day's weather, your interests, pace and group, and the places already used | Model, fixed schema |
| Verify | Every place is looked up near the destination; anything not found is marked | Code |
| Validate | Times are put in order, repeats dropped, the budget totalled and warnings raised | Code |
| Refine | Only the days that change come back; they're checked again and saved as a new version | Model and code |

Costs are estimates for planning, not quotes.

## Built with

| Part | Uses |
|---|---|
| Web app | Next.js 16, React 19, TypeScript, Tailwind CSS 4, TanStack Query |
| Globe and maps | A small WebGL 2 Earth of our own on the home page; MapLibre GL with OpenFreeMap streets everywhere else |
| API | FastAPI, SQLAlchemy 2, Alembic, Pydantic; SQLite for development, Postgres in production |
| AI | Anthropic Claude, or any OpenAI-compatible API: Gemini, OpenAI, Groq, OpenRouter, a local Ollama model |
| Open data | GeoNames, OpenStreetMap (Nominatim, Photon), OSRM, Open-Meteo, Wikivoyage, Wikipedia, NASA. No keys needed |

[ARCHITECTURE.md](ARCHITECTURE.md) explains how the parts fit together and why each was chosen.

## Run it locally

You need Python 3.12+ and Node 20.19+.

```bash
git clone --depth 1 https://github.com/JayGuri/SafarnamaAi.git
cd SafarnamaAi
```

`--depth 1` skips the old history, which still holds 300 MB of build files from the hackathon.

**API**, in one terminal:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -e ".[dev]"
cp .env.example .env                 # then choose an AI provider, below
uvicorn app.main:app --reload        # port 8000; creates the database on first start
```

**Web app**, in another:

```bash
cd frontend
npm ci
npm run dev                          # http://localhost:3000
```

**Or with Docker**, both at once:

```bash
cp backend/.env.example backend/.env
docker compose up --build            # http://localhost:3000
```

### Choose an AI provider

Set these in `backend/.env`. Without one the site still runs, and the planner says what's missing.

| Provider | Settings |
|---|---|
| Google Gemini (has a free tier) | `LLM_PROVIDER=openai`<br>`LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai`<br>`LLM_MODEL=gemini-2.5-flash-lite`<br>`LLM_API_KEY=…` |
| Anthropic Claude | `LLM_PROVIDER=anthropic`<br>`LLM_MODEL=claude-sonnet-5-6`<br>`LLM_API_KEY=…` |
| OpenAI, Groq, OpenRouter | `LLM_PROVIDER=openai` with that service's base URL, model and key |
| Ollama (local, no key) | Run `ollama pull qwen2.5:3b`; `.env.example` is already set up for it. From Docker, set `LLM_BASE_URL=http://host.docker.internal:11434/v1` |

Use `LLM_CONCURRENCY=3` with hosted providers. A small local model works from start to finish, but its plans are
noticeably weaker. `LLM_FALLBACKS` takes a list of backup providers to try when the first is out of quota.
Every setting is described in [backend/.env.example](backend/.env.example) and
[frontend/.env.example](frontend/.env.example).

## Test it

```bash
cd backend && pytest -q && ruff check .
cd frontend && npm run lint && npm run typecheck && npm test && npm run build
```

[CI](.github/workflows/ci.yml) runs these on every push, with the API tests on both SQLite and Postgres, plus dependency
audits. `python -m evals.run` in `backend/` scores real plans from the provider you've set up. Past results are in
[TESTING_REPORT.md](TESTING_REPORT.md).

## Deploy it for free

The web app runs on Vercel, the API on Render and the database on Neon. Nothing needs a disk: journal photos live in
the database.

1. **Neon:** create a project at [neon.tech](https://neon.tech) and copy the *direct* (not pooled) connection string.
2. **Render:** choose *New*, then *Blueprint*, and pick your fork. [render.yaml](render.yaml) describes the service. Fill in
   `DATABASE_URL`, `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY`. Leave `ALLOWED_ORIGINS` for step 4, and copy the
   `PROXY_SECRET` it generates.
3. **Vercel:** import your fork with **Root Directory** set to `frontend`, and add:

   | Variable | Value |
   |---|---|
   | `BACKEND_URL` | The Render address, such as `https://your-api.onrender.com` |
   | `PROXY_SECRET` | The value from step 2. The API refuses requests without it |
   | `TRUSTED_IP_HEADER` | `x-real-ip`, so sign-in limits apply per visitor |
   | `NEXT_PUBLIC_SITE_URL` | Only for a custom domain. Used in canonical links, the sitemap and share previews |

4. **Connect them:** on Render, set `ALLOWED_ORIGINS` and `PUBLIC_URL` to the Vercel address.
5. **Keep it awake:** Render's free plan sleeps after 15 idle minutes and takes about a minute to wake. The API visits its own
   address every 10 minutes to stay up. As a backup that also wakes it after a failure, set the GitHub Actions variable `API_HEALTH_URL` to `https://your-api.onrender.com/api/health` and
   [keep-warm.yml](.github/workflows/keep-warm.yml) will ping it.

**Google sign-in (optional).** Create a *Web application* OAuth client in Google Cloud with the redirect address
`<PUBLIC_URL>/api/auth/google/callback`, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on Render.

**Good to know**

- Run a single API process. Plans are made inside it; any interrupted by a restart are marked failed and can be retried.
- `GET /api/health` shows the API is up. `GET /api/health/ready` also checks the database and the AI settings.
- Cities, regions and countries never need the network. Public OpenStreetMap servers often refuse shared hosts such as
  Render; sights are then found through Wikipedia. To pin restaurants and hotels too, set `GEOAPIFY_KEY` on Render to a free
  key from [geoapify.com](https://www.geoapify.com) (3,000 lookups a day). `/api/health/ready` shows how each service last answered.
- For heavy traffic, host Photon, Nominatim, OSRM and the map tiles yourself. The public ones are free, shared and come
  with no uptime promise.

## Security

- Passwords are hashed with argon2id. Sessions are random tokens in `httpOnly` cookies and stored only as hashes.
- Every write checks the request's origin, and every trip route checks who owns the trip.
- Sign-ups, sign-ins and AI use are limited per person, with a daily cap across the whole site.
- Uploaded photos are decoded and re-encoded, which removes location data. Model output is shown as text, never as HTML.

The original hackathon code committed a Cesium token and a Google Maps key. The app no longer uses either, but both are
still in the git history and should be revoked by their owner.

## The team

Safarnama began as PUJA Travels at the Codeshastra XI hackathon in 2025, built by Jay Guri, Ayush Patel, Pakshal Jain
and Udit Sevak. It was rebuilt in December 2026; [PROJECT_AUDIT.md](PROJECT_AUDIT.md) records where it started.

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), tiles by
  [OpenFreeMap](https://openfreemap.org), drawn with [MapLibre](https://maplibre.org), routes by [OSRM](https://project-osrm.org)
- Cities, regions and countries from [GeoNames](https://www.geonames.org) (CC BY 4.0)
- Globe imagery from [NASA Visible Earth](https://visibleearth.nasa.gov)
- Weather by [Open-Meteo](https://open-meteo.com) (CC BY 4.0)
- Guide text from [Wikivoyage](https://www.wikivoyage.org) (CC BY-SA 4.0); photos from
  [Wikimedia Commons](https://commons.wikimedia.org), credited where they appear

Released under the [MIT License](LICENSE).
