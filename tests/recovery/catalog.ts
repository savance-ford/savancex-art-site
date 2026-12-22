import { once } from "node:events";
import { createServer } from "node:http";
import { expect, test } from "@playwright/test";
import { sampleDestination } from "../fixtures/shipping";

const tables: Record<string, object[]> = {
  products: [
    {
      id: "p1",
      storefront_id: "tee",
      name: "Ink Tee",
      slug: "ink-tee",
      active: true,
      featured: true,
      metadata: {},
      printful_sync_product_id: 1,
    },
  ],
  product_variants: [
    {
      id: "v1",
      product_id: "p1",
      storefront_variant_id: "tee-m",
      active: true,
      color: "Black",
      size: "M",
      retail_price: 34,
      currency: "USD",
      printful_sync_variant_id: 1,
      printful_catalog_variant_id: 1,
    },
  ],
  product_images: [],
  product_features: [],
};

test("a cold outage preserves shopping data and recovers without a rebuild", async ({
  page,
  request,
}) => {
  let mode = "offline";
  const writes: string[] = [];
  const database = createServer((req, res) => {
    const path = new URL(req.url!, "http://localhost").pathname;
    if (req.method !== "GET") writes.push(path);
    const table = path.split("/").pop()!;
    if (mode === "hang") return;
    if (mode === "malformed" && table === "products") {
      res.writeHead(200, { "Content-Type": "application/json" }).end("null");
      return;
    }
    if (
      mode === "offline" ||
      (mode === "partial" && table === "product_variants")
    ) {
      res.writeHead(503).end("private fixture error");
      return;
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(tables[table]));
  });
  database.listen(3111, "127.0.0.1");
  await once(database, "listening");

  async function checkHealth(available: boolean) {
    const response = await request.get("/api/health/catalog");
    expect(response.status()).toBe(available ? 200 : 503);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(await response.json()).toEqual({ available });
  }

  try {
    await checkHealth(false);
    for (const path of [
      "/",
      "/shop",
      "/shop/t-shirts",
      "/collections/after-hours",
      "/search?q=ink",
      "/products/ink-tee",
      "/cart",
      "/checkout",
    ]) {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html.includes("Shop temporarily unavailable."), path).toBe(true);
      expect(html).not.toContain("private fixture error");
      expect(html).not.toContain('data-action="add-product"');
    }
    expect((await request.get("/contact")).status()).toBe(200);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/contact</loc>");
    expect(sitemap).not.toContain("/products/ink-tee");

    mode = "malformed";
    await checkHealth(false);
    await page.goto("/shop");
    await expect(page.locator("main")).toContainText(
      "Shop temporarily unavailable.",
    );
    mode = "offline";
    const saved = JSON.stringify([
      { productId: "tee", variantId: "tee-m", quantity: 2 },
    ]);
    const legacy = JSON.stringify([
      { productId: "tee", color: "Black", size: "M", qty: 2 },
    ]);
    await page.goto("/contact");
    await page.evaluate(
      (value) => localStorage.setItem("savancex-cart-v2", value),
      saved,
    );
    await page.goto("/checkout");
    await expect(page.locator("main")).toContainText(
      "Shop temporarily unavailable.",
    );
    await expect(page.locator("main form")).toHaveCount(0);
    expect(
      await page.evaluate(() => localStorage.getItem("savancex-cart-v2")),
    ).toBe(saved);

    // The drawer and search overlay also need a recovery path on mobile.
    await page.setViewportSize({ width: 360, height: 780 });
    for (const action of ["cart", "search"]) {
      await page
        .locator('[data-action="open-' + action + '"]:visible')
        .first()
        .click();
      const overlay = page.locator(
        action === "cart" ? ".drawer.is-open" : ".search-overlay.is-open",
      );
      await expect(overlay).toContainText("Shop temporarily unavailable.");
      await expect(
        overlay.getByRole("button", { name: "Try again" }),
      ).toBeVisible();
      expect(
        await overlay.evaluate(
          (element) => element.scrollWidth <= element.clientWidth,
        ),
      ).toBe(true);
      await page.keyboard.press("Escape");
      await expect(overlay).toHaveCount(0);
    }
    mode = "partial";
    await checkHealth(false);
    await page.evaluate((value) => {
      localStorage.removeItem("savancex-cart-v2");
      localStorage.setItem("savancex-cart-v1", value);
    }, legacy);
    await page.goto("/cart");
    await expect(page.locator("main")).toContainText(
      "Shop temporarily unavailable.",
    );
    expect(
      await page.evaluate(() => localStorage.getItem("savancex-cart-v2")),
    ).toBeNull();
    expect(
      await page.evaluate(() => localStorage.getItem("savancex-cart-v1")),
    ).toBe(legacy);

    const linkedPage = await page.context().newPage();
    await linkedPage.goto("/contact");
    mode = "healthy";
    await page
      .locator("main")
      .getByRole("button", { name: "Try again" })
      .click();
    await expect(page.locator("main .cart-line")).toContainText("Ink Tee");
    await expect(page.locator("[data-cart-count]:visible").first()).toHaveText(
      "2",
    );
    await checkHealth(true);
    // A Next link can reuse a shell that mounted while the shop was offline.
    await linkedPage.locator("header .wordmark").click();
    await expect(linkedPage.locator("main")).toContainText("Ink Tee");
    await expect(
      linkedPage.locator("[data-cart-count]:visible").first(),
    ).toHaveText("2");
    await linkedPage.close();
    expect(await (await request.get("/sitemap.xml")).text()).toContain(
      "/products/ink-tee",
    );
    await page.goto("/search?q=ink");
    await expect(page.locator("main")).toContainText("1 result");
    await expect(page.locator("main")).toContainText("Ink Tee");
    expect(await (await request.get("/search?q=unmatched")).text()).toContain(
      "No result.",
    );
    expect((await request.get("/products/unknown")).status()).toBe(404);

    // A cached page may remain browsable, but writes require fresh prices.
    mode = "offline";
    await checkHealth(false);
    await page.goto("/products/ink-tee");
    await expect(page.locator("main")).toContainText("Ink Tee");
    const address = {
      ...sampleDestination,
      name: "Test Customer",
      email: "test@example.com",
    };
    const items = [{ variantId: "tee-m", quantity: 2 }];
    const quote = await request.post("/api/shipping/quote", {
      data: { items, address },
    });
    expect(quote.status()).toBe(503);
    mode = "hang";
    const checkout = await request.post("/api/stripe/checkout", {
      data: { items, shippingAddress: address, shippingMethodId: "STANDARD" },
      timeout: 10_000,
    });
    expect(checkout.status()).toBe(503);
    expect(await checkout.text()).toContain(
      "catalog is temporarily unavailable",
    );
    expect(writes).toEqual([]);
  } finally {
    database.close();
    database.closeAllConnections();
  }
});
