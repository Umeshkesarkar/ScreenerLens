let allScreens = {};
let currentResults = [];

function computeOverlap(screens, minCount = 1) {
  const counts = {};
  const screenMap = {};

  Object.entries(screens).forEach(([screenName, stocks]) => {
    stocks.forEach((stock) => {
      if (!counts[stock]) {
        counts[stock] = 0;
        screenMap[stock] = [];
      }

      counts[stock]++;
      screenMap[stock].push(screenName);
    });
  });

  return Object.entries(counts)
    .filter(([, count]) => count >= minCount)
    .sort((a, b) => b[1] - a[1])
    .map(([stock, count]) => ({
      stock,
      count,
      screens: screenMap[stock],
    }));
}

function openStockModal(stockData, totalScreens) {
  let modal = document.getElementById("sl-modal");

  if (!modal) {
    modal = document.createElement("div");
    modal.id = "sl-modal";

    modal.innerHTML = `
      <div id="sl-modal-overlay"></div>

      <div id="sl-modal-content">
        <div id="sl-modal-header">
          <div>
            <div id="sl-modal-stock"></div>
            <div id="sl-modal-sub"></div>
          </div>

          <button id="sl-modal-close">✕</button>
        </div>

        <div id="sl-modal-body"></div>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById("sl-modal-close").addEventListener("click", () => {
      modal.style.display = "none";
    });

    document
      .getElementById("sl-modal-overlay")
      .addEventListener("click", () => {
        modal.style.display = "none";
      });
  }

  document.getElementById("sl-modal-stock").textContent = stockData.stock;

  document.getElementById("sl-modal-sub").textContent =
    `${stockData.count}/${totalScreens} screens`;

  const body = document.getElementById("sl-modal-body");

  body.innerHTML = `
    <div class="modal-section-title">
      Screens containing this stock
    </div>

    <div class="modal-screen-list">
      ${stockData.screens
        .map(
          (s, i) => `
        <div class="modal-screen-item">
          <div class="modal-dot"></div>
          <span>${i + 1}. ${s}</span>
        </div>
      `,
        )
        .join("")}
    </div>
  `;

  modal.style.display = "flex";
}

function render(screens) {
  const total = new Set(Object.values(screens).flat()).size;

  const minCount = parseInt(document.getElementById("min-screens").value);

  const results = computeOverlap(screens, minCount);

  currentResults = results;

  const numScreens = Object.keys(screens).length;

  document.getElementById("total-stocks").textContent = total || "—";

  document.getElementById("overlap-2").textContent =
    computeOverlap(screens, 2).length || "—";

  document.getElementById("overlap-3").textContent =
    computeOverlap(screens, 3).length || "—";

  // SCREEN PILLS
  const pillContainer = document.getElementById("screen-list");

  pillContainer.innerHTML = "";

  if (numScreens === 0) {
    pillContainer.innerHTML = `
      <span style="font-size:11px;color:#888">
        No screens synced yet
      </span>
    `;
  }

  Object.keys(screens).forEach((name) => {
    const pill = document.createElement("div");

    pill.className = "pill";

    pill.innerHTML = `
      <span>
        ${name.length > 20 ? name.slice(0, 20) + "…" : name}
      </span>

      <button data-name="${name}">×</button>
    `;

    pill.querySelector("button").addEventListener("click", (e) => {
      const n = e.target.dataset.name;

      chrome.storage.local.get(["screens"], (r) => {
        const s = r.screens || {};

        delete s[n];

        chrome.storage.local.set({ screens: s }, () => {
          allScreens = s;
          render(s);
        });
      });
    });

    pillContainer.appendChild(pill);
  });

  // RESULTS
  const container = document.getElementById("results");

  container.innerHTML = "";

  if (results.length === 0) {
    container.innerHTML = `
      <div class="empty">
        ${
          numScreens < 2
            ? "Open at least 2 Screener screens"
            : "No overlap found"
        }
      </div>
    `;
    return;
  }

  results.forEach((stockData) => {
    const { stock, count, screens: matchedScreens } = stockData;

    const pct = Math.round((count / numScreens) * 100);

    const row = document.createElement("div");

    row.className = "stock-row";

    row.innerHTML = `
      <div>
        <div class="stock-name">
          ${stock}
        </div>

        <div class="tags">
          ${matchedScreens
            .slice(0, 3)
            .map(
              (s) => `
            <span class="tag">
              ${s.length > 15 ? s.slice(0, 15) + "…" : s}
            </span>
          `,
            )
            .join("")}

          ${
            matchedScreens.length > 3
              ? `<span class="tag">+${matchedScreens.length - 3}</span>`
              : ""
          }
        </div>
      </div>

      <div>
        <div class="score-wrap">
          <div class="bar-bg">
            <div
              class="bar-fill"
              style="width:${pct}%"
            ></div>
          </div>

          <div class="score-txt">
            ${count}/${numScreens}
          </div>
        </div>
      </div>
    `;

    row.style.cursor = "pointer";

    row.addEventListener("click", () => {
      openStockModal(stockData, numScreens);
    });

    container.appendChild(row);
  });
}

function exportCSV(screens) {
  const minCount = parseInt(document.getElementById("min-screens").value);

  const results = computeOverlap(screens, minCount);

  const numScreens = Object.keys(screens).length;

  const rows = [["Stock", "Score", "Screens"]];

  results.forEach(({ stock, count, screens: s }) => {
    rows.push([stock, `${count}/${numScreens}`, s.join(" | ")]);
  });

  const csv = rows.map((r) => r.join(",")).join("\n");

  const blob = new Blob([csv], {
    type: "text/csv",
  });

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");

  a.href = url;

  a.download = "screenerlens.csv";

  a.click();
}

document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get(["screens"], (result) => {
    allScreens = result.screens || {};
    render(allScreens);
  });

  document
    .getElementById("min-screens")
    .addEventListener("change", () => render(allScreens));

  document.getElementById("refresh-btn").addEventListener("click", () => {
    chrome.storage.local.get(["screens"], (r) => {
      allScreens = r.screens || {};
      render(allScreens);
    });
  });

  document.getElementById("clear-btn").addEventListener("click", () => {
    chrome.storage.local.set({ screens: {} }, () => {
      allScreens = {};
      render({});
    });
  });

  document
    .getElementById("export-btn")
    .addEventListener("click", () => exportCSV(allScreens));

  // LAST SYNC
  chrome.storage.local.get(["last_sync"], (r) => {
    if (r.last_sync) {
      const d = new Date(r.last_sync);

      document.querySelector(".sub").textContent =
        "Last synced: " + d.toLocaleString();
    }
  });
});
