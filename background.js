// ── Service worker check ──────────────────────────────────────────────────────
// Service workers don't have window, document, or DOM access
const isServiceWorker = typeof window === "undefined";

if (isServiceWorker) {
  console.log("[SL] Running in service worker context");
} else {
  console.warn(
    "[SL] Warning: Running in window context - this should not happen",
  );
}

// ── Continue with normal code ─────────────────────────────────────────────────
const CACHE_KEY = "screens";
let syncLock = false;
const DEBUG = true;

function log(...args) {
  if (DEBUG) console.log(...args);
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// ── Fetch stocks from a single screen ─────────────────────────────────────────
async function getStocksFromScreen(screen, retries = 3) {
  const urls = [
    `https://www.screener.in/screens/${screen.id}/edit/`,
    `https://www.screener.in/screens/${screen.id}/`,
  ];

  for (const url of urls) {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        if (attempt > 0) {
          const delay = Math.min(3000 * attempt, 10000);
          log(`[SL] Retry ${attempt} for "${screen.name}" after ${delay}ms`);
          await sleep(delay);
        }

        const res = await fetch(url, { credentials: "include" });

        if (res.status === 404) {
          break;
        }

        if (res.status === 429) {
          const waitTime = 5000 + attempt * 2000;
          log(
            `[SL] Rate limited on "${screen.name}", waiting ${waitTime / 1000}s...`,
          );
          await sleep(waitTime);
          continue;
        }

        if (!res.ok) {
          break;
        }

        const html = await res.text();
        const tickers = [];
        const tickerSet = new Set();

        const SKIP = new Set([
          "CONSOLIDATED",
          "STANDALONE",
          "SCREENER",
          "COMPANY",
          "LOGIN",
          "REGISTER",
          "SEARCH",
          "ABOUT",
          "CONTACT",
          "PRIVACY",
          "TERMS",
          "FORGOT",
          "SIGNUP",
          "SIGNIN",
          "EDIT",
          "DELETE",
          "SAVE",
          "FEEDBACK",
        ]);

        const tickerRe = /href="\/company\/([A-Za-z0-9&_.-]{2,20})(?:\/|")/g;
        let m;
        while ((m = tickerRe.exec(html)) !== null) {
          const t = m[1].toUpperCase().split("?")[0];
          if (!SKIP.has(t) && !tickerSet.has(t) && /^[A-Z0-9&]+$/.test(t)) {
            tickerSet.add(t);
            tickers.push(t);
          }
        }

        log(`[SL] ✅ "${screen.name}": ${tickers.length} stocks`);
        return {
          id: screen.id,
          name: screen.name,
          tickers,
          names: tickers,
          isPublic: screen.isPublic,
        };
      } catch (err) {
        if (attempt === retries) break;
      }
    }
  }

  log(`[SL] ⚠️ "${screen.name}": no stocks found`);
  return {
    id: screen.id,
    name: screen.name,
    tickers: [],
    names: [],
    isPublic: screen.isPublic,
  };
}

// ── Main sync function ────────────────────────────────────────────────────────
async function syncScreens(triggerSource = "auto") {
  if (syncLock) {
    log("[SL] Sync already in progress (memory lock)");
    return { success: false, reason: "already_running" };
  }

  const storageCheck = await chrome.storage.local.get(["sync_in_progress"]);
  if (storageCheck.sync_in_progress) {
    log("[SL] Sync marked as in progress in storage - resetting stale lock");
    await chrome.storage.local.set({ sync_in_progress: false });
  }

  syncLock = true;
  log(`[SL] ===== Sync start (${triggerSource}) =====`);

  try {
    await chrome.storage.local.set({
      sync_in_progress: true,
      sync_error: null,
    });

    const stored = await chrome.storage.local.get(["all_screens"]);
    const allScreens = stored.all_screens || [];

    if (!allScreens.length) {
      throw new Error(
        "No screens found. Please visit screener.in/explore/ in a tab first.",
      );
    }

    log(`[SL] Syncing ${allScreens.length} screens...`);

    const byTicker = {};
    const byName = {};
    const goodScreens = [];
    let processed = 0;
    let successful = 0;
    let failedScreens = [];

    for (const screen of allScreens) {
      if (processed > 0) await sleep(800);

      const data = await getStocksFromScreen(screen);
      processed++;

      if (data.tickers.length > 0) {
        successful++;
        goodScreens.push({ id: screen.id, name: screen.name });
        byTicker[screen.id] = {
          name: screen.name,
          tickers: data.tickers,
          names: data.names,
        };
        byName[screen.name] = data.tickers;
      } else {
        failedScreens.push(screen);
        log(`[SL] ⚠️ "${screen.name}" skipped - no stocks found`);
      }

      if (processed % 5 === 0) {
        await chrome.storage.local.set({
          screens_by_ticker: byTicker,
          screens_meta: goodScreens,
          sync_progress: { processed, total: allScreens.length, successful },
        });
      }
    }

    // ── Retry failed screens ─────────────────────────────────────────────
    if (failedScreens.length > 0 && failedScreens.length < allScreens.length) {
      log(`[SL] Retrying ${failedScreens.length} failed screens...`);
      for (const screen of failedScreens) {
        await sleep(3000);
        const data = await getStocksFromScreen(screen, 4);
        if (data.tickers.length > 0) {
          successful++;
          goodScreens.push({ id: screen.id, name: screen.name });
          byTicker[screen.id] = {
            name: screen.name,
            tickers: data.tickers,
            names: data.names,
          };
          byName[screen.name] = data.tickers;
          log(
            `[SL] ✅ "${screen.name}" synced on retry with ${data.tickers.length} stocks`,
          );
        }
      }
    }

    await chrome.storage.local.set({
      [CACHE_KEY]: byName,
      screens_by_ticker: byTicker,
      screens_meta: goodScreens,
      total_screens: allScreens.length,
      last_sync: Date.now(),
      sync_error: null,
      sync_in_progress: false,
      sync_summary: {
        total_screens: allScreens.length,
        successful_screens: successful,
        failed_screens: allScreens.length - successful,
        timestamp: Date.now(),
      },
    });

    log(
      `[SL] ===== Sync done: ${successful}/${allScreens.length} screens =====`,
    );
    return {
      success: true,
      total: allScreens.length,
      successful: successful,
      failed: allScreens.length - successful,
    };
  } catch (err) {
    console.error("[SL] Sync failed:", err.message);
    await chrome.storage.local.set({
      sync_error: err.message,
      sync_in_progress: false,
    });
    return { success: false, error: err.message };
  } finally {
    syncLock = false;
  }
}

// ── Auto-scrape screens from explore page ─────────────────────────────────────
async function scrapeScreensFromExplorePage() {
  log("[SL] Auto-scraping screens from explore page...");

  try {
    const response = await fetch("https://www.screener.in/explore/", {
      credentials: "include",
      headers: { Accept: "text/html,application/xhtml+xml" },
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const html = await response.text();
    const screens = [];
    const seen = new Set();

    const pattern =
      /href="\/screens\/(\d+)\/[^"]+"[^>]*>[\s]*<div[^>]*>([^<]+)/g;
    let match;

    while ((match = pattern.exec(html)) !== null) {
      const id = match[1];
      let name = match[2].trim();
      name = name.replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

      if (
        id &&
        name &&
        !seen.has(id) &&
        parseInt(id) > 100000 &&
        name.length > 2
      ) {
        seen.add(id);
        screens.push({ id, name, isPublic: false });
      }
    }

    if (screens.length === 0) {
      return await scrapeScreensFromScreensPage();
    }

    log(`[SL] Found ${screens.length} personal screens`);
    await chrome.storage.local.set({
      all_screens: screens,
      all_screens_timestamp: Date.now(),
      total_screens: screens.length,
    });
    return screens;
  } catch (err) {
    console.error("[SL] Scrape failed:", err);
    return [];
  }
}

async function scrapeScreensFromScreensPage() {
  try {
    const response = await fetch("https://www.screener.in/screens/", {
      credentials: "include",
    });
    const html = await response.text();
    const screens = [];
    const seen = new Set();

    const pattern =
      /href="\/screens\/(\d+)\/[^"]+"[^>]*>[\s]*<div[^>]*class="[^"]*font-weight[^"]*"[^>]*>([^<]+)/g;
    let match;

    while ((match = pattern.exec(html)) !== null) {
      const id = match[1];
      let name = match[2].trim();
      if (id && name && !seen.has(id) && parseInt(id) > 100000) {
        seen.add(id);
        screens.push({ id, name, isPublic: false });
      }
    }

    log(`[SL] Found ${screens.length} screens from /screens/ page`);
    await chrome.storage.local.set({
      all_screens: screens,
      all_screens_timestamp: Date.now(),
      total_screens: screens.length,
    });
    return screens;
  } catch (err) {
    console.error("[SL] Fallback scrape failed:", err);
    return [];
  }
}

// ── Message listeners ─────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.action === "screensScraped") {
    const screens = msg.screens || [];
    log(`[SL] Received ${screens.length} scraped screens from content script`);

    chrome.storage.local.set(
      {
        all_screens: screens,
        all_screens_timestamp: Date.now(),
        total_screens: screens.length,
      },
      () => {
        sendResponse({ success: true, count: screens.length });
        setTimeout(() => syncScreens("after_scrape"), 1000);
      },
    );
    return true;
  }

  if (msg.action === "scrapeAndSync") {
    scrapeScreensFromExplorePage()
      .then((screens) => {
        if (screens.length > 0) {
          syncScreens("auto_sidebar_open").then((result) => {
            sendResponse({
              success: true,
              screens: screens.length,
              syncResult: result,
            });
          });
        } else {
          sendResponse({ success: false, error: "No screens found" });
        }
      })
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true;
  }

  if (msg.action === "syncNow") {
    syncScreens("manual").then((result) => sendResponse(result));
    return true;
  }

  if (msg.action === "getSyncStatus") {
    chrome.storage.local.get(
      [
        "sync_in_progress",
        "sync_error",
        "last_sync",
        "sync_progress",
        "screens_meta",
        "total_screens",
        "sync_summary",
      ],
      (data) => {
        sendResponse({
          inProgress: data.sync_in_progress || false,
          error: data.sync_error || null,
          lastSync: data.last_sync || null,
          progress: data.sync_progress || null,
          screenCount: data.screens_meta?.length || 0,
          totalScreens: data.total_screens || 0,
          summary: data.sync_summary || null,
        });
      },
    );
    return true;
  }
});

// ── Auto-scrape on install and startup ──────────────────────────────────────
chrome.runtime.onInstalled.addListener(() => {
  log("[SL] Installed - will scrape on first sidebar open");
});

chrome.runtime.onStartup.addListener(() => {
  log("[SL] Browser started");
});
