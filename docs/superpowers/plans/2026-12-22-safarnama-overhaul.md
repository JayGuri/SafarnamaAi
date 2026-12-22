# Safarnama overhaul: review findings and plan

Source: a full-project review at `c4ae7af` (41 findings: 3 critical, 20 significant, 18 polish). Numbers in brackets refer to it.

## Direction
- **The idea:** the site opens on the real Earth, lit by where the sun is right now. Pick a place and the globe takes you there; the same journey continues on a street-level map inside the plan.
- **Colour:** night `#0d1b4c`, ink `#16204a`, marigold `#ffb81c` (actions), rani `#c9175d` (routes and emphasis), lagoon `#0b6e8f`, mist `#eef2fb`, white.
- **Type:** Anek Latin, by the Indian foundry Ek Type. One family; headlines use its wide, heavy end.
- **Not doing:** cream and terracotta, kickers above headings, 01/02/03 numerals, dot-joined metadata, arrows on links, a fade-up on every section.
- **Cost stays at zero:** keyless or free services only.

## Technology
| Was | Now | Why |
|---|---|---|
| CesiumJS (1.79 MB gzip, 14 MB of assets) | MapLibre GL 6 (0.27 MB gzip plus a worker), OpenFreeMap streets | One engine from orbit to street level |
| Cesium on the home page | Own WebGL2 shader, no library | Real day and night, sharp edges, draws only when needed |

## Work
- [x] **1. Design system:** tokens, type, buttons, fields, header, footer, contrast [27, 28, 29]
- [x] **2. Home:** live Earth, pick a destination, start the planner from the hero [16, 29, 39]
- [x] **3. Places:** built-in city list for instant autocomplete and globe preview without an account [2, 15]
- [x] **4. Maps:** MapLibre on planner (all screen sizes), progress, trip, share, community, journal; zoom buttons; stays on the map [14, 15, 17, 18, 27]
- [x] **5. Planner form:** autosave with step, return to Review after an edit [13]
- [x] **6. Trip page:** layout, failed polls, mobile beacon tap, calendar export [24, 25, 26, 30]
- [x] **7. SEO:** destination guides, server-rendered metadata for shares and listings, share images, sitemap, canonicals, robots, icons [20, 21, 22, 38]
- [x] **8. Backend safety:** sign-up throttle, global daily cap, anonymous lookups per IP, concurrency and time limits, journal and clone caps [1, 2, 10, 11, 33]
- [x] **9. Backend correctness:** refine race and repeats, stay changes, geocoder outages, region radius, blocking work off the event loop [4, 6, 7, 8, 9]
- [x] **10. Group trips:** private contact details shared only between organiser and members [3]
- [x] **11. Account:** change password [12]; toasts visible above dialogs [23]; security headers [32]
- [x] **12. Clean-up:** dead code, dependencies, stale docs [39, 40]
- [x] **Check:** tests, lint, types, build, screenshots at 1440 and 390 px, Lighthouse, keyboard

## Needs the owner
- Password reset by email needs an email provider account [12].
- A CAPTCHA needs a Turnstile key [1]. The throttle and global cap cover the risk until then.
