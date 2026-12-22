import { CATALOG_TIMEOUT_MS } from "@/lib/commerce/catalog-policy";
import { getSupabasePublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

const tables = [
  "products",
  "product_variants",
  "product_images",
  "product_features",
] as const;

// Probe the public read path independently of any last known good snapshot.
// A legitimately empty store is reachable. Detailed diagnostics remain private.
export async function GET() {
  let available = false;
  try {
    const client = getSupabasePublicClient();
    const signal = AbortSignal.timeout(CATALOG_TIMEOUT_MS);
    const results = await Promise.all(
      tables.map((table) =>
        client
          .from(table)
          .select("id")
          .limit(1)
          .abortSignal(signal)
          .retry(false),
      ),
    );
    available = results.every(
      ({ data, error }) => !error && Array.isArray(data),
    );
  } catch {
    // Never expose database errors, configuration or row data to a monitor.
  }

  if (!available) console.error("[catalog] health check failed");
  return Response.json(
    { available },
    { status: available ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
