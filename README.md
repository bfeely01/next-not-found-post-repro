# next-not-found-post-repro

Minimal reproduction: on Vercel, a `POST` to an address that matches no route
returns `200` with the `not-found` page, while a `GET` to the same address
returns `404`.

The app is the smallest possible App Router project: a root layout, a home
page and a custom `app/not-found.tsx`. No middleware, no route handlers, no
configuration. The root layout reads one request header (step 1 below); without
that line the fault does not appear.

## Steps

```
curl -s -o /dev/null -w "%{http_code}\n" -X GET  https://<deployment>/does-not-exist
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://<deployment>/does-not-exist
```

## Results

Both steps on Next.js 16.5.3, Vercel project `next-not-found-post-repro`
(https://next-not-found-post-repro.vercel.app), 30 Dec 2026 UTC.

| Step | Where | GET | HEAD | POST | PUT | PATCH | DELETE |
|---|---|---|---|---|---|---|---|
| 0. Static not-found page (commit `86b4650`) | Local, `next build` then `next start` | 404 | | 404 | | | |
| 0. Static not-found page (commit `86b4650`) | Vercel, 05:12 UTC | 404 | 404 | 404 | 404 | 404 | 404 |
| 1. Root layout reads a request header (commit `b8d8cd6`) | Local, `next build` then `next start` | 404 | | 404 | | | |
| 1. Root layout reads a request header (commit `b8d8cd6`) | Vercel, 05:16 UTC | 404 | 404 | **200** | **200** | **200** | **200** |

All requests are to `/does-not-exist`. Every response body is the custom
not-found page.

Response headers on Vercel:

| Step | `x-matched-path` | `x-vercel-cache` | `cache-control` |
|---|---|---|---|
| 0 | `/404` | `HIT` | (static) |
| 1 | `/_not-found` | `MISS` | `private, no-cache, no-store, max-age=0, must-revalidate` |

## What triggers it

One change separates step 0 from step 1: the root layout calls `headers()`.
That makes every page, including the not-found page, render per request
(`ƒ /_not-found` in the build output) instead of being built once.

With the not-found page rendered per request, Vercel answers `404` to `GET`
and `HEAD` and `200` to every other method. The same build served by
`next start` answers `404` to all of them.

Expected: `404` for every method, as `next start` gives.

## A workaround that holds

Commit `3d1e527` adds one file, `app/guarded/[...unknown]/page.tsx`, a
catch-all page whose only job is to call `notFound()`. An unmatched address
under `/guarded` is then served by that route and not by the built-in
`/_not-found` one. Same deployment, 30 Dec 2026, 05:43 UTC:

| Address | `x-matched-path` | GET | HEAD | POST | PUT | PATCH | DELETE |
|---|---|---|---|---|---|---|---|
| `/nope` | `/_not-found` | 404 | 404 | **200** | **200** | **200** | **200** |
| `/guarded/nope` | `/guarded/[...unknown]` | 404 | 404 | 404 | 404 | 404 | 404 |
| `/guarded/a/b/c` | `/guarded/[...unknown]` | 404 | 404 | 404 | 404 | 404 | 404 |

Checked again on `next@16.6.0-canary.40` (commit `5cd070f`, 30 Dec 2026,
06:00 UTC): the same results in both rows. `main` now tracks canary; the
tables above were made on 16.5.3.

Both show the same custom not-found page. So the wrong status belongs to the
built-in `/_not-found` route when it is rendered per request on Vercel; a
`notFound()` thrown from an ordinary route is answered correctly for every
method.
