// The board: state, routing and the handlers that keep the left catalogue, the filters and the right comparison
// in step. A classic script (see data.js for why), so it reads the other files from window rather than importing.
//
// Routes, both hash routes so they work from file://:
//   #/board              the catalogue, with the selected comparison beside it on a desktop
//   #/compare/<item-id>  that comparison open; on a phone this is the whole view, with a way back
//
// window.__shotReady flips to true after each render has been laid out, so a capture script can wait for it.

(function () {
  "use strict";

  var CTData = window.CTData;
  var L = window.CTLogic;
  var R = window.CTRender;

  // Each offer carries the read time of the page it was quoted from. A page read once gives all of its offers that
  // one real instant; a page we never read gives none, which the interface shows as unread rather than inventing.
  var items = CTData.items.map(function (item) {
    return Object.assign({}, item, {
      offers: item.offers.map(function (offer) {
        var source = CTData.sources[offer.source];
        return Object.assign({}, offer, { checked: source && source.checked ? source.checked : null });
      }),
    });
  });
  var sources = CTData.sources;
  var byId = new Map(items.map(function (item) { return [item.id, item]; }));
  var facets = L.facets(items);
  var whole = L.boardSummary(items, sources);

  var state = Object.assign({}, L.EMPTY_FILTERS, { selectedId: L.pickHeadline(items).item.id });
  // The row whose comparison was open, while a close is in flight and wants focus handed back to it.
  var pendingFocusId = null;

  var el = {
    form: document.getElementById("filters"),
    query: document.getElementById("q"),
    category: document.getElementById("category"),
    store: document.getElementById("store"),
    discount: document.getElementById("discount"),
    discountOut: document.getElementById("discount-out"),
    crossShop: document.getElementById("cross-shop"),
    sort: document.getElementById("sort"),
    reset: document.getElementById("reset"),
    summary: document.getElementById("summary"),
    rows: document.getElementById("rows"),
    count: document.getElementById("result-count"),
    live: document.getElementById("live"),
    panel: document.getElementById("compare"),
    panelBody: document.getElementById("compare-body"),
    panelClose: document.getElementById("compare-close"),
    backdrop: document.getElementById("backdrop"),
  };

  var DESKTOP = window.matchMedia("(min-width: 900px)");

  /** Which item the route asks for, or null when we are on the plain board. */
  function routedItemId() {
    var match = location.hash.match(/^#\/compare\/([^/?#]+)/);
    return match ? match[1] : null;
  }

  function currentEntries() {
    return L.filterItems(items, state);
  }

  function fillSelect(select, values, labelAll) {
    var html = '<option value="all">' + R.esc(labelAll) + "</option>";
    values.forEach(function (value) {
      html += '<option value="' + R.esc(value) + '">' + R.esc(value) + "</option>";
    });
    select.innerHTML = html;
  }

  function syncControls() {
    el.query.value = state.query;
    el.category.value = state.category;
    el.store.value = state.store;
    el.discount.value = String(state.minDiscount);
    el.discountOut.textContent = state.minDiscount === 0 ? "any" : state.minDiscount + "% or more";
    el.crossShop.checked = state.crossShopOnly;
    el.sort.value = state.sort;
    var buttons = document.querySelectorAll("[data-discount]");
    Array.prototype.forEach.call(buttons, function (button) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.discount) === state.minDiscount));
    });
  }

  /**
   * The one sentence describing when the board was read, built from the same source stamps the header uses, so the
   * caption, the header pill and the intro can never disagree with the rows.
   */
  function readWindow() {
    var first = whole.firstRead ? R.dayOf(whole.firstRead) : null;
    var last = whole.lastRead ? R.dayOf(whole.lastRead) : null;
    if (!first || !last) return "read times in the rows";
    return first === last ? "read " + last : "read " + first + " to " + last;
  }

  /** The header pills and the opening line, both computed from the data so they cannot drift from the rows. */
  function paintScope() {
    var meta = document.getElementById("top-meta");
    if (meta) {
      var when = readWindow();
      meta.innerHTML = '<span class="pill">Cash prices only</span>' +
        '<span class="pill pill--quiet">' + R.esc(when.charAt(0).toUpperCase() + when.slice(1)) + '</span>' +
        '<span class="pill pill--quiet">USD</span>';
    }
    var intro = document.getElementById("intro-scope");
    if (intro) {
      intro.textContent = "Search checked offers from " + whole.stores +
        " US stores. See what each price is compared with and when it was read.";
    }
  }

  function scopeSentence(count) {
    var parts = [];
    if (state.query) parts.push("\u201c" + state.query + "\u201d");
    if (state.category !== "all") parts.push(state.category);
    if (state.store !== "all") parts.push(state.store);
    if (state.minDiscount > 0) parts.push(state.minDiscount + "% off or more");
    if (state.crossShopOnly) parts.push("two shops or more");
    return parts.length ? count + " matching products · " + parts.join(" · ") : "All checked offers";
  }

  /** One render of the whole board. At this size rebuilding is cheaper than diffing. */
  function render(announce) {
    window.__shotReady = false;
    var entries = currentEntries();
    var routed = routedItemId();
    if (routed && byId.has(routed)) state.selectedId = routed;
    if (entries.length && !entries.some(function (e) { return e.item.id === state.selectedId; })) {
      state.selectedId = entries[0].item.id;
    }

    el.rows.innerHTML = entries.length
      ? entries.map(function (entry) { return R.row(entry, state.selectedId, sources); }).join("")
      : R.empty();

    el.summary.innerHTML = R.summary(
      L.boardSummary(entries.map(function (entry) {
        return Object.assign({}, entry.item, { offers: entry.matchingOffers });
      }), sources),
      scopeSentence(entries.length),
    );
    el.count.textContent = entries.length + " of " + items.length + " products";
    el.live.textContent = announce || "";

    var selected = null;
    for (var i = 0; i < entries.length; i += 1) {
      if (entries[i].item.id === state.selectedId) selected = entries[i];
    }
    var showPanel = Boolean(selected) && (DESKTOP.matches || Boolean(routed));
    el.panel.hidden = !showPanel;
    el.panel.classList.toggle("is-open", showPanel);
    el.backdrop.hidden = !(showPanel && !DESKTOP.matches);
    if (showPanel) {
      if (el.panel.dataset.item !== selected.item.id) el.panel.scrollTop = 0;
      el.panel.dataset.item = selected.item.id;
      el.panelBody.innerHTML = R.detail(selected, sources);
      document.title = selected.item.name + " \u2014 Countertag";
    } else {
      el.panelBody.innerHTML = "";
      document.title = "Countertag \u2014 US Black Friday price comparison";
    }
    var mobilePanel = showPanel && !DESKTOP.matches;
    document.body.classList.toggle("compare-open", mobilePanel);
    document.querySelectorAll(".top, .intro, .filters, .summary, .list, .foot").forEach(function (section) {
      section.inert = mobilePanel;
    });
    if (mobilePanel) el.panelClose.focus({ preventScroll: true });
    syncControls();
    window.__shotReady = true;
  }

  /** A polite count for screen readers, without moving focus out of the control being used. */
  function announceFilters() {
    var n = currentEntries().length;
    el.live.textContent = n === 0
      ? "No SKUs match those filters."
      : n + " SKU" + (n === 1 ? "" : "s") + " match.";
  }

  function go(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }

  /** Put focus back on the row a shopper came from, so closing the panel does not drop them at the top. */
  function restoreRowFocus(id) {
    var hit = document.querySelector('.row__hit[data-item="' + CSS.escape(id) + '"]');
    if (hit) hit.focus({ preventScroll: true });
  }

  /** Close the comparison: back to the catalogue, with focus returned to the row that opened it. */
  function closePanel() {
    pendingFocusId = state.selectedId;
    if (location.hash === "#/board") {
      var target = pendingFocusId;
      pendingFocusId = null;
      render();
      restoreRowFocus(target);
    } else {
      go("#/board"); // the hashchange handler renders and restores focus
    }
  }

  function wire() {
    fillSelect(el.category, facets.categories, "All categories");
    fillSelect(el.store, facets.stores, "All stores");

    el.query.addEventListener("input", function () { state.query = el.query.value; render(); announceFilters(); });
    el.category.addEventListener("change", function () { state.category = el.category.value; render(); announceFilters(); });
    el.store.addEventListener("change", function () { state.store = el.store.value; render(); announceFilters(); });
    el.discount.addEventListener("input", function () { state.minDiscount = Number(el.discount.value); render(); announceFilters(); });
    el.crossShop.addEventListener("change", function () { state.crossShopOnly = el.crossShop.checked; render(); announceFilters(); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-discount]"), function (button) {
      button.addEventListener("click", function () {
        state.minDiscount = Number(button.dataset.discount);
        render();
        announceFilters();
      });
    });
    el.sort.addEventListener("change", function () { state.sort = el.sort.value; render(); });
    el.reset.addEventListener("click", function () {
      Object.assign(state, L.EMPTY_FILTERS);
      el.query.focus();
      render("Filters cleared.");
    });
    el.form.addEventListener("submit", function (event) { event.preventDefault(); });

    el.panelClose.addEventListener("click", closePanel);
    el.backdrop.addEventListener("click", closePanel);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !el.panel.hidden && !DESKTOP.matches) closePanel();
    });
    DESKTOP.addEventListener("change", function () { render(); });
  }

  window.addEventListener("hashchange", function () {
    var id = routedItemId();
    if (id && byId.has(id)) state.selectedId = id;
    render();
    // Closing on a phone returns to the plain board; hand focus back to the row that was open.
    if (!id && pendingFocusId) {
      var target = pendingFocusId;
      pendingFocusId = null;
      restoreRowFocus(target);
    }
  });

  wire();
  paintScope();
  render();
})();
