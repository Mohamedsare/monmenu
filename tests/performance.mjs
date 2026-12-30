// Page de menu en « Slow 4G » simulé (1,6 Mbit/s, 150 ms, processeur 4 fois plus lent) : LCP < 3 s, JavaScript <= 150 Ko compressé.
import { chromium } from "@playwright/test";
const url = process.argv[2];
if (!url) { console.error("Usage : node tests/performance.mjs http://localhost:3000/<lien>"); process.exit(2); }
const nav = await chromium.launch();
const page = await nav.newPage({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true });
const cdp = await page.context().newCDPSession(page);
await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const type = new Map(); const poids = {};
cdp.on("Network.responseReceived", (e) => type.set(e.requestId, e.type));
cdp.on("Network.loadingFinished", (e) => { const t = type.get(e.requestId); poids[t] = (poids[t] ?? 0) + e.encodedDataLength; });
await page.goto(url, { waitUntil: "load" }); await page.waitForTimeout(1500);
const lcp = await page.evaluate(() => new Promise((ok) => new PerformanceObserver((l) => ok(l.getEntries().at(-1).startTime)).observe({ type: "largest-contentful-paint", buffered: true })));
await nav.close();
const js = Math.round((poids.Script ?? 0) / 1024);
console.log(`Contenu principal : ${(lcp / 1000).toFixed(2)} s   JavaScript : ${js} Ko   Détail (Ko) :`, Object.fromEntries(Object.entries(poids).map(([k, v]) => [k, Math.round(v / 1024)])));
process.exit(lcp < 3000 && js <= 150 ? 0 : 1);
