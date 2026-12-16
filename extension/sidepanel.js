import {
  daysUntilDeadline,
  extractOpportunityFromPage,
  opportunitiesToCsv,
} from "./extractor.js";

const STORAGE_KEY = "govbid_pipeline_v1";
const FREE_LIMIT = 10;

const clipBtn = document.getElementById("clipBtn");
const exportBtn = document.getElementById("exportBtn");
const statusMsg = document.getElementById("statusMsg");
const manualForm = document.getElementById("manualForm");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const listEl = document.getElementById("list");
const tierBadge = document.getElementById("tierBadge");

function setStatus(msg) {
  statusMsg.textContent = msg;
}

async function getItems() {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  return Array.isArray(res[STORAGE_KEY]) ? res[STORAGE_KEY] : [];
}

async function saveItems(items) {
  await chrome.storage.local.set({ [STORAGE_KEY]: items });
  tierBadge.textContent = `Free (${items.length}/${FREE_LIMIT})`;
}

async function render() {
  const items = await getItems();
  tierBadge.textContent = `Free (${items.length}/${FREE_LIMIT})`;
  const q = (searchInput.value || "").trim().toLowerCase();
  const st = statusFilter.value;

  const filtered = items.filter((it) => {
    if (st !== "ALL" && it.status !== st) return false;
    if (
      q &&
      !`${it.title} ${it.agency} ${it.solicitationNumber} ${it.naics}`
        .toLowerCase()
        .includes(q)
    ) {
      return false;
    }
    return true;
  });

  if (!filtered.length) {
    listEl.innerHTML =
      '<div class="item" style="color:#94a3b8;text-align:center;">No saved bids yet. Open any SAM.gov or Grants.gov page and click <strong>+ Clip Current Tab</strong>.</div>';
    return;
  }

  listEl.innerHTML = "";
  for (const it of filtered) {
    const days = daysUntilDeadline(it.deadline);
    let dlClass = "dl";
    let dlText = it.deadline || "No deadline";
    if (days !== null) {
      if (days <= 7) dlClass = "dl dl-urgent";
      else if (days <= 21) dlClass = "dl dl-soon";
      dlText = days >= 0 ? `${days}d left` : "Closed";
    }

    const card = document.createElement("div");
    card.className = "item";

    const head = document.createElement("div");
    head.className = "item-head";

    const link = document.createElement("a");
    link.className = "item-title";
    link.href = it.url || "#";
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = it.title;
    head.appendChild(link);

    const dlSpan = document.createElement("span");
    dlSpan.className = dlClass;
    dlSpan.textContent = dlText;
    head.appendChild(dlSpan);

    const meta = document.createElement("div");
    meta.className = "meta";
    const parts = [it.source];
    if (it.solicitationNumber) parts.push(it.solicitationNumber);
    if (it.agency) parts.push(it.agency);
    if (it.naics) parts.push(`NAICS ${it.naics}`);
    if (it.estimatedAward) parts.push(it.estimatedAward);
    meta.textContent = parts.join(" · ");

    const foot = document.createElement("div");
    foot.className = "item-foot";

    const sel = document.createElement("select");
    for (const optVal of ["Reviewing", "Go / Bidding", "Submitted", "Won", "No-Go"]) {
      const opt = document.createElement("option");
      opt.value = optVal;
      opt.textContent = optVal;
      if (optVal === it.status) opt.selected = true;
      sel.appendChild(opt);
    }
    sel.addEventListener("change", async () => {
      const all = await getItems();
      const target = all.find((x) => x.id === it.id);
      if (target) target.status = sel.value;
      await saveItems(all);
    });

    const del = document.createElement("button");
    del.className = "del-btn";
    del.type = "button";
    del.textContent = "Remove";
    del.addEventListener("click", async () => {
      const all = await getItems();
      await saveItems(all.filter((x) => x.id !== it.id));
      await render();
    });

    foot.appendChild(sel);
    foot.appendChild(del);

    card.appendChild(head);
    card.appendChild(meta);
    card.appendChild(foot);
    listEl.appendChild(card);
  }
}

clipBtn.addEventListener("click", async () => {
  const items = await getItems();
  if (items.length >= FREE_LIMIT) {
    setStatus("Free limit (10) reached — export CSV or upgrade to Pro ($29/mo).");
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !tab.url || tab.url.startsWith("chrome://")) {
      setStatus("Open a SAM.gov, Grants.gov, or web page first.");
      return;
    }

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        url: window.location.href,
        pageTitle: document.title,
        bodyText: document.body ? document.body.innerText.slice(0, 18000) : "",
      }),
    });

    const opp = extractOpportunityFromPage(result || { url: tab.url, pageTitle: tab.title });
    const next = [opp, ...items];
    await saveItems(next);
    setStatus(`Saved: ${opp.title.slice(0, 42)}`);
    await render();
  } catch (err) {
    setStatus(`Could not clip this page (${err?.message || "use Quick-Add"}).`);
  }
});

manualForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const items = await getItems();
  if (items.length >= FREE_LIMIT) {
    setStatus("Free limit (10) reached — export CSV or upgrade to Pro.");
    return;
  }
  const title = document.getElementById("mTitle").value.trim();
  if (!title) return;
  const opp = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    source: "Manual",
    title,
    solicitationNumber: "",
    agency: document.getElementById("mAgency").value.trim(),
    naics: "",
    setAside: "",
    estimatedAward: document.getElementById("mAward").value.trim(),
    deadline: document.getElementById("mDeadline").value.trim(),
    url: "",
    status: "Reviewing",
    fitScore: 7,
    notes: "",
    savedAt: new Date().toISOString().slice(0, 10),
  };
  await saveItems([opp, ...items]);
  manualForm.reset();
  setStatus("Added to pipeline.");
  await render();
});

exportBtn.addEventListener("click", async () => {
  const items = await getItems();
  if (!items.length) {
    setStatus("Nothing to export yet.");
    return;
  }
  const csv = opportunitiesToCsv(items);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `govbid-pipeline-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  setStatus(`Exported ${items.length} opportunities to CSV.`);
});

searchInput.addEventListener("input", render);
statusFilter.addEventListener("change", render);
render();
