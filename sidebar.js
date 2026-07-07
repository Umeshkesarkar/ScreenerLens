(function () {
  if (document.getElementById("screenerlens-sidebar")) return;

  const DOT_COLORS = [
    "#185FA5",
    "#1D9E75",
    "#BA7517",
    "#534AB7",
    "#D4537E",
    "#0F6E56",
    "#888780",
    "#D85A30",
  ];

  const LOGO_SVG = `<svg width="18" height="18" viewBox="0 0 20 20" fill="none">
    <rect width="20" height="20" rx="5" fill="#185FA5"/>
    <circle cx="10" cy="10" r="5" stroke="white" stroke-width="1.8" fill="none"/>
    <circle cx="10" cy="10" r="2.2" fill="white"/>
    <line x1="10" y1="3" x2="10" y2="5.5" stroke="white" stroke-width="1.6"/>
    <line x1="10" y1="14.5" x2="10" y2="17" stroke="white" stroke-width="1.6"/>
    <line x1="3" y1="10" x2="5.5" y2="10" stroke="white" stroke-width="1.6"/>
    <line x1="14.5" y1="10" x2="17" y2="10" stroke="white" stroke-width="1.6"/>
  </svg>`;

  function getStockName() {
    return document.querySelector("h1")?.innerText?.trim() || "";
  }

  function getCurrentTicker() {
    const m = window.location.pathname.match(/\/company\/([^/]+)/);
    return m ? m[1].toUpperCase() : "";
  }

  function readRatio(labelFragment) {
    const items = document.querySelectorAll(
      "#top-ratios li, .company-ratios li",
    );
    for (const li of items) {
      const label = li.querySelector(".name, span")?.textContent?.trim() || "";
      if (label.toLowerCase().includes(labelFragment.toLowerCase())) {
        const val =
          li.querySelector(".value, .number, b")?.textContent?.trim() || "";
        return val.replace(/[₹,]/g, "").trim();
      }
    }
    return null;
  }

  // ── styles ─────────────────────────────────────────────────────────────
  function injectStyles() {
    if (document.getElementById("sl-styles")) return;
    const s = document.createElement("style");
    s.id = "sl-styles";
    s.textContent = `
#sl-fab{position:fixed;top:50%;right:0;transform:translateY(-50%);width:34px;height:56px;background:#185FA5;border-radius:8px 0 0 8px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;z-index:99999;box-shadow:-2px 2px 10px rgba(0,0,0,.2);transition:width .18s;gap:4px}
#sl-fab:hover{width:40px}
#sl-fab svg{flex-shrink:0}
#sl-fab-label{font-size:7px;color:rgba(255,255,255,.85);letter-spacing:.5px;writing-mode:vertical-rl;text-orientation:mixed;transform:rotate(180deg);font-family:sans-serif;font-weight:600}
#screenerlens-sidebar{position:fixed;top:0;right:-285px;width:285px;height:100vh;background:#fff;border-left:1px solid #ddd;display:flex;flex-direction:column;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:12px;z-index:99998;overflow:hidden;transition:right .25s ease;box-shadow:-4px 0 20px rgba(0,0,0,.1)}
#screenerlens-sidebar.sl-open{right:0}
body.sl-open-body{margin-right:285px;transition:margin-right .25s ease}
#sl-header{padding:10px 12px;background:#185FA5;display:flex;align-items:center;justify-content:space-between;flex-shrink:0}
#sl-header-left{display:flex;align-items:center;gap:7px}
#sl-logo-text{font-size:13px;font-weight:700;color:#fff}
#sl-plan-badge{font-size:9px;padding:2px 7px;border-radius:10px;font-weight:600;background:rgba(255,200,100,.3);color:#FFE08A}
#sl-close-btn{background:none;border:none;cursor:pointer;color:rgba(255,255,255,.7);font-size:17px;padding:0 2px;line-height:1}
#sl-close-btn:hover{color:#fff}
#sl-stock-info{padding:9px 12px;border-bottom:1px solid #eee;flex-shrink:0;background:#f7f8fa}
#sl-stock-name{font-size:13px;font-weight:700;color:#111;line-height:1.3}
#sl-stock-sub{font-size:10px;color:#999;margin-top:2px}
#sl-stock-sub button{background:#185FA5;color:#fff;border:none;border-radius:4px;padding:2px 8px;font-size:9px;cursor:pointer;margin-left:6px}
#sl-stock-sub button:hover{background:#0C447C}
#sl-tabs{display:flex;border-bottom:1px solid #e8e8e8;flex-shrink:0;background:#fff}
.sl-tab{flex:1;padding:7px 4px;text-align:center;font-size:10px;font-weight:600;color:#999;cursor:pointer;border-bottom:2px solid transparent;letter-spacing:.3px;text-transform:uppercase}
.sl-tab.active{color:#185FA5;border-bottom-color:#185FA5}
#sl-tab-content{flex:1;overflow-y:auto;display:flex;flex-direction:column;min-height:0}
#sl-score-section{padding:10px 12px;border-bottom:1px solid #eee;flex-shrink:0}
#sl-score-row{display:flex;align-items:center;gap:10px}
#sl-score-num{font-size:28px;font-weight:700;color:#185FA5;line-height:1}
#sl-score-denom{font-size:12px;color:#999;margin-top:5px}
#sl-bar-wrap{flex:1}
#sl-bar-bg{height:5px;background:#eee;border-radius:4px;overflow:hidden;margin-bottom:4px}
#sl-bar-fill{height:100%;border-radius:4px;background:#185FA5;width:0%;transition:width .5s ease}
#sl-bar-lbl{font-size:10px;color:#999}
#sl-verdict{display:inline-flex;align-items:center;gap:4px;margin-top:7px;font-size:10px;font-weight:600;padding:2px 9px;border-radius:10px}
.verdict-strong{background:#EAF3DE;color:#27500A}
.verdict-moderate{background:#E6F1FB;color:#0C447C}
.verdict-weak{background:#FAEEDA;color:#633806}
.verdict-none{background:#f0f0f0;color:#999}
#sl-verdict-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0}
#sl-screen-list{overflow-y:auto}
.sl-sect{padding:6px 12px 2px;font-size:10px;color:#bbb;text-transform:uppercase;letter-spacing:.05em;border-top:1px solid #f0f0f0}
.sl-row{display:flex;align-items:center;gap:7px;padding:6px 12px;border-bottom:1px solid #f6f6f6;transition:background .2s}
.sl-row:hover{background:#f0f7ff}
.sl-row.faded{opacity:.35}
.sl-row .sl-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
.sl-row .sl-rname{font-size:11px;color:#111;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sl-row .sl-rank{font-size:10px;color:#aaa;font-weight:600}
.sl-row .sl-tag{font-size:8px;padding:1px 6px;border-radius:8px;background:#E6F1FB;color:#0C447C;font-weight:600}
#sl-loading{padding:24px 12px;text-align:center;color:#999;font-size:11px;line-height:1.9}
.sl-spin{width:18px;height:18px;border:2px solid #eee;border-top-color:#185FA5;border-radius:50%;animation:sl-spin .7s linear infinite;margin:0 auto 8px}
@keyframes sl-spin{to{transform:rotate(360deg)}}
#sl-sync-banner{margin:8px 12px;background:#FFF8E1;border:1px solid #FFE082;border-radius:7px;padding:8px 10px;font-size:10px;color:#7A5500;display:none;line-height:1.6}
#sl-sync-banner a{color:#185FA5}
#sl-sync-banner button{border:none;background:#FFE082;border-radius:5px;padding:3px 10px;font-size:10px;cursor:pointer;margin-top:5px;font-weight:600;color:#4A3000;display:block}
#sl-sync-banner .progress-bar{width:100%;height:4px;background:#eee;border-radius:2px;margin-top:4px;overflow:hidden}
#sl-sync-banner .progress-bar .fill{height:100%;background:#185FA5;border-radius:2px;transition:width .3s ease}
#sl-fundas-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:10px 12px}
.sl-funda-card{background:#f7f8fa;border-radius:7px;padding:7px 9px}
.sl-funda-lbl{font-size:10px;color:#888;margin-bottom:2px}
.sl-funda-val{font-size:14px;font-weight:700;color:#111}
.sl-funda-val.green{color:#1D9E75}
.sl-funda-val.amber{color:#BA7517}
.sl-funda-val.red{color:#E24B4A}
#sl-tv-section{padding:10px 12px}
.sl-tv-btn{width:100%;padding:9px;background:#1C6EF2;color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;margin-bottom:8px}
.sl-tv-btn:hover{background:#1558c0}
.sl-52w-row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid #f0f0f0;font-size:11px}
.sl-52w-lbl{color:#999}
.sl-52w-val{font-weight:600;color:#111}
#sl-footer{padding:9px 12px;border-top:1px solid #e8e8e8;background:#f7f8fa;display:flex;gap:7px;flex-shrink:0}
#sl-export-btn{flex:1;padding:7px;background:#185FA5;color:#fff;border:none;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer}
#sl-export-btn:hover{background:#0C447C}
#sl-refresh-btn{padding:7px 10px;background:#fff;border:1px solid #ddd;border-radius:7px;font-size:14px;cursor:pointer;color:#555}
#sl-refresh-btn:hover{background:#f0f0f0}
    `;
    document.head.appendChild(s);
  }

  // ── UI build ────────────────────────────────────────────────────────────
  function buildUI(stockName, ticker) {
    const fab = document.createElement("div");
    fab.id = "sl-fab";
    fab.innerHTML = `${LOGO_SVG}<span id="sl-fab-label">LENS</span>`;
    document.body.appendChild(fab);

    const sb = document.createElement("div");
    sb.id = "screenerlens-sidebar";
    sb.innerHTML = `
      <div id="sl-header">
        <div id="sl-header-left">
          ${LOGO_SVG}
          <span id="sl-logo-text">ScreenerLens</span>
          <span id="sl-plan-badge">FREE</span>
        </div>
        <button id="sl-close-btn">✕</button>
      </div>
      <div id="sl-stock-info">
        <div id="sl-stock-name">${stockName}</div>
        <div id="sl-stock-sub">NSE: ${ticker}</div>
      </div>
      <div id="sl-tabs">
        <div class="sl-tab active" data-tab="screens">Screens</div>
        <div class="sl-tab" data-tab="fundas">Fundas</div>
        <div class="sl-tab" data-tab="chart">Chart</div>
      </div>
      <div id="sl-tab-content">
        <div id="tab-screens">
          <div id="sl-sync-banner"></div>
          <div id="sl-score-section">
            <div id="sl-score-row">
              <div>
                <div style="display:flex;align-items:baseline;gap:2px">
                  <span id="sl-score-num">—</span>
                  <span id="sl-score-denom" style="font-size:12px;color:#999">/0</span>
                </div>
              </div>
              <div id="sl-bar-wrap">
                <div id="sl-bar-bg"><div id="sl-bar-fill"></div></div>
                <div id="sl-bar-lbl">screens include this stock</div>
              </div>
            </div>
            <div id="sl-verdict" class="verdict-none">
              <div id="sl-verdict-dot"></div>
              <span id="sl-verdict-text">Loading...</span>
            </div>
          </div>
          <div id="sl-screen-list">
            <div id="sl-loading"><div class="sl-spin"></div>Checking screens...</div>
          </div>
        </div>
        <div id="tab-fundas" style="display:none">
          <div id="sl-fundas-grid"></div>
        </div>
        <div id="tab-chart" style="display:none">
          <div id="sl-tv-section"></div>
        </div>
      </div>
      <div id="sl-footer">
        <button id="sl-export-btn">EXPORT CSV</button>
        <button id="sl-refresh-btn" title="Re-sync">↺</button>
      </div>
    `;
    document.body.appendChild(sb);

    let isOpen = false;
    function toggle() {
      isOpen = !isOpen;
      sb.classList.toggle("sl-open", isOpen);
      document.body.classList.toggle("sl-open-body", isOpen);
    }
    fab.addEventListener("click", toggle);
    document.getElementById("sl-close-btn").addEventListener("click", toggle);

    document.querySelectorAll(".sl-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document
          .querySelectorAll(".sl-tab")
          .forEach((t) => t.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById("tab-screens").style.display =
          tab.dataset.tab === "screens" ? "block" : "none";
        document.getElementById("tab-fundas").style.display =
          tab.dataset.tab === "fundas" ? "block" : "none";
        document.getElementById("tab-chart").style.display =
          tab.dataset.tab === "chart" ? "block" : "none";
      });
    });
  }

  // ── verdict ─────────────────────────────────────────────────────────────
  function getVerdict(score, total) {
    const p = total > 0 ? (score / total) * 100 : 0;
    if (p >= 70)
      return {
        label: "Strong conviction",
        cls: "verdict-strong",
        dot: "#639922",
      };
    if (p >= 40)
      return {
        label: "Moderate signal",
        cls: "verdict-moderate",
        dot: "#185FA5",
      };
    if (p >= 20)
      return { label: "Weak signal", cls: "verdict-weak", dot: "#BA7517" };
    return { label: "Not widely screened", cls: "verdict-none", dot: "#bbb" };
  }

  // ── screens tab - FULLY FREE, NO PAYWALL ──────────────────────────────
  function renderScreens(
    ticker,
    stockName,
    screensByTicker,
    screensMeta,
    totalScreens,
  ) {
    const included = [];
    const notIn = [];
    const total = totalScreens || screensMeta.length;

    console.log(
      `[SL] Checking stock: ${ticker} (${stockName}) against ${screensMeta.length} screens`,
    );

    screensMeta.forEach((screen) => {
      const data = screensByTicker[screen.id];
      if (!data) {
        notIn.push({ name: screen.name });
        return;
      }

      // Check ticker match (case insensitive)
      const tickerMatch = data.tickers.find(
        (t) => t.toUpperCase() === ticker.toUpperCase(),
      );
      if (tickerMatch) {
        const rank = data.tickers.indexOf(tickerMatch) + 1;
        included.push({
          name: screen.name,
          rank,
          totalStocks: data.tickers.length,
        });
        console.log(`[SL] ✅ Found in "${screen.name}" at rank #${rank}`);
        return;
      }

      // Fallback: match by company name
      const stockLower = stockName.toLowerCase();
      const nameIdx = data.names.findIndex(
        (n) => n.toLowerCase() === stockLower,
      );
      if (nameIdx !== -1) {
        included.push({
          name: screen.name,
          rank: nameIdx + 1,
          totalStocks: data.tickers.length,
        });
        console.log(
          `[SL] ✅ Found in "${screen.name}" by name match at rank #${nameIdx + 1}`,
        );
      } else {
        notIn.push({ name: screen.name });
      }
    });

    const score = included.length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const verdict = getVerdict(score, total);

    document.getElementById("sl-score-num").textContent = score;
    document.getElementById("sl-score-denom").textContent = `/${total}`;
    document.getElementById("sl-bar-fill").style.width = pct + "%";
    document.getElementById("sl-verdict").className =
      `sl-verdict ${verdict.cls}`;
    document.getElementById("sl-verdict-dot").style.background = verdict.dot;
    document.getElementById("sl-verdict-text").textContent = verdict.label;

    let html = `<div class="sl-sect">✅ Included in (${score})</div>`;

    if (score === 0) {
      html += `<div style="padding:14px 12px;font-size:11px;color:#999;text-align:center">
        <div style="font-size:24px;margin-bottom:6px">🔍</div>
        <b>${stockName}</b> is not found in any of your ${total} screens.<br>
        <span style="font-size:10px;color:#bbb">Try syncing your screens or check if this stock is in any of them.</span>
      </div>`;
    }

    // Show screens that INCLUDE this stock
    included
      .sort((a, b) => a.rank - b.rank)
      .forEach((s, i) => {
        const dotColor = DOT_COLORS[i % DOT_COLORS.length];
        html += `<div class="sl-row" style="border-left:3px solid ${dotColor};padding-left:9px">
          <div class="sl-dot" style="background:${dotColor}"></div>
          <div class="sl-rname">${s.name}</div>
          <span class="sl-tag">${s.totalStocks || 0} stocks</span>
          <div class="sl-rank">#${s.rank}</div>
        </div>`;
      });

    // Show screens that DO NOT include this stock
    if (notIn.length > 0) {
      html += `<div class="sl-sect" style="margin-top:4px">❌ Not in (${notIn.length})</div>`;
      notIn.slice(0, 10).forEach((s) => {
        html += `<div class="sl-row faded" style="border-left:3px solid #ddd;padding-left:9px">
          <div class="sl-dot" style="background:#ddd"></div>
          <div class="sl-rname">${s.name}</div>
        </div>`;
      });
      if (notIn.length > 10) {
        html += `<div style="padding:4px 12px;font-size:10px;color:#bbb;text-align:center">
          ... and ${notIn.length - 10} more screens
        </div>`;
      }
    }

    document.getElementById("sl-screen-list").innerHTML = html;

    // Export CSV - FREE for everyone
    document.getElementById("sl-export-btn").onclick = () => {
      const rows = [["Screen", "Included", "Rank", "Total Stocks"]];
      included.forEach((s) =>
        rows.push([s.name, "Yes", s.rank || "—", s.totalStocks || 0]),
      );
      notIn.forEach((s) => rows.push([s.name, "No", "—", 0]));
      const csv = rows.map((r) => r.join(",")).join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = `screenerlens-${stockName.replace(/\s+/g, "-")}.csv`;
      a.click();
    };
  }

  // ── fundas tab ───────────────────────────────────────────────────────────
  function renderFundas() {
    const metrics = [
      { label: "ROCE", key: "ROCE", thresholds: [15, 8], suffix: "%" },
      { label: "ROE", key: "ROE", thresholds: [15, 8], suffix: "%" },
      {
        label: "Stock P/E",
        key: "Stock P/E",
        thresholds: null,
        suffix: "",
        peMode: true,
      },
      {
        label: "Debt / Equity",
        key: "Debt to equity",
        thresholds: [0.5, 1],
        suffix: "",
        reverse: true,
      },
      {
        label: "Sales 5Yr",
        key: "Sales growth 5Y",
        thresholds: [15, 8],
        suffix: "%",
      },
      {
        label: "Profit 5Yr",
        key: "Profit growth 5Y",
        thresholds: [15, 8],
        suffix: "%",
      },
      {
        label: "Promoter %",
        key: "Promoter holding",
        thresholds: [50, 35],
        suffix: "%",
      },
      {
        label: "Div Yield",
        key: "Dividend Yield",
        thresholds: null,
        suffix: "%",
      },
    ];
    function colorClass(val, t, rev, pe) {
      const n = parseFloat(val);
      if (isNaN(n)) return "";
      if (pe) return n < 25 ? "green" : n < 40 ? "amber" : "red";
      if (!t) return "";
      if (!rev) return n >= t[0] ? "green" : n >= t[1] ? "amber" : "red";
      return n <= t[0] ? "green" : n <= t[1] ? "amber" : "red";
    }
    let html = "";
    metrics.forEach((m) => {
      const raw = readRatio(m.key);
      const display = raw ? raw + m.suffix : "—";
      const cls = raw ? colorClass(raw, m.thresholds, m.reverse, m.peMode) : "";
      html += `<div class="sl-funda-card">
        <div class="sl-funda-lbl">${m.label}</div>
        <div class="sl-funda-val ${cls}">${display}</div>
      </div>`;
    });
    document.getElementById("sl-fundas-grid").innerHTML = html;
  }

  // ── chart tab ────────────────────────────────────────────────────────────
  function renderChart(ticker) {
    const tvUrl = `https://www.tradingview.com/chart/?symbol=NSE:${ticker}`;
    const tvBse = `https://www.tradingview.com/chart/?symbol=BSE:${ticker}`;

    const high52raw = readRatio("High / Low") || "";
    const parts = high52raw.split("/");
    const h52 = parseFloat(parts[0]?.replace(/[^0-9.]/g, "")) || 0;
    const l52 = parseFloat(parts[1]?.replace(/[^0-9.]/g, "")) || 0;

    const cmpEl = document.querySelector(
      ".number.font-weight-400, .current-price .number, #company-price",
    );
    const cmpRaw =
      cmpEl?.innerText?.trim() || readRatio("Current Price") || "0";
    const cmp = parseFloat(cmpRaw.replace(/[^0-9.]/g, "")) || 0;

    function fmt(n) {
      return n >= 100 ? n.toFixed(0) : n.toFixed(1);
    }
    function tag(level) {
      if (!cmp) return "";
      const d = Math.abs(level - cmp) / cmp;
      if (d < 0.03)
        return "<span style='color:#1D9E75;font-weight:600'>Near</span>";
      if (d < 0.08) return "<span style='color:#BA7517'>~8%</span>";
      return "";
    }
    function rowStyle(level) {
      return level <= cmp ? "color:#1D9E75" : "color:#E24B4A";
    }

    let srHTML = "";
    if (h52 > 0 && l52 > 0) {
      const range = h52 - l52;
      const f236 = l52 + range * 0.236;
      const f382 = l52 + range * 0.382;
      const f500 = l52 + range * 0.5;
      const f618 = l52 + range * 0.618;
      const f786 = l52 + range * 0.786;

      const supports = [l52, f236, f382, f500]
        .filter((l) => l < cmp)
        .sort((a, b) => b - a);
      const bestEntry = supports[0] ? "₹" + fmt(supports[0]) : "—";
      const nextSupp = supports[1] ? "₹" + fmt(supports[1]) : "—";

      const rows = [
        { lbl: "52W High", val: h52 },
        { lbl: "R2 (78.6%)", val: f786 },
        { lbl: "R1 (61.8%)", val: f618 },
        cmp ? { lbl: "CMP", val: cmp, isCmp: true } : null,
        { lbl: "S1 (50%)", val: f500 },
        { lbl: "S2 (38.2%)", val: f382 },
        { lbl: "S3 (23.6%)", val: f236 },
        { lbl: "52W Low", val: l52 },
      ]
        .filter(Boolean)
        .sort((a, b) => b.val - a.val);

      const rowsHTML = rows
        .map((r) =>
          r.isCmp
            ? `<tr style="background:#f0f7ff;border-bottom:2px solid #185FA5">
            <td style="padding:5px 6px;font-weight:700;color:#185FA5">📍 CMP</td>
            <td style="padding:5px 6px;font-weight:700;color:#185FA5;text-align:right">₹${fmt(r.val)}</td>
            </tr>`
            : `<tr style="border-bottom:1px solid #f4f4f4">
            <td style="padding:5px 6px;color:#666;font-size:10px">${r.lbl}</td>
            <td style="padding:5px 6px;font-weight:600;${rowStyle(r.val)};text-align:right">₹${fmt(r.val)} ${tag(r.val)}</td>
            </tr>`,
        )
        .join("");

      srHTML = `
        <div style="font-size:10px;color:#aaa;text-transform:uppercase;letter-spacing:.05em;padding:10px 0 6px">
          Fibonacci Levels (52W range)
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-bottom:8px">
          ${rowsHTML}
        </table>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:4px">
          <div style="background:#EAF3DE;border-radius:6px;padding:7px;text-align:center">
            <div style="font-size:9px;color:#639922;margin-bottom:2px">BEST AVG ZONE</div>
            <div style="font-size:13px;font-weight:700;color:#27500A">${bestEntry}</div>
          </div>
          <div style="background:#f0f0f0;border-radius:6px;padding:7px;text-align:center">
            <div style="font-size:9px;color:#888;margin-bottom:2px">NEXT SUPPORT</div>
            <div style="font-size:13px;font-weight:700;color:#555">${nextSupp}</div>
          </div>
        </div>
        <div style="font-size:10px;color:#aaa;padding:4px 0 2px;line-height:1.5">
          Based on Fibonacci retracements of 52-week range. Not financial advice.
        </div>`;
    } else {
      srHTML = `<div style="padding:12px 0;font-size:11px;color:#999;text-align:center">
        52W price data not available.</div>`;
    }

    document.getElementById("sl-tv-section").innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px">
        <button class="sl-tv-btn" id="sl-tv-nse" style="margin-bottom:0;font-size:10px;padding:7px 4px">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
            <polyline points="16 7 22 7 22 13"/>
          </svg>NSE Chart
        </button>
        <button class="sl-tv-btn" id="sl-tv-bse" style="margin-bottom:0;font-size:10px;padding:7px 4px;background:#1a56a0">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
            <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
            <polyline points="16 7 22 7 22 13"/>
          </svg>BSE Chart
        </button>
      </div>
      ${srHTML}`;

    document.getElementById("sl-tv-nse").onclick = () =>
      window.open(tvUrl, "_blank");
    document.getElementById("sl-tv-bse").onclick = () =>
      window.open(tvBse, "_blank");
  }

  // ── sync banner ──────────────────────────────────────────────────────────
  function setupSyncBtn() {
    const btn = document.getElementById("sl-sync-now-btn");
    if (!btn) return;
    btn.onclick = () => {
      const banner = document.getElementById("sl-sync-banner");
      banner.innerHTML = `<b>⏳ Syncing...</b><br><span id="sl-sync-progress">Starting...</span>`;

      chrome.runtime.sendMessage({ action: "syncNow" }, (res) => {
        if (res?.error) {
          const banner = document.getElementById("sl-sync-banner");
          if (banner)
            banner.innerHTML = `<b>⚠️</b> ${res.error}<br>
            <small>Open <a href="https://www.screener.in/explore/" target="_blank" style="color:#185FA5">screener.in/explore/</a> in a tab, then click Sync again.</small><br>
            <button id="sl-sync-now-btn" style="margin-top:5px">Try Again</button>`;
          setupSyncBtn();
          return;
        }
      });

      const poll = setInterval(() => {
        chrome.storage.local.get(
          [
            "screens_meta",
            "screens_by_ticker",
            "sync_error",
            "sync_progress",
            "total_screens",
          ],
          (d) => {
            if (d.sync_error && d.sync_error !== null) {
              clearInterval(poll);
              loadScreenData();
              return;
            }
            const synced = Object.keys(d.screens_by_ticker || {}).length;
            const total = d.total_screens || d.screens_meta?.length || 0;
            const prog = document.getElementById("sl-sync-progress");
            const progress = d.sync_progress || {};

            if (prog) {
              if (total > 0 && progress.processed) {
                prog.innerHTML = `
                  Synced ${synced} of ${total} screens...
                  <div class="progress-bar">
                    <div class="fill" style="width:${(synced / total) * 100}%"></div>
                  </div>
                `;
              } else {
                prog.textContent =
                  total > 0
                    ? `Synced ${synced} of ${total} screens...`
                    : `Fetching screen list...`;
              }
            }

            if (total > 0 && synced >= total) {
              clearInterval(poll);
              setTimeout(loadScreenData, 500);
            }
          },
        );
      }, 2000);
    };
  }

  function loadScreenData(ticker, stockName) {
    chrome.storage.local.get(
      [
        "screens_by_ticker",
        "screens_meta",
        "all_screens",
        "last_sync",
        "sync_error",
        "total_screens",
      ],
      (data) => {
        const screensByTicker = data.screens_by_ticker || {};
        const screensMeta = data.screens_meta || [];
        const allScreens = data.all_screens || [];
        const totalScreens =
          data.total_screens || allScreens.length || screensMeta.length;
        const lastSync = data.last_sync;
        const syncError = data.sync_error;
        const banner = document.getElementById("sl-sync-banner");

        if (syncError) {
          banner.style.display = "block";
          banner.innerHTML = `
            <b>⚠️ Sync error:</b> ${syncError}<br>
            Make sure you are <a href="https://www.screener.in/login/" target="_blank">logged in to Screener</a><br>
            <button id="sl-sync-now-btn">Retry Sync</button>`;
          document.getElementById("sl-screen-list").innerHTML =
            `<div id="sl-loading" style="padding:20px;text-align:center;color:#c00;font-size:11px">Sync failed. See banner above.</div>`;
          setupSyncBtn();
          return;
        }

        // Show setup banner if no screens
        if (!screensMeta.length && allScreens.length === 0) {
          banner.style.display = "block";
          banner.innerHTML = `
            <b>📋 No screens found</b><br>
            <span style="font-size:10px">Visit <a href="https://www.screener.in/explore/" target="_blank">screener.in/explore/</a> to load your screens</span>
            <button id="sl-sync-now-btn" style="margin-top:5px">Load Screens</button>`;
          document.getElementById("sl-screen-list").innerHTML =
            `<div id="sl-loading" style="padding:20px;text-align:center;color:#999;font-size:11px">
              <div class="sl-spin"></div>Waiting for screens...<br>
              <small>Click "Load Screens" above</small>
            </div>`;
          setupSyncBtn();
          return;
        }

        // Show partial sync banner if some screens aren't synced
        if (allScreens.length > 0 && screensMeta.length < allScreens.length) {
          banner.style.display = "block";
          banner.innerHTML = `
            <b>🔄 Syncing in progress</b><br>
            <span style="font-size:10px">${screensMeta.length}/${allScreens.length} screens synced</span>
            <div class="progress-bar">
              <div class="fill" style="width:${(screensMeta.length / allScreens.length) * 100}%"></div>
            </div>
            <button id="sl-sync-now-btn" style="margin-top:5px">Continue Sync</button>`;
          setupSyncBtn();
        } else {
          banner.style.display = "none";
        }

        if (lastSync) {
          const mins = Math.round((Date.now() - lastSync) / 60000);
          const hours = Math.round(mins / 60);
          let lbl;
          if (mins < 1) lbl = "just now";
          else if (mins < 60) lbl = `${mins}m ago`;
          else if (hours < 24) lbl = `${hours}h ago`;
          else lbl = `${Math.round(hours / 24)}d ago`;

          const sub = document.getElementById("sl-stock-sub");
          if (sub) {
            const isStale = mins > 60;
            sub.innerHTML = `NSE: ${ticker} · synced ${lbl}${isStale ? ' <span style="color:#BA7517">⚠️</span>' : ""}
              <button id="sl-refresh-sub-btn">↻</button>`;

            const refreshBtn = document.getElementById("sl-refresh-sub-btn");
            if (refreshBtn) {
              refreshBtn.onclick = () => {
                chrome.runtime.sendMessage({ action: "syncNow" });
                sub.innerHTML = `NSE: ${ticker} · syncing...`;
              };
            }
          }
        }

        renderScreens(
          ticker,
          stockName,
          screensByTicker,
          screensMeta,
          totalScreens,
        );
      },
    );
  }

  // ── Auto-sync function ──────────────────────────────────────────────────
  async function autoSyncIfNeeded() {
    console.log("[SL] Auto-sync check...");

    const cached = await new Promise((resolve) => {
      chrome.storage.local.get(
        ["screens_meta", "last_sync", "sync_in_progress", "all_screens"],
        resolve,
      );
    });

    // If no screens at all, trigger sync
    if (!cached.all_screens || cached.all_screens.length === 0) {
      console.log("[SL] No screens found - triggering auto-sync...");
      chrome.runtime.sendMessage({ action: "syncNow" });
      return true;
    }

    // If no screens_meta or sync older than 1 hour, trigger sync
    if (
      !cached.screens_meta?.length ||
      !cached.last_sync ||
      Date.now() - cached.last_sync > 3600000
    ) {
      console.log("[SL] Screens stale - triggering auto-sync...");
      chrome.runtime.sendMessage({ action: "syncNow" });
      return true;
    }

    console.log("[SL] Screens up to date, no sync needed");
    return false;
  }

  // ── main run function with AUTO-SYNC ──────────────────────────────────────
  async function run() {
    const stockName = getStockName();
    if (!stockName) return;
    const ticker = getCurrentTicker();

    console.log(`[SL] Sidebar opened for: ${stockName} (${ticker})`);

    // Build UI first
    injectStyles();
    buildUI(stockName, ticker);

    // Load fundas and chart immediately
    renderFundas();
    renderChart(ticker);

    // Show loading state
    document.getElementById("sl-screen-list").innerHTML =
      `<div id="sl-loading"><div class="sl-spin"></div>Loading screens...</div>`;

    // Check if we need to auto-sync
    const syncing = await autoSyncIfNeeded();

    // Wait a moment for sync to start, then load data
    setTimeout(
      () => {
        // Always load screen data - if sync is in progress, it will show progress
        loadScreenData(ticker, stockName);
      },
      syncing ? 2000 : 500,
    );

    // Refresh button
    const refreshBtn = document.getElementById("sl-refresh-btn");
    if (refreshBtn) {
      refreshBtn.onclick = async () => {
        const btn = document.getElementById("sl-refresh-btn");
        btn.textContent = "⏳";
        btn.disabled = true;

        const banner = document.getElementById("sl-sync-banner");
        if (banner) {
          banner.style.display = "block";
          banner.innerHTML = `<b>⏳ Syncing...</b><br><span id="sl-sync-progress">Starting...</span>`;
        }

        document.getElementById("sl-screen-list").innerHTML =
          `<div id="sl-loading"><div class="sl-spin"></div>Re-syncing all screens...</div>`;

        chrome.storage.local.remove(["screens_meta", "screens_by_ticker"]);

        try {
          const result = await new Promise((resolve) => {
            chrome.runtime.sendMessage({ action: "syncNow" }, resolve);
          });

          if (result?.error) {
            const banner = document.getElementById("sl-sync-banner");
            if (banner) {
              banner.innerHTML = `<b>⚠️</b> ${result.error}<br>
              <small>Open <a href="https://www.screener.in/explore/" target="_blank" style="color:#185FA5">screener.in/explore/</a> in a tab, then click Sync again.</small><br>
              <button id="sl-sync-now-btn" style="margin-top:5px">Try Again</button>`;
              setupSyncBtn();
            }
          }
        } catch (err) {
          console.error("Sync error:", err);
        }

        // Poll for completion
        const poll = setInterval(() => {
          chrome.storage.local.get(
            ["screens_meta", "screens_by_ticker", "total_screens"],
            (d) => {
              const synced = Object.keys(d.screens_by_ticker || {}).length;
              const total = d.total_screens || d.screens_meta?.length || 0;
              const el = document.getElementById("sl-loading");
              if (el && total > 0) {
                el.innerHTML = `<div class="sl-spin"></div>Synced ${synced}/${total}...`;
              }
              if (total > 0 && synced >= total) {
                clearInterval(poll);
                btn.textContent = "↺";
                btn.disabled = false;
                loadScreenData(ticker, stockName);
              }
            },
          );
        }, 2000);

        setTimeout(() => {
          clearInterval(poll);
          btn.textContent = "↺";
          btn.disabled = false;
        }, 60000);
      };
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
