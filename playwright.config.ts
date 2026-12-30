import { defineConfig } from "@playwright/test";
// Ces tests créent des comptes : ils ne tournent que sur un Supabase local.
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")) throw new Error("Lancez les tests avec un Supabase local (voir README.md).");
export default defineConfig({
  testDir: "tests/e2e", timeout: 60_000, expect: { timeout: 10_000 }, workers: 3, fullyParallel: true, reporter: "line",
  globalSetup: "./tests/e2e/preparer.ts",
  use: { baseURL: "http://localhost:3100", locale: "fr-FR", timezoneId: "Africa/Ouagadougou", viewport: { width: 360, height: 780 }, hasTouch: true, serviceWorkers: "block" },
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/robots.txt", reuseExistingServer: true },
});
