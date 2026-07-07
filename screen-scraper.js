// screen-scraper.js — runs ONLY on screener.in/explore/ page as content script

// CRITICAL: Check if we're in a browser context before doing anything
if (typeof window === "undefined" || typeof document === "undefined") {
  // This is running in service worker - do nothing and exit
  console.log("[SL Scraper] Running in service worker context - skipping");
  // Exit immediately - don't execute any more code
} else {
  // This is running in a real browser context
  (function () {
    if (window.__SL_SCRAPER_RAN__) return;
    window.__SL_SCRAPER_RAN__ = true;

    console.log("[SL Scraper] Starting on /explore/ page...");

    function extractScreens() {
      const allScreens = [];
      const personalIds = new Set();
      const seen = new Set();

      // ── Find "Your screens" section ────────────────────────────────
      const headings = document.querySelectorAll("h2, h3, h4");
      for (const h of headings) {
        if (h.innerText?.includes("Your screens")) {
          const card = h.closest(".card") || h.parentElement;
          card?.querySelectorAll('a[href*="/screens/"]').forEach((a) => {
            const m = a.getAttribute("href").match(/\/screens\/(\d+)/);
            if (m) personalIds.add(m[1]);
          });
          console.log(
            `[SL Scraper] Your screens section: ${personalIds.size} personal screens`,
          );
          break;
        }
      }

      // ── Extract ALL screen links ──────────────────────────────────
      document
        .querySelectorAll('a.screen-item[href*="/screens/"]')
        .forEach((a) => {
          const m = a.getAttribute("href").match(/\/screens\/(\d+)/);
          if (!m || seen.has(m[1])) return;
          const nameEl = a.querySelector(".font-weight-500, strong, h3, h4");
          const name =
            nameEl?.innerText?.trim() || a.innerText?.split("\n")[0]?.trim();
          if (name && name.length >= 2) {
            seen.add(m[1]);
            allScreens.push({
              id: m[1],
              name,
              isPublic: !personalIds.has(m[1]),
              type: personalIds.has(m[1]) ? "personal" : "public",
            });
          }
        });

      // Fallback method
      if (allScreens.length === 0) {
        document.querySelectorAll("a[href]").forEach((a) => {
          const m = a.getAttribute("href").match(/^\/screens\/(\d+)\/?$/);
          if (!m || seen.has(m[1])) return;
          const name = a.innerText?.trim().split("\n")[0]?.trim();
          if (name && name.length >= 2 && name.length < 100) {
            seen.add(m[1]);
            allScreens.push({
              id: m[1],
              name,
              isPublic: !personalIds.has(m[1]),
              type: personalIds.has(m[1]) ? "personal" : "public",
            });
          }
        });
      }

      console.log(`[SL Scraper] Total screens found: ${allScreens.length}`);
      console.log(
        `[SL Scraper] Personal: ${allScreens.filter((s) => !s.isPublic).length}`,
      );
      console.log(
        `[SL Scraper] Public: ${allScreens.filter((s) => s.isPublic).length}`,
      );

      return allScreens;
    }

    function run() {
      if (!document || !document.body) {
        console.log("[SL Scraper] Document not ready, retrying...");
        setTimeout(run, 500);
        return;
      }

      const screens = extractScreens();

      if (!screens.length) {
        console.warn(
          "[SL Scraper] No screens found — user may not be logged in or page structure changed",
        );
        return;
      }

      if (
        typeof chrome !== "undefined" &&
        chrome.runtime &&
        chrome.runtime.sendMessage
      ) {
        chrome.runtime.sendMessage(
          { action: "screensScraped", screens },
          (res) => {
            if (chrome.runtime.lastError) {
              console.warn(
                "[SL Scraper] Error sending to background:",
                chrome.runtime.lastError.message,
              );
            } else {
              console.log(
                `[SL Scraper] Sent ${screens.length} screens to background`,
              );
            }
          },
        );
      } else {
        console.warn("[SL Scraper] Chrome runtime not available");
      }
    }

    // Wait for DOM to settle
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () =>
        setTimeout(run, 1500),
      );
    } else {
      setTimeout(run, 1500);
    }
  })();
}
