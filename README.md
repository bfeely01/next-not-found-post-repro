# next-not-found-post-repro

Minimal reproduction: on Vercel, a `POST` to an address that matches no route
returns `200` with the `not-found` page, while a `GET` to the same address
returns `404`.

The app is the smallest possible App Router project: a root layout, a home
page and a custom `app/not-found.tsx`. No middleware, no route handlers, no
configuration.

## Steps

```
curl -s -o /dev/null -w "%{http_code}\n" -X GET  https://<deployment>/does-not-exist
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://<deployment>/does-not-exist
```

Results are recorded below once deployed.
