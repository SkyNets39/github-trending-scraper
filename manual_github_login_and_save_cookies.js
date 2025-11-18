const puppeteer = require("puppeteer");
const fs = require("fs");

(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    defaultViewport: null,
  });

  const page = await browser.newPage();
  await page.goto("https://github.com/login", { waitUntil: "networkidle2" });

  console.log("📝 Please log in manually (including 2FA if prompted)...");

  // Wait until the GitHub dashboard is loaded
  try {
    await page.waitForFunction(
      () =>
        window.location.href === "https://github.com/" ||
        window.location.href.startsWith("https://github.com/dashboard"),
      { timeout: 120000 } // Wait up to 2 minutes
    );

    // Optional: check if profile image or username appears
    await page.waitForSelector("img.avatar-user, .user-profile-link", {
      timeout: 30000,
    });

    const cookies = await page.cookies();
    fs.writeFileSync("github_cookies.json", JSON.stringify(cookies, null, 2));
    console.log("✅ Fully logged in. Cookies saved to github_cookies.json");
  } catch (err) {
    console.log("❌ Timeout or error waiting for login confirmation.");
  }

  await browser.close();
})();
