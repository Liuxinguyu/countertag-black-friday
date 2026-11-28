"use strict";
// Classic script, not a module: the site must open from file:// where the browser blocks module fetches
// (a file:// page has an opaque origin, so `import` fails CORS). Each file attaches one namespace to window.
// The arithmetic of the board, kept away from the DOM so it can be reasoned about on its own.
//
// Three ideas hold everything together:
//   A quote is a real, priced offer. A row whose price is null is recorded but never compared.
//   A discount exists only when a reference exists. basis "none" means price-only, so it has no percentage.
//   A comparison is only between offers of one item (one identical SKU). Nothing is ever compared across items.

/**
 * Percent off, rounded to whole percent, or null when there is no reference to be off from.
 * A price equal to its reference returns 0, which the UI prints as "at list", never as "0% off".
 */
function discountPct(offer) {
  if (offer.basis === 'none' || offer.ref === null || offer.ref === undefined) return null;
  if (!(offer.ref > 0)) return null;
  return Math.round((1 - offer.price / offer.ref) * 100);
}

/** A priced offer: one we can actually put in a comparison. */
function isPriced(offer) {
  return typeof offer.price === 'number' && Number.isFinite(offer.price);
}

/** Offers of one item that are priced, cheapest first. Ties keep their declared order. */
function pricedOffers(item) {
  return item.offers
    .filter(isPriced)
    .map((offer, index) => ({ offer, index }))
    .sort((a, b) => a.offer.price - b.offer.price || a.index - b.index)
    .map((entry) => entry.offer);
}

/**
 * The comparison for one item: the cheapest priced offer, the dearest priced offer, the cash gap,
 * and how many stores match the lowest price.
 */
function compareItem(item) {
  const priced = pricedOffers(item);
  if (priced.length === 0) {
    return { item, priced, best: null, highest: null, gap: null, matches: 0, ties: false, saving: null, pct: null };
  }
  const best = priced[0];
  const highest = priced[priced.length - 1];
  const gap = Number((highest.price - best.price).toFixed(2));
  const matches = priced.filter((offer) => offer.price === best.price).length;
  const saving = best.basis === 'none' || best.ref === null ? null : Number((best.ref - best.price).toFixed(2));
  return { item, priced, best, highest, gap, matches, ties: matches > 1, saving, pct: discountPct(best) };
}

/** Every item, with its comparison attached. */
function compareAll(items) {
  return items.map(compareItem);
}

/** Items that have at least one priced offer, i.e. can take part in a comparison at all. */
function comparableItems(items) {
  return items.filter((item) => pricedOffers(item).length > 0);
}

const EMPTY_FILTERS = Object.freeze({
  query: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  crossShopOnly: false,
  sort: 'featured',
});

/** Normalize punctuation and accents so model numbers work with or without separators. */
function searchKey(value) {
  return String(value ?? '').normalize('NFKD').replace(/\p{M}/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function matchesSearch(term, text) {
  return text.includes(term) || text.replaceAll(' ', '').includes(term);
}

/** Match the search and discount against a single quote at the selected store. */
function filterItems(items, filters) {
  const terms = searchKey(filters.query).split(' ').filter(Boolean);
  const entries = [];
  for (const item of items) {
    if (filters.category !== 'all' && item.category !== filters.category) continue;
    const comparison = compareItem(item);
    if (filters.crossShopOnly && comparison.priced.length < 2) continue;
    const product = searchKey([item.name, item.variant, item.maker, item.category, item.spec].join(' '));
    const matches = comparison.priced.filter((offer) =>
      (filters.store === 'all' || offer.store === filters.store) &&
      (!filters.minDiscount || (discountPct(offer) ?? -1) >= filters.minDiscount) &&
      terms.every((term) => matchesSearch(term, product) || matchesSearch(term, searchKey(offer.store)))
    );
    if (matches.length) entries.push({ ...comparison, matchingOffers: matches, shown: matches[0] });
  }
  if (filters.sort === 'discount') {
    entries.sort((a, b) => (discountPct(b.shown) ?? -1) - (discountPct(a.shown) ?? -1));
  }
  if (filters.sort === 'recent') {
    entries.sort((a, b) => (b.shown.checked ?? '').localeCompare(a.shown.checked ?? ''));
  }
  return entries;
}

/** The categories and stores present in the data, in a stable order the UI can rely on. */
function facets(items) {
  const categories = [...new Set(items.map((item) => item.category))].sort();
  const stores = [...new Set(items.flatMap((item) => item.offers.map((offer) => offer.store)))].sort();
  return { categories, stores };
}

/**
 * The default selection: the item where the comparison is most interesting to a shopper, chosen deterministically
 * as the one with the largest real cash gap between two priced stores; ties go to the larger discount.
 */
function pickHeadline(items) {
  let best = null;
  for (const item of items) {
    const c = compareItem(item);
    if (!c.best || c.priced.length < 2) continue;
    if (best === null) { best = c; continue; }
    if (c.gap > best.gap) { best = c; continue; }
    if (c.gap === best.gap && (c.pct ?? -1) > (best.pct ?? -1)) best = c;
  }
  return best ?? compareItem(items[0]);
}

/**
 * The whole board's figures, for the strip above the catalogue. Everything here is counted from the data, so the
 * header can never drift from what the rows actually hold.
 */
function boardSummary(items, sources) {
  const priced = items.flatMap((item) => item.offers.filter(isPriced));
  const withRef = priced.filter((offer) => offer.basis !== 'none' && offer.ref);
  const bestSaving = items
    .map(compareItem)
    .filter((c) => c.saving !== null)
    .sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0));
  const cited = priced.map((offer) => sources[offer.source]).filter(Boolean);
  const stamps = cited.map((source) => source.checked).filter(Boolean).sort();
  return {
    quotes: priced.length,
    items: items.length,
    stores: new Set(priced.map((offer) => offer.store)).size,
    withReference: withRef.length,
    priceOnly: priced.length - withRef.length,
    pagesRead: new Set(priced.map((offer) => offer.source)).size,
    directReads: priced.filter((offer) => (sources[offer.source] || {}).kind === 'store').length,
    sellerReleases: priced.filter((offer) => (sources[offer.source] || {}).kind === 'sellerRelease').length,
    publisherReads: priced.filter((offer) => (sources[offer.source] || {}).kind === 'press').length,
    multiStore: items.filter((item) => pricedOffers(item).length > 1).length,
    firstRead: stamps[0] || null,
    lastRead: stamps[stamps.length - 1] || null,
    topDiscount: bestSaving.length ? bestSaving[0] : null,
  };
}

/** The instant a single offer was verified: the read time of the page it was quoted from, and nothing else. */
function offerChecked(offer, sources) {
  const source = sources[offer.source];
  return source && source.checked ? source.checked : null;
}

/** US dollars, two decimals when there are cents, and never a currency symbol the data does not mean. */
function usd(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** A billing-period label, so no number is ever read as a one-off when it is a month or a year. */
function termLabel(offer) {
  switch (offer.term) {
    case 'sub-annual': return 'per year';
    case 'sub-monthly': return 'per month';
    case 'cash': return 'one-time';
    default: return 'price';
  }
}

/** The renewal sentence, or null when nothing renews. */
function renewLabel(offer) {
  if (offer.renews === null || offer.renews === undefined) return null;
  return `${usd(offer.renews)} ${offer.term === 'sub-annual' ? 'per year' : 'per month'} after the offer`;
}

/** How the reference price was earned, in the shopper's words. */
const BASIS_LABEL = {
  msrp: 'maker list price',
  was: 'seller’s “was” price',
  sug: 'seller’s suggested price',
  est: 'seller’s estimated value',
  street: 'publisher’s comparison price',
  monthly12: 'usual monthly rate × 12, not a billed annual price',
  none: 'no reference price',
};

window.CTLogic = { discountPct, isPriced, pricedOffers, compareItem, compareAll, comparableItems, EMPTY_FILTERS, filterItems, facets, pickHeadline, boardSummary, offerChecked, usd, termLabel, renewLabel, BASIS_LABEL };
