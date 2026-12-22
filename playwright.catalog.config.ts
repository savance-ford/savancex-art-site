import { randomUUID } from "node:crypto";
import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3110";

export default defineConfig({
  testDir: "./tests/recovery",
  testMatch: "catalog.ts",
  workers: 1,
  reporter: "list",
  timeout: 60_000,
  use: { baseURL },
  webServer: {
    // The fixture only starts inside the test, after this production build.
    command:
      "npm run build && npm run start -- --hostname 127.0.0.1 --port 3110",
    url: baseURL + "/robots.txt",
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      // Give every run its own cold catalog, even across local rebuilds.
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:3111/" + randomUUID(),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "fixture-public",
      SUPABASE_SECRET_KEY: "fixture-admin",
      CATALOG_REVALIDATE_SECONDS: "300",
      PRINTFUL_TOKEN: "",
      STRIPE_SECRET_KEY: "",
    },
  },
});
