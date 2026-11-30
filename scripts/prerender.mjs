/**
 * Post-build prerender: snapshots every route of the built SPA into
 * dist/<route>/index.html using the system Chrome. On GitHub Pages this
 * makes deep links return real 200s with per-page meta tags already in
 * the HTML — crawlers no longer need JavaScript to see the content.
 *
 * Run automatically via `npm run predeploy` (after vite build).
 */
import { spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { chromium } from "playwright-core";

const PORT = 5299;
const DIST = "dist";
const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

// Static routes + blog slugs pulled from the data file
const blogSource = readFileSync("src/data/blog.ts", "utf-8");
const slugs = [...blogSource.matchAll(/^\s*slug: "([a-z0-9-]+)",$/gm)].map((m) => m[1]);

const routes = [
  "/",
  "/services",
  "/services/static-website-development",
  "/services/dynamic-website-development",
  "/pricing",
  "/blog",
  ...slugs.map((s) => `/blog/${s}`),
  "/about",
  "/contact",
];

// Keep the un-prerendered shell as the SPA fallback for unknown paths
copyFileSync(join(DIST, "index.html"), join(DIST, "404.html"));

// Serve dist locally
const server = spawn("npx", ["vite", "preview", "--port", String(PORT), "--strictPort"], {
  shell: true,
  stdio: "ignore",
});

const waitForServer = async () => {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://localhost:${PORT}/`);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("vite preview did not start");
};

try {
  await waitForServer();
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });
  const page = await browser.newPage();

  for (const route of routes) {
    await page.goto(`http://localhost:${PORT}${route}`, { waitUntil: "networkidle" });
    // let framer-motion entrance animations finish so content is visible statically
    await page.waitForTimeout(600);
    const html = "<!doctype html>\n" + (await page.content()).replace(/^<!doctype html>/i, "").trim();

    const outFile =
      route === "/" ? join(DIST, "index.html") : join(DIST, route.slice(1), "index.html");
    mkdirSync(dirname(outFile), { recursive: true });
    writeFileSync(outFile, html);
    console.log(`prerendered ${route} -> ${outFile}`);
  }

  await browser.close();
  console.log(`\nDone: ${routes.length} routes prerendered.`);
} finally {
  // vite preview spawns a child on Windows; kill the tree
  spawn("taskkill", ["/pid", String(server.pid), "/f", "/t"], { shell: true, stdio: "ignore" });
}
