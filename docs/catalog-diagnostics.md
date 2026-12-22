# Catalog diagnostics

Catalog diagnostics are read-only administrative checks against the Supabase
commerce tables. They do not write catalog data or invalidate the storefront's
cached normalized catalog.

## Protected endpoint

The endpoint is:

```text
GET /api/admin/catalog/diagnostics
```

It requires the same server-side administrative secret used by catalog sync:

```http
Authorization: Bearer <CATALOG_SYNC_SECRET>
```

Missing and incorrect credentials return HTTP `401`. The response contains
counts, minimal product/variant identifiers for detected issues, and safe sync
statistics. It never includes environment values, database credentials, sync
metadata, or stored provider payloads.

## Run the readable check

Start the application in one terminal:

```bash
npm run dev
```

Run diagnostics in another terminal:

```bash
npm run catalog:check
```

The command loads `CATALOG_SYNC_SECRET` from `.env.local` when the installed
Node.js runtime supports `process.loadEnvFile`. Otherwise, export the variable
in the shell before running the command. Credentials are used only for the
authorization header and are never printed.

The script targets `http://localhost:3000` by default. To check another running
deployment, provide its origin without a path:

```powershell
$env:CATALOG_ADMIN_BASE_URL = "https://your-deployment.example"
npm run catalog:check
```

## Checks returned

The diagnostic report includes:

- Total and active product counts
- Total and active variant counts
- Products with no variants
- Products and variants without Printful IDs
- Products with no images
- Duplicate slugs
- Variants without valid prices
- Variants missing size or color values
- The most recent Printful sync summary
- The last successful Printful sync time

Table reads are paginated so the report is not limited to Supabase's first
result page.

## Trigger synchronization from npm

The optional synchronization command uses the same protected server endpoint:

```bash
npm run catalog:sync
```

This command mutates the database. Apply all Supabase migrations and verify the
Printful/Supabase credentials before using it. Neither npm command embeds a
credential in `package.json`.

## Storefront status

`SupabaseCatalogProvider` is the active runtime provider. The local provider is
retained only for the explicit non-production
`COMMERCE_CATALOG_FALLBACK=local` fallback and migration/reference work.

## Monitoring and recovery

Point an uptime monitor at `GET /api/health/catalog` on the Vercel origin that
serves this app. Check every five minutes and alert on two consecutive timeouts
or non-200 responses. The endpoint does not send notifications itself.

- HTTP 200 with `{"available":true}` means all four public table reads succeeded.
  An empty table is valid. Use the protected diagnostics for inventory checks.
- HTTP 503 with `{"available":false}` means at least one read failed or timed out.
  The check bypasses the snapshot, requests at most one ID per table and returns
  no rows. It uses the same public credentials as the storefront.
- Search Vercel logs for `[catalog]` if a read fails. Check project availability,
  the deployment's public URL and publishable key, migrations and read policies.
  After recovery, verify the probe, a known product and a search for that item.
  A temporary outage needs no resync or redeploy. Changing public environment
  variables requires rebuilding the app.

Pages and the sitemap render on request from a shared Supabase snapshot.
Successful reads are cached per project for five minutes by default
(`CATALOG_REVALIDATE_SECONDS`). A successful admin sync invalidates that cache.
A previous snapshot can still support browsing during a failed refresh.
Shipping quotes and checkout always recheck the current variants and prices
with server credentials. The database read budget is four seconds per operation.

With no usable snapshot, the shop shows a retry button, the home page keeps
its artwork and informational pages remain accessible. Stored carts stay in
the browser until the catalog can resolve their lines. The sitemap still lists
static pages and collections. Product URLs return when the catalog recovers.

## Test an outage locally

Run `npm run test:catalog` with Playwright Chromium installed and ports 3110
and 3111 free. It builds and starts Next.js with a loopback database fixture
and synthetic credentials. It checks failed and partial reads, recovery, saved
carts, mobile overlays, and the checkout guard. This command replaces the local
`.next` build. Run `npm run build` with your normal environment before using
`npm start` again.
