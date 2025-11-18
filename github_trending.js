"use strict";
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, "__esModule", { value: true });
const puppeteer_extra_1 = __importDefault(require("puppeteer-extra"));
const puppeteer_extra_plugin_stealth_1 = __importDefault(
  require("puppeteer-extra-plugin-stealth")
);
const pg_1 = require("pg");
// Use stealth plugin to avoid detection
puppeteer_extra_1.default.use((0, puppeteer_extra_plugin_stealth_1.default)());
(async () => {
  // DB setup
  const client = new pg_1.Client({
    connectionString:
      "postgresql://neondb_owner:npg_Czy9FN5inSGQ@ep-still-dawn-ah3916vv-pooler.c-3.us-east-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
  });
  await client.connect();
  console.log("🔌 Connected to PostgreSQL");
  await client.query(`
   CREATE TABLE IF NOT EXISTS github_trending_profiles (
    github_url TEXT PRIMARY KEY,
    repo_url TEXT,
    organization TEXT,
    location TEXT,
    timezone TEXT,
    personal_page_url TEXT,
    orcid_url TEXT,
    x_url TEXT,
    linkedin_url TEXT,
    email TEXT,
    statistics JSONB,
    pinned_repos JSONB
    );
  `);
  console.log("📦 Ensured table github_trending_profiles exists");
  const loginWithCookies = require("./loginWithCookies");
  const { browser, page } = await loginWithCookies();
  // 1️⃣ Visit GitHub trending
  await page.goto("https://github.com/trending", {
    waitUntil: "domcontentloaded",
  });
  console.log("🔎 Opened GitHub trending");
  // 2️⃣ Get trending repo URLs
  const repoUrls = await page.evaluate(() => {
    const repoAnchors = document.evaluate(
      "//a[contains(@data-hydro-click, 'REPOSITORY')]",
      document,
      null,
      XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
      null
    );
    const urls = [];
    for (let i = 0; i < repoAnchors.snapshotLength; i++) {
      const el = repoAnchors.snapshotItem(i);
      if (el && el.href) {
        const fullUrl = el.href.startsWith("/")
          ? `https://github.com${el.getAttribute("href")}`
          : el.href;
        urls.push(fullUrl);
      }
    }
    return urls;
  });
  console.log(`✅ Found ${repoUrls.length} trending repos`);
  // 3️⃣ For each repo, scrape contributor URLs via DOM
  for (const repoUrl of repoUrls.slice(0, 3)) {
    const contributorsUrl = `${repoUrl}/graphs/contributors`;
    console.log(`🔎 Visiting contributors page: ${contributorsUrl}`);
    try {
      await page.goto(contributorsUrl, { waitUntil: "domcontentloaded" });
      await page.evaluate(async () => {
        await new Promise((resolve) => {
          let totalHeight = 0;
          const distance = 100;
          const timer = setInterval(() => {
            const scrollHeight = document.body.scrollHeight;
            window.scrollBy(0, distance);
            totalHeight += distance;
            if (totalHeight >= scrollHeight) {
              clearInterval(timer);
              resolve();
            }
          }, 100);
        });
      });
      // Pure DOM-based scraping
      const contributorUrls = await page.evaluate(() => {
        return Array.from(document.querySelectorAll("h2 a.prc-Link-Link-85e08"))
          .map((a) => {
            const href = a.getAttribute("href");
            return href ? `https://github.com${href}` : null;
          })
          .filter(Boolean);
      });
      console.log(`✅ Found ${contributorUrls.length} contributors`);
      // 4️⃣ Visit each contributor profile
      for (const contributorUrl of contributorUrls) {
        console.log(`🔎 Scraping profile: ${contributorUrl}`);
        try {
          await page.goto(contributorUrl, { waitUntil: "domcontentloaded" });
          const profileData = await page.evaluate(() => {
            var _a, _b, _c, _d, _e;
            const getText = (sel) => {
              var _a, _b;
              return (
                ((_b =
                  (_a = document.querySelector(sel)) === null || _a === void 0
                    ? void 0
                    : _a.textContent) === null || _b === void 0
                  ? void 0
                  : _b.trim()) || null
              );
            };
            const org = getText("span.p-org");
            const location = getText("li[itemprop='homeLocation'] .p-label");
            const timezone = null;
            const personalPage =
              ((_a = document.querySelector("li[itemprop='url'] a")) === null ||
              _a === void 0
                ? void 0
                : _a.getAttribute("href")) || null;
            const orcidUrl =
              ((_b = Array.from(document.querySelectorAll("a")).find((a) =>
                a.href.includes("orcid.org")
              )) === null || _b === void 0
                ? void 0
                : _b.href) || null;
            const xUrl =
              ((_c = Array.from(document.querySelectorAll("a")).find(
                (a) =>
                  a.href.includes("twitter.com") || a.href.includes("x.com")
              )) === null || _c === void 0
                ? void 0
                : _c.href) || null;
            const linkedinUrl =
              ((_d = Array.from(document.querySelectorAll("a")).find((a) =>
                a.href.includes("linkedin.com")
              )) === null || _d === void 0
                ? void 0
                : _d.href) || null;
            // ✅ New email logic
            const emailEl = document.querySelector('a[href^="mailto:"]');
            const email =
              ((_e =
                emailEl === null || emailEl === void 0
                  ? void 0
                  : emailEl.getAttribute("href")) === null || _e === void 0
                ? void 0
                : _e.replace("mailto:", "").trim()) || null;
            const pinnedRepoLinks = [];
            const snapshot = document.evaluate(
              "//a[contains(@data-hydro-click,'PINNED_REPO')]",
              document,
              null,
              XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,
              null
            );
            for (let i = 0; i < snapshot.snapshotLength; i++) {
              const element = snapshot.snapshotItem(i);
              if (
                element === null || element === void 0 ? void 0 : element.href
              )
                pinnedRepoLinks.push(element.href);
            }
            const stats = {
              followers: getText("a[href$='?tab=followers'] span") || "0",
              stars: getText("a[href$='?tab=stars'] span") || "0",
            };
            return {
              organization: org,
              location,
              timezone,
              personal_page_url: personalPage,
              orcid_url: orcidUrl,
              x_url: xUrl,
              linkedin_url: linkedinUrl,
              email: email,
              pinnedRepos: pinnedRepoLinks,
              statistics: stats,
            };
          });
          // 🔎 Visit each pinned repo and get the README
          const pinnedReposData = [];
          for (const pinnedRepoUrl of profileData.pinnedRepos) {
            console.log(`🔍 Visiting pinned repo: ${pinnedRepoUrl}`);
            try {
              await page.goto(pinnedRepoUrl, {
                waitUntil: "domcontentloaded",
                timeout: 60000,
              });
              const readmeContent = await page.evaluate(() => {
                var _a, _b;
                const readmeElement = document.querySelector(".markdown-body");
                return (_b =
                  (_a =
                    readmeElement === null || readmeElement === void 0
                      ? void 0
                      : readmeElement.textContent) === null || _a === void 0
                    ? void 0
                    : _a.trim()) !== null && _b !== void 0
                  ? _b
                  : null;
              });
              pinnedReposData.push({
                url: pinnedRepoUrl,
                readme: readmeContent,
              });
              console.log(`✅ Fetched README from: ${pinnedRepoUrl}`);
            } catch (err) {
              console.warn(
                `❌ Failed to fetch README from ${pinnedRepoUrl}: ${err.message}`
              );
              pinnedReposData.push({
                url: pinnedRepoUrl,
                readme: null,
              });
            }
          }
          // Insert into DB
          await client.query(
            `
            INSERT INTO github_trending_profiles
            (github_url, repo_url, organization, location, timezone, personal_page_url, orcid_url, x_url, linkedin_url, email, statistics, pinned_repos)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            ON CONFLICT (github_url) DO NOTHING
          `,
            [
              contributorUrl,
              repoUrl,
              profileData.organization,
              profileData.location,
              profileData.timezone,
              profileData.personal_page_url,
              profileData.orcid_url,
              profileData.x_url,
              profileData.linkedin_url,
              profileData.email, // ✅ New email field
              JSON.stringify(profileData.statistics),
              JSON.stringify(pinnedReposData),
            ]
          );
          console.log(`✅ Inserted profile for: ${contributorUrl}`);
        } catch (err) {
          console.error(`❌ Failed to scrape contributor profile: ${err}`);
        }
      }
    } catch (err) {
      console.error(`❌ Failed to scrape contributors for ${repoUrl}: ${err}`);
    }
  }
  await browser.close();
  await client.end();
  console.log("🚪 Done scraping GitHub trending contributors and profiles!");
})();
