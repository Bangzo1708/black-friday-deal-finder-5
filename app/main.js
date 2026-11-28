// DealHound wiring — search, filters, sorting, URL state and the detail view.
// The URL carries the state (?q= &cat= &store= &min= &sort=, #deal-<id>), so a
// filtered view or a deal detail is a real render of this same code.

import { CATEGORIES, CHECKED_ON, DEALS, STORES } from "./deals.js";
import { filterDeals } from "./filters.js";
import { dealDetail, renderGrid, renderStats } from "./render.js";

const grid = document.getElementById("grid");
const countEl = document.getElementById("count");
const searchEl = document.getElementById("search");
const storeEl = document.getElementById("store");
const minEl = document.getElementById("min");
const sortEl = document.getElementById("sort");
const chipsEl = document.getElementById("chips");
const modalEl = document.getElementById("modal");
const checkedEl = document.getElementById("checked-line");

const state = { q: "", category: "All", store: "All", minPct: 0, sort: "pct" };

function readUrl() {
  const p = new URLSearchParams(location.search);
  state.q = p.get("q") || "";
  state.category = CATEGORIES.includes(p.get("cat")) ? p.get("cat") : "All";
  state.store = STORES.includes(p.get("store")) ? p.get("store") : "All";
  state.minPct = [0, 15, 30, 50].includes(Number(p.get("min"))) ? Number(p.get("min")) : 0;
  state.sort = ["pct", "save", "low", "high", "az"].includes(p.get("sort")) ? p.get("sort") : "pct";
}

function writeUrl() {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.category !== "All") p.set("cat", state.category);
  if (state.store !== "All") p.set("store", state.store);
  if (state.minPct) p.set("min", String(state.minPct));
  if (state.sort !== "pct") p.set("sort", state.sort);
  const qs = p.toString();
  history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
}

function syncControls() {
  searchEl.value = state.q;
  storeEl.value = state.store;
  minEl.value = String(state.minPct);
  sortEl.value = state.sort;
  chipsEl.querySelectorAll("button").forEach((b) => {
    b.classList.toggle("on", b.dataset.cat === state.category);
    b.setAttribute("aria-pressed", b.dataset.cat === state.category ? "true" : "false");
  });
}

function apply() {
  renderGrid(filterDeals(DEALS, state), grid, countEl);
  writeUrl();
}

function buildChips() {
  const all = ["All", ...CATEGORIES];
  chipsEl.innerHTML = all.map((c) =>
    '<button type="button" data-cat="' + c + '"' + (c === state.category ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + c + '</button>').join("");
}

function buildStores() {
  storeEl.innerHTML = '<option value="All">All stores</option>' +
    STORES.map((s) => '<option value="' + s + '">' + s + '</option>').join("");
}

function openDeal(id) {
  const deal = DEALS.find((d) => d.id === id);
  if (!deal) return;
  modalEl.innerHTML = dealDetail(deal);
  modalEl.hidden = false;
  document.body.classList.add("no-scroll");
}

function closeDeal() {
  modalEl.hidden = true;
  modalEl.innerHTML = "";
  document.body.classList.remove("no-scroll");
  if (location.hash.startsWith("#deal-")) history.replaceState(null, "", location.pathname + location.search);
}

function openFromHash() {
  if (location.hash.startsWith("#deal-")) openDeal(location.hash.slice(6));
  else if (!modalEl.hidden) closeDeal();
}

searchEl.addEventListener("input", () => { state.q = searchEl.value; apply(); });
storeEl.addEventListener("change", () => { state.store = storeEl.value; apply(); });
minEl.addEventListener("change", () => { state.minPct = Number(minEl.value); apply(); });
sortEl.addEventListener("change", () => { state.sort = sortEl.value; apply(); });
chipsEl.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-cat]");
  if (!b) return;
  state.category = b.dataset.cat;
  syncControls();
  apply();
});
grid.addEventListener("click", (e) => {
  const b = e.target.closest("[data-open]");
  if (!b) return;
  e.preventDefault();
  location.hash = "deal-" + b.dataset.open;
  openDeal(b.dataset.open);
});
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl || e.target.closest("[data-close]")) closeDeal();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDeal(); });
window.addEventListener("hashchange", openFromHash);

checkedEl.textContent = "All prices checked " + CHECKED_ON + " from store roundups that name the store. Prices can change — the store page is the final word.";
readUrl();
buildChips();
buildStores();
renderStats(document.getElementById("stats"));
syncControls();
apply();
openFromHash();
