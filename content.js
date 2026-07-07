(function () {
  const rows = document.querySelectorAll("table.data-table tbody tr");
  if (!rows.length) return;

  const stocks = [];
  rows.forEach((row) => {
    const nameCell = row.querySelector("td:nth-child(2) a");
    if (nameCell) {
      stocks.push(nameCell.innerText.trim());
    }
  });

  if (!stocks.length) return;

  const screenName =
    document.querySelector("h1")?.innerText?.trim() || window.location.href;

  chrome.storage.local.get(["screens"], (result) => {
    const screens = result.screens || {};
    screens[screenName] = stocks;
    chrome.storage.local.set({ screens });
  });
})();
