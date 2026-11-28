// DealHound filtering, verdicts and sorting — pure functions, no DOM here.
// A deal's verdict comes only from its own two prices, so the numbers on a
// card always add up: discount = (was - sale) / was.

export function discountPct(deal) {
  if (!deal.was || deal.was <= deal.sale) return 0;
  return Math.round(((deal.was - deal.sale) / deal.was) * 100);
}

export function savingUsd(deal) {
  return Math.max(0, +(deal.was - deal.sale).toFixed(2));
}

// Honest "is it really a deal" signal, from the discount alone plus the
// lowest-ever flag the source reported. A lowest-ever price upgrades a deal
// one tier, but never turns a small cut into a REAL DEAL on its own.
export function dealVerdict(deal) {
  const pct = discountPct(deal);
  if (pct >= 50) return { key: "real", label: "REAL DEAL", hint: "Half price or more" };
  if (pct >= 30 && deal.low) return { key: "real", label: "REAL DEAL", hint: "Lowest price tracked" };
  if (pct >= 30) return { key: "strong", label: "STRONG DEAL", hint: "Well below usual price" };
  if (deal.low && pct >= 15) return { key: "strong", label: "STRONG DEAL", hint: "Lowest price tracked" };
  if (pct >= 15) return { key: "decent", label: "DECENT DEAL", hint: "A real saving, not a blowout" };
  return { key: "thin", label: "THIN DISCOUNT", hint: "Barely below usual — think twice" };
}

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function moneyShort(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

// The one filter entry point: text search across name/store/category,
// category chip, store picker, minimum discount, then the chosen sort.
export function filterDeals(deals, opts) {
  const q = (opts.q || "").trim().toLowerCase();
  const cat = opts.category || "All";
  const store = opts.store || "All";
  const minPct = Number(opts.minPct || 0);
  const out = deals.filter((d) => {
    if (cat !== "All" && d.category !== cat) return false;
    if (store !== "All" && d.store !== store) return false;
    if (discountPct(d) < minPct) return false;
    if (q) {
      const hay = (d.name + " " + d.store + " " + d.category).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
  return sortDeals(out, opts.sort || "pct");
}

export function sortDeals(deals, sort) {
  const list = deals.slice();
  if (sort === "pct") list.sort((a, b) => discountPct(b) - discountPct(a) || savingUsd(b) - savingUsd(a));
  else if (sort === "save") list.sort((a, b) => savingUsd(b) - savingUsd(a));
  else if (sort === "low") list.sort((a, b) => a.sale - b.sale);
  else if (sort === "high") list.sort((a, b) => b.sale - a.sale);
  else if (sort === "az") list.sort((a, b) => a.name.localeCompare(b.name));
  return list;
}

// Counts for the header stats: total deals, stores, best discount, real deals.
export function dealStats(deals) {
  const stores = new Set(deals.map((d) => d.store)).size;
  const best = deals.reduce((m, d) => Math.max(m, discountPct(d)), 0);
  const real = deals.filter((d) => dealVerdict(d).key === "real").length;
  const totalSaved = deals.reduce((s, d) => s + savingUsd(d), 0);
  return { count: deals.length, stores, best, real, totalSaved };
}

// Deals for the same product at another store, for the detail view.
export function sameProductElsewhere(deals, deal) {
  return deals.filter((d) => d.id !== deal.id && d.name === deal.name);
}
