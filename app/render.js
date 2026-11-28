// DealHound rendering — turns filtered deals into cards and the detail view.
// No network, no framework: plain DOM built from strings, escaped where a
// deal's own text is inserted.

import { CHECKED_ON, DEALS } from "./deals.js";
import { dealStats, dealVerdict, discountPct, money, moneyShort, sameProductElsewhere, savingUsd } from "./filters.js";

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Two-letter monogram tile per category, drawn in CSS — no images, no fonts.
const TILE = {
  "Electronics": ["EL", "tile-el"],
  "TVs": ["TV", "tile-tv"],
  "Audio": ["AU", "tile-au"],
  "Gaming": ["GM", "tile-gm"],
  "Home & Cleaning": ["HM", "tile-hm"],
  "Kitchen": ["KT", "tile-kt"],
  "Toys": ["TY", "tile-ty"],
  "Fashion & Beauty": ["FB", "tile-fb"],
};

export function dealCard(deal) {
  const pct = discountPct(deal);
  const v = dealVerdict(deal);
  const [letters, cls] = TILE[deal.category] || ["DL", "tile-el"];
  return (
    '<article class="card" data-id="' + deal.id + '">' +
    '<button class="card-main" data-open="' + deal.id + '" aria-label="Details for ' + esc(deal.name) + '">' +
    '<span class="tile ' + cls + '" aria-hidden="true">' + letters + '</span>' +
    '<span class="card-top"><span class="store">' + esc(deal.store) + '</span>' +
    '<span class="cat">' + esc(deal.category) + '</span></span>' +
    '<span class="name">' + esc(deal.name) + '</span>' +
    '<span class="prices"><span class="sale">' + money(deal.sale) + '</span>' +
    '<span class="was">' + money(deal.was) + '</span>' +
    '<span class="pct">-' + pct + '%</span></span>' +
    '<span class="save">You save ' + moneyShort(savingUsd(deal)) + '</span>' +
    '<span class="verdict verdict-' + v.key + '">' + v.label + ' · ' + v.hint + '</span>' +
    (deal.low ? '<span class="lowest">LOWEST EVER</span>' : '') +
    '<span class="checked">Checked ' + CHECKED_ON + ' · ' + esc(deal.source) + '</span>' +
    '</button>' +
    '<a class="go" href="' + esc(deal.link) + '" target="_blank" rel="noopener">View at ' + esc(deal.store) + ' &rarr;</a>' +
    '</article>'
  );
}

export function renderGrid(list, gridEl, countEl) {
  if (!list.length) {
    gridEl.innerHTML = '<p class="empty">No deals match those filters. Clear the search or lower the minimum discount.</p>';
  } else {
    gridEl.innerHTML = list.map(dealCard).join("");
  }
  if (countEl) countEl.textContent = list.length + " deal" + (list.length === 1 ? "" : "s") + " shown";
}

export function renderStats(statsEl) {
  const s = dealStats(DEALS);
  statsEl.innerHTML =
    '<div class="stat"><b>' + s.count + '</b><span>verified deals</span></div>' +
    '<div class="stat"><b>' + s.stores + '</b><span>stores</span></div>' +
    '<div class="stat"><b>-' + s.best + '%</b><span>deepest cut</span></div>' +
    '<div class="stat"><b>' + s.real + '</b><span>real deals</span></div>' +
    '<div class="stat"><b>' + moneyShort(s.totalSaved) + '</b><span>total savings</span></div>';
}

export function dealDetail(deal) {
  const pct = discountPct(deal);
  const v = dealVerdict(deal);
  const others = sameProductElsewhere(DEALS, deal);
  let compare = "";
  if (others.length) {
    compare = '<h3>Same product elsewhere</h3><ul class="compare">' + others.map((o) =>
      '<li><span>' + esc(o.store) + '</span><b>' + money(o.sale) + '</b>' +
      (o.sale < deal.sale ? ' <em>cheaper</em>' : o.sale > deal.sale ? ' <em>pricier</em>' : ' <em>same price</em>') +
      ' <a href="' + esc(o.link) + '" target="_blank" rel="noopener">View &rarr;</a></li>').join("") + '</ul>';
  }
  return (
    '<div class="detail" role="dialog" aria-modal="true" aria-label="' + esc(deal.name) + '">' +
    '<button class="close" data-close aria-label="Close details">&times;</button>' +
    '<p class="store-line">' + esc(deal.store) + ' · ' + esc(deal.category) + '</p>' +
    '<h2>' + esc(deal.name) + '</h2>' +
    '<p class="detail-prices"><span class="sale">' + money(deal.sale) + '</span>' +
    '<span class="was">' + money(deal.was) + '</span>' +
    '<span class="pct">-' + pct + '%</span></p>' +
    '<p class="save-line">You save <b>' + money(savingUsd(deal)) + '</b> (' + pct + '% off the usual price).</p>' +
    '<p class="verdict verdict-' + v.key + '">' + v.label + ' · ' + v.hint + '</p>' +
    '<p class="note">' + esc(deal.note) + '</p>' +
    '<p class="checked">Price checked ' + CHECKED_ON + '. Source: ' + esc(deal.source) + '.</p>' +
    compare +
    '<a class="go big" href="' + esc(deal.link) + '" target="_blank" rel="noopener">Open at ' + esc(deal.store) + ' &rarr;</a>' +
    '<p class="fine">Prices can change — the store page is the final word. DealHound is not affiliated with any store.</p>' +
    '</div>'
  );
}
