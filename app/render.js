"use strict";
// Classic script, not a module: the site must open from file:// where the browser blocks module fetches
// (a file:// page has an opaque origin, so `import` fails CORS). Each file attaches one namespace to window.
// All HTML for the board, built from the data and the logic. Every interpolated value is escaped, and every
// outbound link is rel="noopener noreferrer" because this page never wants to talk back to a store.


const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

/**
 * A read stamp in UTC, marked as such. Each page is read once from one desk and readers sit in every US zone, so a
 * fixed clock is the only way "read 28 Nov, 03:06" means the same thing to everyone.
 */
function clock(iso) {
  var date = new Date(iso);
  if (isNaN(date.getTime())) return 'not recorded';
  return date.toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC',
  }) + ' UTC';
}

/** Just the calendar day of a read stamp, for the header, in UTC like every other stamp on the board. */
function dayOf(iso) {
  var date = new Date(iso);
  if (isNaN(date.getTime())) return 'an unknown day';
  return date.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) + ' UTC';
}

/** A discount chip, or a plain price-only chip. Never a zero-percent chip pretending to be a discount. */
function chip(offer) {
  const pct = discountPct(offer);
  if (pct === null) return '<span class="chip chip--flat">price only</span>';
  if (pct <= 0) return '<span class="chip chip--flat">at list</span>';
  return `<span class="chip chip--off">${pct}% off</span>`;
}

/** The reference line under a price: what it is off from, and by how much money. */
function referenceLine(offer) {
  if (offer.basis === 'none' || offer.ref === null) {
    return `<span class="ref ref--none">no reference published</span>`;
  }
  const save = Number((offer.ref - offer.price).toFixed(2));
  const saveText = save > 0 ? `save ${usd(save)}` : 'nothing off';
  return `<span class="ref"><s>${usd(offer.ref)}</s> ${esc(BASIS_LABEL[offer.basis])} · ${saveText}</span>`;
}

/** A small bar showing sale against reference. Price-only offers get a neutral full bar, not a fake saving. */
function priceBar(offer) {
  const pct = discountPct(offer);
  if (pct === null) return `<span class="bar bar--flat" title="no reference price"></span>`;
  const filled = Math.max(4, Math.min(100, 100 - pct));
  return `<span class="bar" title="${pct}% off" style="--fill:${filled}%"></span>`;
}

/** One offer inside the detail panel: store, cash price, term, reference, renewal, source and link. */
function offerRow(offer, comparison, sources, index) {
  const isBest = comparison.best === offer && comparison.priced.length > 1;
  const isWorst = comparison.highest === offer && comparison.gap > 0;
  const badge = isBest ? '<span class="flag flag--best">lowest cash price</span>'
    : isWorst ? `<span class="flag flag--gap">+${usd(comparison.gap)} vs lowest</span>` : '';
  const source = sources[offer.source];
  const sourceBadge = source && source.kind === 'press'
    ? '<span class="src src--press">publisher report</span>'
    : source && source.kind === 'sellerRelease'
      ? '<span class="src src--release">seller\'s press release</span>'
      : '<span class="src">store page</span>';
  const renew = renewLabel(offer);
  const checked = offer.checked;
  return `
    <li class="offer${isBest ? ' offer--best' : ''}" data-store="${esc(offer.store)}">
      <div class="offer__store">
        <span class="offer__name">${esc(offer.store)}</span>
        ${badge}
        ${offer.storeUrl
          ? `<a class="offer__link" href="${esc(offer.storeUrl)}" target="_blank" rel="noopener noreferrer"
               aria-label="Open ${esc(offer.store)} for ${esc(comparison.item.name)}">open ${esc(offer.store)} &rarr;</a>`
          : '<span class="offer__nolink">no store page seen</span>'}
      </div>
      <div class="offer__price">
        <span class="price">${usd(offer.price)}</span>
        <span class="term">${esc(termLabel(offer))}</span>
      </div>
      ${priceBar(offer)}
      <div class="offer__ref">${referenceLine(offer)}${renew ? `<span class="renew">then ${esc(renew)}</span>` : ''}</div>
      <div class="offer__meta">
        ${sourceBadge}
        <span class="read">read ${esc(clock(checked))}</span>
      </div>
      <p class="offer__note">${esc(offer.note)}</p>
    </li>`;
}

/** A priced offer with no recorded read time inherits the item-level stamp. */
function withTimes(item) {
  return {
    ...item,
    offers: item.offers.map((offer) => ({ checked: item.checked, ...offer })),
  };
}

/**
 * The list row on the left. The read time shown is the latest of the offers actually listed in that row, and a row
 * with one shop says so instead of implying a cross-store comparison it does not have.
 */
function row(entry, selectedId, sources) {
  var item = entry.item, best = entry.best, matches = entry.matches, priced = entry.priced;
  var isSelected = item.id === selectedId;
  var stamps = priced.map(function (offer) { return offerChecked(offer, sources); }).filter(Boolean).sort();
  var latest = stamps.length ? stamps[stamps.length - 1] : null;
  var refBit = best && best.basis !== 'none' && best.ref
    ? '<s class="row__ref">' + usd(best.ref) + '</s>'
    : '<span class="row__ref row__ref--none">price only</span>';
  var shopNote = priced.length > 1
    ? priced.length + ' shops' + (matches > 1 ? ' &middot; ' + matches + ' at this price' : '')
    : 'one shop';
  return '<li class="row' + (isSelected ? ' row--on' : '') + (best ? '' : ' row--empty') + '">' +
    '<a class="row__hit" href="#/compare/' + esc(item.id) + '" data-item="' + esc(item.id) + '"' +
    ' aria-current="' + (isSelected ? 'true' : 'false') + '">' +
      '<span class="row__art">' + art(item.shot) + '</span>' +
      '<span class="row__main">' +
        '<span class="row__top">' +
          '<span class="row__name">' + esc(item.name) + '</span>' +
          '<span class="row__price">' + (best ? usd(best.price) : 'no price') + '</span>' +
        '</span>' +
        '<span class="row__variant">' + esc(item.variant) + '</span>' +
        '<span class="row__numbers">' +
          refBit + chip(best || { basis: 'none' }) +
          '<span class="row__store">' + (best ? esc(best.store) : '\u2014') + '</span>' +
          '<span class="row__stores">' + shopNote + '</span>' +
          '<time class="row__time" datetime="' + esc(latest || '') + '">' +
            (latest ? 'read ' + esc(clock(latest)) : 'unread') + '</time>' +
        '</span>' +
      '</span>' +
    '</a></li>';
}

/** The detail panel: the comparison that makes the board worth using. */
function detail(entry, sources) {
  const { item, best, highest, gap, matches, priced, saving, pct } = entry;
  const item2 = withTimes(item);
  const comparison = compareItem(item2);
  const others = item2.offers.filter((offer) => isPriced(offer)).length;
  const headline = !best
    ? '<p class="detail__verdict">No shop published a cash price we could verify for this item, so there is nothing to compare.</p>'
    : others === 1
      ? `<p class="detail__verdict detail__verdict--single">
           Only one shop published a price we could verify: <strong>${esc(best.store)}</strong> at ${usd(best.price)}.
           ${saving !== null && saving > 0 ? `That is ${usd(saving)} off the ${esc(BASIS_LABEL[best.basis])},` : ''}
           but this row is not a cross-shop comparison, because no second shop quoted the same item.
         </p>`
      : `<p class="detail__verdict">
           <strong>${esc(best.store)}</strong> is the lowest of ${others} shops at ${usd(best.price)}${gap > 0 ? `, ${usd(gap)} under ${esc(highest.store)}` : ''}${matches > 1 ? `, and ${matches - 1} other ${matches - 1 === 1 ? 'shop charges' : 'shops charge'} the same` : ''}.
           ${saving !== null && saving > 0 ? `That is ${usd(saving)} off the ${esc(BASIS_LABEL[best.basis])}.` : ''}
         </p>`;
  const list = item2.offers.map((offer) => (isPriced(offer) ? offer : null)).filter(Boolean);
  return `
    <div class="detail__head">
      <span class="detail__cat">${esc(item.category)}</span>
      <span class="detail__cat">${esc(item.maker)}</span>
    </div>
    <div class="detail__title">
      <span class="detail__art">${art(item.shot)}</span>
      <div>
        <h2 id="detail-name">${esc(item.name)}</h2>
        <p class="detail__variant">${esc(item.variant)}</p>
        <p class="detail__maker">${esc(item.maker)} · ${esc(item.spec)}</p>
      </div>
    </div>
    <div class="detail__hero${gap > 0 ? '' : ' detail__hero--flat'}">
      <div class="hero__best">
        <span class="hero__label">lowest cash price</span>
        <span class="hero__price">${best ? usd(best.price) : '—'}</span>
        <span class="hero__store">${best ? esc(best.store) : 'none verified'}</span>
      </div>
      <div class="hero__gap">
        <span class="hero__label">${gap > 0 ? 'cheapest to dearest' : others === 1 ? 'one shop only' : 'no gap to quote'}</span>
        <span class="hero__gapvalue">${gap > 0 ? usd(gap) : '—'}</span>
        <span class="hero__gapref">${pct !== null ? `${pct}% off ${usd(best.ref)}` : 'no reference price'}</span>
      </div>
    </div>
    ${headline}
    <p class="detail__why">${esc(item.why)}</p>
    <h3 class="detail__sub">${others === 1 ? 'The one priced offer for this SKU' : 'Same SKU, ' + others + ' priced offers'}</h3>
    <ul class="offers">${list.map((offer, i) => offerRow(offer, comparison, sources, i)).join('')}</ul>
    <p class="detail__basis">
      Reference price here means: ${esc(BASIS_LABEL[best?.basis ?? 'none'])}.
      A gift card or bundled extra is never taken off a paid price on this board, and a monthly payment shown by a
      store is never treated as the price.
    </p>`;
}

/** The hero strip above the board: what the whole catalogue amounts to. */
function summary(summaryData, scope) {
  const top = summaryData.topDiscount;
  return `
    <div class="stat">
      <span class="stat__n">${summaryData.quotes}</span>
      <span class="stat__l">verified cash quotes</span>
    </div>
    <div class="stat">
      <span class="stat__n">${summaryData.items}</span>
      <span class="stat__l">SKUs &amp; plans</span>
    </div>
    <div class="stat">
      <span class="stat__n">${summaryData.multiStore}</span>
      <span class="stat__l">compared across shops</span>
    </div>
    <div class="stat">
      <span class="stat__n">${summaryData.directReads}</span>
      <span class="stat__l">read at the merchant</span>
    </div>
    <div class="stat stat--wide">
      <span class="stat__n">${top && top.pct !== null ? `${top.pct}%` : '—'}</span>
      <span class="stat__l">${top ? `deepest cut: ${esc(top.item.name)}` : 'no discounts found'}</span>
    </div>
    <p class="scope">${esc(scope)}</p>`;
}

/** The empty state, which must say what to do rather than just that nothing matched. */
function empty() {
  return `<li class="empty">
    <p><strong>Nothing matches that combination.</strong></p>
    <p>Clear the search box, choose “All categories”, or lower the minimum discount. Filtering to 30% or more and a
    single store at once is often empty on a board this small.</p>
  </li>`;
}

window.CTRender = { esc, clock, dayOf, chip, row, detail, summary, empty, withTimes };
