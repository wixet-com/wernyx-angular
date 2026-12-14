# Deploying an app

What a production deployment of an app built on this base needs around the build: one origin for the app, the API and the sign-in provider, HTTP caching that never serves a stale shell or another user's data, and security headers. The reference app uses nginx; any server or CDN with the same rules works.

## 1. One origin

The browser talks to a single origin, as in development (the reference frontend's [`docs/development.md`](https://github.com/wixet-com/wernyx-starter/blob/main/reference/frontend/docs/development.md)):

| Path      | Target                                    |
| --------- | ----------------------------------------- |
| `/`       | The build (`dist/<app>/browser`)          |
| `/api/*`  | The wx-api API, without the `/api` prefix |
| `/auth/*` | Better Auth, at `/api/auth/*`             |

No CORS is needed, the session cookie stays first-party, and the default `provideWxApi()` works unchanged. If the API lives on another origin, pass `baseUrl` and configure CORS in wx-api instead.

Better Auth in production: the app's origin in `trustedOrigins`, `issuer`/`audience` with the real URL, and `Secure` cookies (`SameSite=Lax`).

## 2. Caching

| What                                                     | `Cache-Control`                       | Why                                                                                                                                                       |
| -------------------------------------------------------- | ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.html` and every SPA route                         | `no-cache`                            | Revalidated on each load, so a deployment is picked up at once                                                                                            |
| `boot.js` (unhashed, from `public/`)                     | `no-cache`                            | Same name in every build                                                                                                                                  |
| Hashed files (`main-CNZS6EYD.js`, `chunk-…`, `styles-…`) | `public, max-age=31536000, immutable` | The name changes when the content does                                                                                                                    |
| `/api/*` and `/auth/*`                                   | Never cached by the proxy or CDN      | Per-user data; wx-api answers `no-store`                                                                                                                  |
| `*.map`                                                  | Not published                         | The production build writes hidden source maps to upload to Sentry ([monitoring.md](monitoring.md#source-maps-and-releases)); delete them after uploading |

Two rules around deployments:

- **A missing asset is a `404`, never `index.html`.** Otherwise a tab still on the previous build gets HTML for a `.js` file. With a `404`, `reloadOnStaleBuild()` (from `@wernyx/ui`, registered with `withNavigationErrorHandler`) loads the page again with the new build. It reloads at most once every 10 s.
- **Keep the previous build's hashed files for a while** (a few days) by adding the new files next to them rather than replacing the directory. Open tabs keep working until they navigate; the reload above covers whatever was pruned.

In the browser, the API data cache is TanStack Query's, in memory only: nothing is stored on disk. It is cleared before another identity is published (`onIdentityChange: injectApiCacheReset()`), and `WxAuthSession` tells the app's other tabs to check the session at once (`crossTab`, a `BroadcastChannel` named `wx-auth`). Two apps on the same origin with different sessions need different `crossTab` names.

## 3. Security headers

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
```

- `style-src 'unsafe-inline'`: Angular adds component styles as `<style>` elements at runtime. Removing it requires a per-request nonce (`ngCspNonce`).
- `script-src 'self'`: the theme script is a file (`boot.js`) for this reason. By default the production build also inlines the critical CSS and loads the full stylesheet as `media="print"` with a small inline `<script>` that switches it on; the policy blocks that script and the page keeps only the critical CSS. The reference app turns the inlining off (`"optimization": { "styles": { "inlineCritical": false } }` in `angular.json`); do the same, or allow that script's hash.
- `connect-src`: add the API origin if it is not the same (`baseUrl`), and Sentry's ingest host (for example `https://*.ingest.sentry.io`) unless the app sends its events through a same-origin `tunnel` ([monitoring.md](monitoring.md#content-security-policy-and-ad-blockers)).
- Fonts or images from other origins need their own entries.

## 4. Example: nginx

```nginx
server {
  listen 443 ssl;
  server_name app.example.com;
  root /srv/app/browser;

  # add_header in a location replaces the server ones: every location includes the same file.
  include snippets/app-security-headers.conf;

  location /api/ {
    proxy_pass http://127.0.0.1:3000/;          # trailing slash: /api/products → /products
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_no_cache 1;
    proxy_cache_bypass 1;
  }

  location /auth/ {
    proxy_pass http://127.0.0.1:3001/api/auth/;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_no_cache 1;
    proxy_cache_bypass 1;
  }

  # Hashed build files (8-character hash before the extension).
  location ~* "-[A-Za-z0-9_-]{8}\.(js|css)$" {
    include snippets/app-security-headers.conf;
    add_header Cache-Control "public, max-age=31536000, immutable";
    try_files $uri =404;
  }

  # Any other file: served if it exists, 404 otherwise (never index.html).
  location ~* \.[a-z0-9]+$ {
    include snippets/app-security-headers.conf;
    add_header Cache-Control "no-cache";
    try_files $uri =404;
  }

  # SPA routes: the shell, always revalidated.
  location / {
    include snippets/app-security-headers.conf;
    add_header Cache-Control "no-cache";
    try_files $uri /index.html;
  }
}
```

`snippets/app-security-headers.conf` holds the headers of section 3 as `add_header … always;` lines.

## 5. Checklist

- [ ] `pnpm check` passes and the build is the production one (`ng build`, hashed names).
- [ ] `curl -I` on `/`, `/products`, `/boot.js` → `no-cache`; on a `main-….js` → `immutable`; on `/missing-AB12CD34.js` → `404`.
- [ ] `curl -I` on an `/api/` route → `no-store`, and no `Age`/`X-Cache: HIT` from a CDN.
- [ ] Better Auth's `trustedOrigins`, `issuer` and `audience` use the real origin; cookies are `Secure`.
- [ ] Signing out in one tab signs out the others; signing in as another user in one tab switches the others.
- [ ] After a deployment, a tab opened before it can still navigate (it reloads once).
- [ ] Error monitoring: the build has the DSN and release, its source maps are uploaded and no `.map` is served, and an error thrown from the console arrives in Sentry without query strings.
