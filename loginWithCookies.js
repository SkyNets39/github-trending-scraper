// loginWithCookies.js
const puppeteer = require("puppeteer");
const fs = require("fs");

async function loginWithCookies() {
  const browser = await puppeteer.launch({
    headless: true,
    defaultViewport: null,
  });

  const page = await browser.newPage();

  try {
    const cookies = JSON.parse(fs.readFileSync("github_cookies.json", "utf8"));
    await page.setCookie(...cookies);
  } catch (err) {
    console.error("⚠️ Failed to load cookies:", err.message);
  }

  await page.goto("https://github.com/", { waitUntil: "networkidle2" });

  try {
    await page.waitForSelector("img.avatar-user", { timeout: 10000 });
    console.log("✅ Logged in to GitHub successfully using cookies.");
  } catch {
    console.log("❌ Failed to log in with cookies.");
  }

  return { browser, page };
}

module.exports = loginWithCookies;
