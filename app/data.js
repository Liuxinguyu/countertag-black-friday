"use strict";
// Classic script, not a module: the site must open from file:// where the browser blocks module fetches
// (a file:// page has an opaque origin, so `import` fails CORS). Each file attaches one namespace to window.
//
// Countertag's price book. Three levels:
//   sources  one per page actually read, with the UTC instant that page's response completed in this session.
//   items    one per *identical SKU and variant*. Grouping by SKU is the only thing that makes a comparison fair.
//   offers   one per store per item, at that store's cash price, pointing at the page the figure came from.
//
// Each offer carries:
//   price      the cash price in US dollars the shopper pays today. Never a financing figure, never a gift subtracted.
//   basis      how the reference price was earned, because they are not the same claim:
//                msrp    the maker's list price
//                was     the seller's own "was $X"
//                sug     the seller's "suggested price"
//                est     the seller's "estimated value" (Dell's own comparison figure)
//                none    no reference published: price-only, and we never invent a discount for it
//   ref        the reference amount, or null when basis is "none"
//   term       'cash' one-time payment, 'sub-annual' / 'sub-monthly' subscription billing periods
//   renews     what the shopper pays after the promotional term, when the page says so
//   source     the key of the page this exact figure was read from; its `checked` stamp is that page's real instant
//   storeUrl   the merchant page the shopper opens. Only ever a URL we have seen name the product.
//   note       the one thing a shopper must know to read the number correctly (coupon, variant, renewal, rounding)
//
// A merchant's own page and a publisher reporting that merchant are different evidence, and `sources[].kind`
// separates them ('store' vs 'press'). Nothing here is copied from a retailer's copy, photographs or logos.

// ---------------------------------------------------------------------------------------------------------------
// When each page was read. These are the real instants at which that response completed in this session, not a
// shared board-wide minute: two offers on one page share that page's instant because they came from one response.
// ---------------------------------------------------------------------------------------------------------------
const sources = {
  dellBlackFriday: {
    label: "Dell US Black Friday deals",
    kind: "store",
    url: "https://www.dell.com/en-us/shop/deals/top-pc-deals",
    checked: "2026-11-28T12:51:10Z"
  },
  macrumorsWatch: {
    label: "MacRumors Black Friday Apple Watch deals",
    kind: "press",
    url: "https://www.macrumors.com/2026/11/27/best-black-friday-apple-watch-deals-2026/",
    checked: "2026-11-28T12:50:42Z"
  },
  macrumorsRoundup: {
    label: "MacRumors Black Friday Apple roundup",
    kind: "press",
    url: "https://www.macrumors.com/2026/11/26/50-best-apple-black-friday-deals/",
    checked: "2026-11-28T12:50:42Z"
  },
  racknerd: {
    label: 'RackNerd Black Friday page',
    kind: 'store',
    url: 'https://www.racknerd.com/BlackFriday/',
    checked: '2026-11-28T03:19:53Z',
  },
  cometvps: {
    label: 'CometVPS Black Friday page',
    kind: 'store',
    url: 'https://cometvps.com/black-friday',
    checked: '2026-11-28T03:20:00Z',
  },
  techspot: {
    label: 'TechSpot Store product page',
    kind: 'store',
    url: 'https://store.techspot.com/sales/microsoft-office-2024-professional-plus',
    checked: '2026-11-28T03:20:07Z',
  },
  typingmind: {
    label: 'TypingMind pricing page',
    kind: 'store',
    url: 'https://typingmind.com/buy',
    checked: '2026-11-28T03:20:18Z',
  },
  pdfpals: {
    label: 'PDF Pals buy page',
    kind: 'store',
    url: 'https://pdfpals.com/buy',
    checked: '2026-11-28T03:20:26Z',
  },
  mindpal: {
    label: 'MindPal pricing page',
    kind: 'store',
    url: 'https://mindpal.space/pricing',
    checked: '2026-11-28T03:20:34Z',
  },
  carry: {
    label: 'Carry pricing page',
    kind: 'store',
    url: 'https://carry.md',
    checked: '2026-11-28T03:20:41Z',
  },
  elevenlabs: {
    label: 'ElevenLabs pricing page',
    kind: 'store',
    url: 'https://elevenlabs.io/pricing',
    checked: '2026-11-28T03:20:46Z',
  },
  adobeTerms: {
    label: 'Adobe Firefly offer terms (US)',
    kind: 'store',
    url: 'https://www.adobe.com/offer-terms/ff-special-offer.html',
    checked: '2026-11-28T03:21:14Z',
  },
  appleStore: {
    label: 'Apple online store, AirPods Pro 3',
    kind: 'store',
    url: 'https://www.apple.com/shop/buy-airpods/airpods-pro-3',
    checked: '2026-11-28T03:20:52Z',
  },
  dell: {
    label: 'Dell XPS 13 configuration page',
    kind: 'store',
    url: 'https://www.dell.com/en-us/shop/laptop-computers/spd/xps13dx13260',
    checked: '2026-11-28T03:01:55Z',
  },
  // PureVoltage blocks its own domain (HTTP 403 to a plain fetch and to a browser), so its two offers are cited to
  // the seller's own press release and read through independent publications that name the seller and its amounts.
  purevoltageRelease: {
    label: 'PureVoltage press release (GlobeNewswire)',
    kind: 'sellerRelease',
    url: 'https://rss.globenewswire.com/news-release/2026/11/27/3411298/0/en/purevoltage-hosting-announces-dedicated-server-vps-black-friday-sale.html',
    checked: '2026-11-28T03:23:06Z',
  },
  servernewshub: {
    label: 'ServerNewsHub, PureVoltage Black Friday 2026',
    kind: 'press',
    url: 'https://servernewshub.com/purevoltage-black-friday-2026/',
    checked: '2026-11-28T03:23:15Z',
  },
  macrumorsAirPods: {
    label: 'MacRumors live AirPods price tracker',
    kind: 'press',
    url: 'https://www.macrumors.com/roundup/airpods/',
    checked: '2026-11-28T03:38:36Z',
  },
  macrumorsMacBook: {
    label: 'MacRumors, MacBook Air Black Friday deals',
    kind: 'press',
    url: 'https://www.macrumors.com/2026/11/26/macbook-air-black-friday-deals-3/',
    checked: '2026-11-28T03:22:32Z',
  },
  gadgeteer: {
    label: 'The Gadgeteer, WH-1000XM6 Sand Pink',
    kind: 'press',
    url: 'https://the-gadgeteer.com/2026/11/19/sony-wh-1000xm6-lowest-price-black-friday/',
    checked: '2026-11-28T03:22:40Z',
  },
  bigbangprice: {
    label: 'BigBangPrice tracker, ASIN B0G6J3SV7P',
    kind: 'press',
    url: 'https://bigbangprice.com/product/B0G6J3SV7P/',
    checked: '2026-11-28T03:22:48Z',
  },
  nintendo: {
    label: 'Nintendo, Switch 2 bundle showroom',
    kind: 'store',
    url: 'https://www.nintendo.com/us/store/showroom/nintendo-switch-2-bundle/',
    checked: '2026-11-28T03:22:57Z',
  },
  vergeApple: {
    label: 'The Verge, Apple Black Friday roundup',
    kind: 'press',
    url: 'https://www.theverge.com/gadgets/1043935/best-black-friday-apple-deals-2026',
    checked: '2026-11-28T03:26:29Z',
  },
  vergeSony: {
    label: 'The Verge, Sony headphones deal',
    kind: 'press',
    url: 'https://www.theverge.com/gadgets/1037790/sony-wh-1000xm5-black-friday-deal-sale',
    checked: '2026-11-28T03:26:49Z',
  },
  vergeSwitch: {
    label: 'The Verge, Switch 2 bundle deal',
    kind: 'press',
    url: 'https://www.theverge.com/gadgets/1038181/nintendo-switch-2-black-friday-deal-mario-kart-world-bundle-2026-sale',
    checked: '2026-11-28T03:27:11Z',
  },
  nbcSelect: {
    label: 'NBC Select, Apple Black Friday deals',
    kind: 'press',
    url: 'https://www.nbcnews.com/select/shopping/apple-black-friday-deals-2026-rcna611459',
    checked: '2026-11-28T03:29:03Z',
  },
  dealnews: {
    label: 'DealNews, Best Buy doorbusters',
    kind: 'press',
    url: 'https://www.dealnews.com/c142/Electronics/Headphones/',
    checked: '2026-11-28T03:22:24Z',
  },
};

// The catalogue. `shot` names the original CSS drawing each item gets; see art.js.
// `source` on each offer is the page its price was read from, and its read time comes from that source alone.
const items = [
  {
    id: 'airpods-pro-3',
    name: 'AirPods Pro 3',
    variant: 'MFHP4LL/A, white, heart-rate sensing',
    category: 'Headphones',
    maker: 'Apple',
    shot: 'earbud',
    spec: 'ANC earbuds · MagSafe case',
    why: 'Four shops list this exact SKU. Target and Best Buy agree to the cent at $149.99, Amazon is 99 cents below them at $149.00, and Apple charges its own $249.00 list.',
    offers: [
      {
        store: 'Amazon', price: 149.00, basis: 'msrp', ref: 249.00, term: 'cash', renews: null,
        source: 'macrumorsAirPods', storeUrl: 'https://www.amazon.com/dp/B0FQFB8FMG',
        note: 'MacRumors\' live AirPods price tracker lists $149.00 for this Amazon listing against a $249.00 list, and its page links the $149.00 figure straight to this ASIN. To the cent, not a rounded headline.',
      },
      {
        store: 'Target', price: 149.99, basis: 'msrp', ref: 249.99, term: 'cash', renews: null,
        source: 'nbcSelect', storeUrl: 'https://www.target.com/p/-/A-85978609',
        note: 'Target\'s exact SKU A-85978609, the link NBC Select publishes for it, at NBC\'s $149.99 against a $249.99 list. Target blocks automated visits, so the price is NBC\'s; the permalink is the retailer\'s own.',
      },
      {
        store: 'Best Buy', price: 149.99, basis: 'msrp', ref: 249.99, term: 'cash', renews: null,
        source: 'dealnews', storeUrl: 'https://www.bestbuy.com/product/apple-airpods-pro-3-wireless-noise-cancelling-earbuds-with-heart-rate-sensing-feature-white/JJGCQLYK5F',
        note: 'DealNews doorbuster at $149.99 against a $249.99 list. Best Buy blocks automated reads, so this is publisher evidence.',
      },
      {
        store: 'Apple', price: 249.00, basis: 'msrp', ref: 249.00, term: 'cash', renews: null,
        source: 'appleStore', storeUrl: 'https://www.apple.com/shop/buy-airpods/airpods-pro-3',
        note: 'Apple\'s own list, read directly. No Black Friday cut on this SKU at Apple.',
      },
    ],
  },
  {
    id: 'sony-wh-1000xm6-sandpink',
    name: 'Sony WH-1000XM6 (Sand Pink)',
    variant: 'WH1000XM6P.UC · Sand Pink · not the black model',
    category: 'Headphones',
    maker: 'Sony',
    shot: 'overear',
    spec: 'Over-ear ANC · Sand Pink',
    why: 'The ASIN in the lead is the Sand Pink colourway, so colour is named and kept apart from the black one. Two independent sources agree on both the sale price and the list.',
    offers: [
      {
        store: 'Amazon', price: 348, basis: 'msrp', ref: 459.99, term: 'cash', renews: null,
        source: 'bigbangprice', storeUrl: 'https://www.amazon.com/dp/B0G6J3SV7P',
        note: 'Amazon\'s own title reads WH-1000XM6 in Sand Pink. BigBangPrice, tracking this exact ASIN, and The Gadgeteer both give $348 against a $459.99 list; The Gadgeteer adds that every colour sits at the same price.',
      },
    ],
  },
  {
    id: 'sony-wh-1000xm5',
    name: 'Sony WH-1000XM5 (Black)',
    variant: 'Over-ear ANC · black · SKU 6505727',
    category: 'Headphones',
    maker: 'Sony',
    shot: 'overear',
    spec: 'Over-ear ANC · previous model',
    why: 'Still sold at its lowest price yet. A separate, older headphone from the XM6, in the black colourway, with the retailer SKU named so the colour is unambiguous.',
    offers: [
      {
        store: 'Best Buy', price: 169.99, basis: 'msrp', ref: 399.99, term: 'cash', renews: null,
        source: 'vergeSony', storeUrl: 'https://www.bestbuy.com/product/sony-wh-1000xm5-wireless-noise-cancelling-over-the-ear-headphones-black/J7XSRH5CXG/sku/6505727',
        note: 'The black SKU the publisher links, at the lowest price it has recorded for this model; it reports earlier lows of $198.',
      },
      {
        store: 'Amazon', price: 170, basis: 'msrp', ref: 399.99, term: 'cash', renews: null,
        source: 'vergeSony', storeUrl: 'https://www.amazon.com/Sony-WH-1000XM5-Canceling-Headphones-Hands-Free/dp/B0BXYCS74H',
        note: 'The Amazon listing the publisher links, one cent above Best Buy on the figures this page reports.',
      },
    ],
  },
  {
    id: 'switch-2-mario-kart-nso',
    name: 'Switch 2 + Mario Kart World + 3 months online',
    variant: 'Console + game download + 3-Month Switch Online Individual Membership',
    category: 'Gaming',
    maker: 'Nintendo',
    shot: 'console',
    spec: 'Handheld/home · NSO bundle',
    why: 'Nintendo itself lists the three contents: the console, a Mario Kart World download and a 3-Month Switch Online Individual Membership. The console-and-game-only bundle is a different product and is not listed.',
    offers: [
      {
        store: 'Nintendo', price: 499.99, basis: 'msrp', ref: 549.99, term: 'cash', renews: null,
        source: 'nintendo', storeUrl: 'https://www.nintendo.com/us/store/showroom/nintendo-switch-2-bundle/',
        note: 'Nintendo\'s own showroom page: $499.99 MSRP, a $50 saving, the offer ending 12/5/26, and the contents naming the 3-Month Online membership.',
      },
      {
        store: 'Walmart', price: 499, basis: 'msrp', ref: 549.99, term: 'cash', renews: null,
        source: 'vergeSwitch', storeUrl: 'https://www.walmart.com/ip/20865751029',
        note: 'Walmart\'s own SKU 20865751029, the exact bundle link the publisher gives, at $499. Walmart blocks automated visits, so the amount is the publisher\'s.',
      },
      {
        store: 'Best Buy', price: 499.99, basis: 'msrp', ref: 549.99, term: 'cash', renews: null,
        source: 'vergeSwitch', storeUrl: 'https://www.bestbuy.com/product/switch-2-mario-kart-world-bundle/J7GSL57WWG/sku/6689812',
        note: 'Best Buy SKU 6689812, the bundle the lead names, at the $499.99 MSRP Nintendo sets. Best Buy itself blocks reads.',
      },
    ],
  },
  {
    id: "dell-ds14270-so-14",
    name: "Dell 14S",
    variant: "Configuration DS14270_SO_14",
    maker: "Dell",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 499.99, ref: 749.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/laptop-computers/spd/dell14sds14270/ds14270_so_14",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "amazon-b0hjb1cgr3",
    name: "Apple Watch SE 3",
    variant: "40 mm · GPS",
    maker: "Apple",
    category: "Wearables",
    shot: "watch",
    spec: "US cash price",
    why: "MacRumors tracks this as a new low and reports $70 off.",
    offers: [
      {
        store: "Amazon", price: 179, ref: 249, basis: "street", term: "cash",
        source: "macrumorsWatch",
        storeUrl: "https://www.amazon.com/dp/B0HJB1CGR3",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: 'macbook-air-13-m5-16-512',
    name: 'MacBook Air 13-inch M5 (16 GB)',
    variant: 'Midnight · 16 GB unified memory · 512 GB SSD · ASIN B0GR1JTFP8',
    category: 'Laptops',
    maker: 'Apple',
    shot: 'laptop',
    spec: '13.6" · M5 · 16 GB · 512 GB',
    why: 'The exact configuration the lead names: the 13-inch M5 in Midnight with 16 GB of memory and 512 GB of storage. The row is named by ASIN because that is what the retailer listing proves.',
    offers: [
      {
        store: 'Amazon', price: 999.99, basis: 'was', ref: 1299, term: 'cash', renews: null,
        source: 'macrumorsMacBook', storeUrl: 'https://www.amazon.com/dp/B0GR1JTFP8',
        note: 'MacRumors\' Nov 26 roundup prices this exact 16 GB / 512 GB configuration at $999.99, a $299 saving on a $1,299 list. A community post later showed $989.10 on the same ASIN but flagged that deal expired, so the dated figure is used. No Apple part number is claimed: the listing proves the ASIN and configuration, not the part number.',
      },
    ],
  },
  {
    id: 'dell-xps-13-core5-8-256',
    name: 'Dell XPS 13 (Core 5 320)',
    variant: 'Sky · Core 5 320 · 8 GB · 256 GB · 13.4" QHD+ touch',
    category: 'Laptops',
    maker: 'Dell',
    shot: 'laptop',
    spec: '13.4" QHD+ touch · 8 GB · 256 GB',
    why: 'Read straight from Dell: the exact configuration the lead named, on a Black Friday Deal Dell calls the lowest price of the year.',
    offers: [
      {
        store: 'Dell', price: 549.99, basis: 'est', ref: 749.99, term: 'cash', renews: null,
        source: 'dell', storeUrl: 'https://www.dell.com/en-us/shop/laptop-computers/spd/xps13dx13260',
        note: 'Black Friday Deal: Estimated Value $749.99, Save $200.00, Dell Price $549.99. "Estimated value" is Dell\'s own comparison figure, not a historical list price.',
      },
    ],
  },
  {
    id: 'hp-omnibook-5-14',
    name: 'HP OmniBook 5 14-inch OLED touch',
    variant: 'Starlit Blue · Core 5 · 8 GB · 256 GB · 2K OLED touch',
    category: 'Laptops',
    maker: 'HP',
    shot: 'laptop',
    spec: '14" 2K OLED touch · 8 GB · 256 GB',
    why: 'A Best Buy doorbuster that a publisher reports at a price with cents, so the figure is not a headline rounding of "$450".',
    offers: [
      {
        store: 'Best Buy', price: 449.99, basis: 'was', ref: 799.99, term: 'cash', renews: null,
        source: 'dealnews', storeUrl: 'https://www.bestbuy.com/product/hp-omnibook-5-14-2k-oled-touchscreen-laptop-intel-core-5-series-3-2026-8gb-memory-256gb-storage-starlit-blue/J3KSW748W6/sku/6690110',
        note: 'Doorbuster, ends Nov 28 per the publisher. Best Buy blocks automated reads, so this is publisher evidence for the exact listed configuration.',
      },
    ],
  },
  {
    id: 'ms-office-2024-proplus',
    name: 'Microsoft Office 2024 Professional Plus',
    variant: 'Windows · perpetual licence · 1 PC',
    category: 'Software',
    maker: 'Microsoft',
    shot: 'license',
    spec: 'Perpetual · Windows · 1 PC',
    why: 'A one-time licence, not a subscription, so there is no renewal row at all. The reference is the seller\'s own suggested price.',
    offers: [
      {
        store: 'TechSpot Store', price: 39.97, basis: 'sug', ref: 249.99, term: 'cash', renews: null,
        source: 'techspot', storeUrl: 'https://store.techspot.com/sales/microsoft-office-2024-professional-plus',
        note: 'Deal Price $39.97 against a Suggested Price of $249.99. Perpetual licence for one Windows PC; no subscription.',
      },
    ],
  },
  {
    id: 'typingmind-lifetime',
    name: 'TypingMind lifetime licence',
    variant: 'Premium tier · one-time · 1 user',
    category: 'Software',
    maker: 'TypingMind',
    shot: 'license',
    spec: 'One-time · Premium',
    why: 'A one-time licence whose 60% saving needs a coupon, so the coupon sits next to the price.',
    offers: [
      {
        store: 'TypingMind', price: 79.20, basis: 'was', ref: 198, term: 'cash', renews: null,
        source: 'typingmind', storeUrl: 'https://typingmind.com/buy',
        note: 'Code BLACKFRIDAY2026, ends Nov 30. One-time purchase; model API usage is billed separately by the providers.',
      },
    ],
  },
  {
    id: 'pdfpals-lifetime',
    name: 'PDF Pals Lifetime licence',
    variant: 'Lifetime updates · 4 Macs',
    category: 'Software',
    maker: 'PDF Pals',
    shot: 'license',
    spec: 'Lifetime · 4 Macs',
    why: 'The lifetime tier the lead named, for four Macs, with lifetime updates rather than the one year the cheaper tiers get.',
    offers: [
      {
        store: 'PDF Pals', price: 149, basis: 'was', ref: 249, term: 'cash', renews: null,
        source: 'pdfpals', storeUrl: 'https://pdfpals.com/buy',
        note: 'Lifetime $249 down to $149, save $100, for 4 Macs with lifetime updates. Ends Dec 1.',
      },
    ],
  },
  {
    id: 'carry-lifetime',
    name: 'Carry lifetime licence',
    variant: 'Lifetime · up to 5 devices',
    category: 'Software',
    maker: 'Carry',
    shot: 'license',
    spec: 'One payment · 5 devices',
    why: 'One payment, no renewals, so the saving is simply a saving.',
    offers: [
      {
        store: 'Carry', price: 59, basis: 'was', ref: 79, term: 'cash', renews: null,
        source: 'carry', storeUrl: 'https://carry.md',
        note: 'Regularly $79; code BLACKFRIDAY20, Nov 15 to Dec 1. One payment, no renewals.',
      },
    ],
  },
  {
    id: 'mindpal-pro-annual',
    name: 'MindPal Pro (annual)',
    variant: 'Annual plan · 1 expert · billed yearly',
    category: 'Software',
    maker: 'MindPal',
    shot: 'license',
    spec: 'Annual · 6,000 credits/mo',
    why: 'The discount covers the first year only, so the renewal price is the number that matters from month thirteen.',
    offers: [
      {
        store: 'MindPal', price: 187.20, basis: 'was', ref: 468, term: 'sub-annual', renews: 468,
        source: 'mindpal', storeUrl: 'https://mindpal.space/pricing',
        note: 'First year $187.20, shown as $15.60 a month. Code BLACKFRIDAY2026 until Dec 11. Renews at $468 a year.',
      },
    ],
  },
  {
    id: 'elevenlabs-creator-yearly',
    name: 'ElevenLabs Creator (yearly)',
    variant: 'Yearly billing · 121k credits a month',
    category: 'Software',
    maker: 'ElevenLabs',
    shot: 'license',
    spec: 'Yearly · 121k credits/mo',
    why: 'A first-year price with a very different second year, which is exactly where a shopper gets caught out.',
    offers: [
      {
        store: 'ElevenLabs', price: 99, basis: 'was', ref: 220, term: 'sub-annual', renews: 220,
        source: 'elevenlabs', storeUrl: 'https://elevenlabs.io/pricing',
        note: 'First year $99, shown as $8.25 a month, then $220 a year. Black Friday price ends Dec 1.',
      },
    ],
  },
  {
    id: 'firefly-pro-annual-monthly',
    name: 'Adobe Firefly Pro (annual, billed monthly)',
    variant: '12-month commitment · billed monthly · 4,000 credits/mo',
    category: 'Software',
    maker: 'Adobe',
    shot: 'license',
    spec: 'Annual, billed monthly',
    why: 'Adobe sells this plan on two different terms. This row is the 12-month commitment billed every month, which Adobe prices lower.',
    offers: [
      {
        store: 'Adobe', price: 8.49, basis: 'was', ref: 16.99, term: 'sub-monthly', renews: 16.99,
        source: 'adobeTerms', storeUrl: 'https://www.adobe.com/products/firefly/plans.html',
        note: 'US$8.49/mo for the first 6 months, then US$16.99/mo, with a 12-month commitment. Offer runs Nov 10 to Dec 6. Not the $9.98 the lead claimed.',
      },
    ],
  },
  {
    id: 'firefly-pro-monthly',
    name: 'Adobe Firefly Pro (monthly)',
    variant: 'Month to month · no annual commitment · 4,000 credits/mo',
    category: 'Software',
    maker: 'Adobe',
    shot: 'license',
    spec: 'Monthly, no commitment',
    why: 'The same plan with no commitment, at a higher monthly price. Keeping both rows apart is the point of the comparison.',
    offers: [
      {
        store: 'Adobe', price: 9.99, basis: 'was', ref: 19.99, term: 'sub-monthly', renews: 19.99,
        source: 'adobeTerms', storeUrl: 'https://www.adobe.com/products/firefly/plans.html',
        note: 'US$9.99/mo for the first 6 months, then US$19.99/mo, cancellable month to month. Offer ends Dec 6.',
      },
    ],
  },
  {
    id: 'firefly-proplus-annual-monthly',
    name: 'Adobe Firefly Pro Plus (annual, billed monthly)',
    variant: '12-month commitment · billed monthly · 10,000 credits/mo',
    category: 'Software',
    maker: 'Adobe',
    shot: 'license',
    spec: 'Annual, billed monthly',
    why: 'The higher-credit tier the lead asked for, on Adobe\'s cheaper billing term.',
    offers: [
      {
        store: 'Adobe', price: 16.79, basis: 'was', ref: 41.99, term: 'sub-monthly', renews: 41.99,
        source: 'adobeTerms', storeUrl: 'https://www.adobe.com/products/firefly/plans.html',
        note: 'US$16.79/mo for the first 6 months, then US$41.99/mo, with a 12-month commitment. Offer ends Dec 6. Not the $19.98 the lead claimed.',
      },
    ],
  },
  {
    id: 'firefly-proplus-monthly',
    name: 'Adobe Firefly Pro Plus (monthly)',
    variant: 'Month to month · no annual commitment · 10,000 credits/mo',
    category: 'Software',
    maker: 'Adobe',
    shot: 'license',
    spec: 'Monthly, no commitment',
    why: 'Pro Plus with no commitment: the most a shopper pays per month for the tier, and the figure to compare against the annual term.',
    offers: [
      {
        store: 'Adobe', price: 19.99, basis: 'was', ref: 49.99, term: 'sub-monthly', renews: 49.99,
        source: 'adobeTerms', storeUrl: 'https://www.adobe.com/products/firefly/plans.html',
        note: 'US$19.99/mo for the first 6 months, then US$49.99/mo, cancellable month to month. Offer ends Dec 6.',
      },
    ],
  },
  // PureVoltage blocks its own domain, so these cite the seller's own press release for the sale amounts and
  // independent publications for the regular prices. The BOLT reference is a monthly rate, so it is shown as such:
  // 12 x $56 is arithmetic on a monthly comparison price, never a billed annual list price.
  {
    id: 'purevoltage-bolt-16gb',
    name: 'PureVoltage 16GB BOLT VPS',
    variant: '4 AMD EPYC 7742 cores · 16 GB RAM · 200 GB NVMe · 20 TB transfer',
    category: 'Hosting',
    maker: 'PureVoltage',
    shot: 'server',
    spec: 'Billed yearly · 20 TB/mo',
    why: 'The seller\'s own press release puts the 16 GB BOLT at $75 a year. Its usual price is quoted monthly, so the yearly comparison is twelve monthly payments.',
    offers: [
      {
        store: 'PureVoltage', price: 75, basis: 'monthly12', ref: 672, term: 'sub-annual', renews: 75,
        source: 'purevoltageRelease', storeUrl: 'https://purevoltage.com/black-friday-sale/vps',
        note: 'The seller\'s release prices the 16 GB BOLT at $75 a year. The reference is its usual $56 a month times twelve, a monthly rate annualised rather than a billed annual price. ServerNewsHub reports it renews at $75 a year for the life of the service. A $10-a-month option also exists, so the yearly figure is the cheaper route.',
      },
    ],
  },
  {
    id: 'purevoltage-ryzen-9950x',
    name: 'PureVoltage Ryzen 9 9950X dedicated',
    variant: '16 cores / 32 threads · 64 GB DDR5 · 2 x 1 TB NVMe · New York',
    category: 'Hosting',
    maker: 'PureVoltage',
    shot: 'server',
    spec: 'Billed monthly · 10 Gbps',
    why: 'A monthly dedicated server, not an annual plan: the sale price and the usual price are both per month, so the comparison is month against month.',
    offers: [
      {
        store: 'PureVoltage', price: 200, basis: 'street', ref: 379, term: 'sub-monthly', renews: null,
        source: 'purevoltageRelease', storeUrl: 'https://purevoltage.com/black-friday-sale',
        note: 'The seller\'s release prices the Ryzen 9 9950X dedicated server at $200 a month: 16 cores, 64 GB DDR5, two 1 TB NVMe, in New York. ServerNewsHub and ITTellyou independently report a regular $379 a month; no setup fee.',
      },
    ],
  },
  // Hosting: quote-only. Neither page publishes a reference price, so these carry no discount and sit outside the
  // discount filters rather than inventing a percentage.
  {
    id: 'racknerd-vps-1gb',
    name: 'RackNerd 1 GB KVM VPS',
    variant: '1 vCPU · 1 GB RAM · 20 GB SSD · 3 TB monthly transfer',
    category: 'Hosting',
    maker: 'RackNerd',
    shot: 'server',
    spec: 'Billed yearly · 3 TB/mo',
    why: 'Price-only: the page publishes no reference price, so the board shows no discount for it at all.',
    offers: [
      {
        store: 'RackNerd', price: 15.98, basis: 'none', ref: null, term: 'sub-annual', renews: null,
        source: 'racknerd', storeUrl: 'https://www.racknerd.com/BlackFriday/',
        note: 'Billed yearly. RackNerd says its specials renew at the same rate.',
      },
    ],
  },
  {
    id: 'racknerd-vps-25gb',
    name: 'RackNerd 2.5 GB KVM VPS',
    variant: '2 vCPU · 2.5 GB RAM · 30 GB SSD · 6 TB monthly transfer',
    category: 'Hosting',
    maker: 'RackNerd',
    shot: 'server',
    spec: 'Billed yearly · 6 TB/mo',
    why: 'The middle plan the lead named. Price-only, with no reference published.',
    offers: [
      {
        store: 'RackNerd', price: 27.98, basis: 'none', ref: null, term: 'sub-annual', renews: null,
        source: 'racknerd', storeUrl: 'https://www.racknerd.com/BlackFriday/',
        note: 'Billed yearly; renews at the same rate per RackNerd.',
      },
    ],
  },
  {
    id: 'cometvps-standard-1gb',
    name: 'CometVPS Standard 1GB',
    variant: '1 vCPU · 1 GB RAM · 20 GB NVMe · 2 TB monthly transfer',
    category: 'Hosting',
    maker: 'CometVPS',
    shot: 'server',
    spec: 'Billed yearly · 2 TB/mo',
    why: 'CometVPS publishes a per-month equivalent alongside the yearly price, which is handy but still not a reference price. Price-only.',
    offers: [
      {
        store: 'CometVPS', price: 12.99, basis: 'none', ref: null, term: 'sub-annual', renews: null,
        source: 'cometvps', storeUrl: 'https://cometvps.com/black-friday',
        note: 'Billed once a year, shown as about $1.08 a month. Sale ends Dec 6.',
      },
    ],
  },

  // Final-round quotes from the pages cited above.
  {
    id: "dell-dc16250-so-44",
    name: "Dell 16 Laptop",
    variant: "Configuration DC16250_SO_44",
    maker: "Dell",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 949.99, ref: 1349.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/laptop-computers/spd/dell16laptopdc16250/dc16250_so_44",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-aw3226q-monitor",
    name: "Alienware AW3226Q",
    variant: "32-inch · 4K OLED",
    maker: "Alienware",
    category: "Monitors",
    shot: "monitor",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 549.99, ref: 699.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/monitors/apd/alienware-32-4k-oled-gaming-monitor-aw3226q/aw3226q_monitor/-",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-ac16250-so-22",
    name: "Alienware 16 Aurora",
    variant: "Configuration AC16250_SO_22",
    maker: "Alienware",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 1099.99, ref: 1999.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/laptop-computers/spd/alienware16auroraac16250/ac16250_so_22",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-db16250-fixed-13",
    name: "Dell 16 Plus",
    variant: "Configuration DB16250_FIXED_13",
    maker: "Dell",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 1199.99, ref: 2079.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/laptop-computers/spd/dellplus16laptopdb16250/db16250_fixed_13",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-s2725qs-monitor",
    name: "Dell S2725QS",
    variant: "27-inch · 4K",
    maker: "Dell",
    category: "Monitors",
    shot: "monitor",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 217.99, ref: 299.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/monitors/apd/dell-s-27-4k-monitor-s2725qs/s2725qs_monitor/-",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-aw3926qw",
    name: "Alienware AW3926QW",
    variant: "39-inch · 5K OLED",
    maker: "Alienware",
    category: "Monitors",
    shot: "monitor",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 999.99, ref: 1099.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/monitors/apd/alienware-39-5k-oled-gaming-monitor-aw3926qw/aw3926qw/-",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-ds16260-so-10",
    name: "Dell 16S",
    variant: "Configuration DS16260_SO_10",
    maker: "Dell",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 949.99, ref: 1549.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/laptop-computers/spd/dell16sds16260/ds16260_so_10",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-da16260-so-5",
    name: "Dell XPS 16",
    variant: "Configuration DA16260_SO_5",
    maker: "Dell",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 2149.99, ref: 3149.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/laptop-computers/spd/xps16da16260/da16260_so_5",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-77n8d",
    name: "Alienware AW510K",
    variant: "Low-profile mechanical keyboard",
    maker: "Alienware",
    category: "Accessories",
    shot: "keyboard",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 79.99, ref: 129.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/gaming/apd/alienware-low-profile-rgb-mechanical-gaming-keyboard-aw510k/77n8d/-",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-wd25z",
    name: "Dell Pro Dock WD25Z",
    variant: "WD25Z dock",
    maker: "Dell",
    category: "Accessories",
    shot: "server",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 169.99, ref: 219.99, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/docks/apd/dell-pro-dock-wd25z/wd25z/-",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "dell-f72k06",
    name: "Bose QuietComfort (2nd Gen)",
    variant: "Black · 895491-0100",
    maker: "Bose",
    category: "Headphones",
    shot: "overear",
    spec: "US cash price",
    why: "Dell’s own Black Friday quote. The dollar saving is measured against Dell’s estimated value.",
    offers: [
      {
        store: "Dell", price: 219.0, ref: 359.0, basis: "est", term: "cash",
        source: "dellBlackFriday",
        storeUrl: "https://www.dell.com/en-us/shop/homeentertainment/apd/bose-quietcomfort-headphones-2nd-gen-black/f72k06/895491-0100",
        note: "Dell’s reference is an estimate; independent price history was not established."
      }
    ],
  },
  {
    id: "amazon-b0hj9vpb3c",
    name: "Apple Watch SE 3",
    variant: "44 mm · GPS",
    maker: "Apple",
    category: "Wearables",
    shot: "watch",
    spec: "US cash price",
    why: "MacRumors tracks this as a new low for the 44 mm GPS model.",
    offers: [
      {
        store: "Amazon", price: 209, ref: 279, basis: "street", term: "cash",
        source: "macrumorsWatch",
        storeUrl: "https://www.amazon.com/dp/B0HJ9VPB3C",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0hjb63g4m",
    name: "Apple Watch Series 12",
    variant: "42 mm · GPS",
    maker: "Apple",
    category: "Wearables",
    shot: "watch",
    spec: "US cash price",
    why: "MacRumors reports a $100 markdown on this GPS model.",
    offers: [
      {
        store: "Amazon", price: 299, ref: 399, basis: "street", term: "cash",
        source: "macrumorsWatch",
        storeUrl: "https://www.amazon.com/dp/B0HJB63G4M",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0hjbcgy95",
    name: "Apple Watch Series 12",
    variant: "46 mm · GPS",
    maker: "Apple",
    category: "Wearables",
    shot: "watch",
    spec: "US cash price",
    why: "MacRumors reports a $100 markdown on the larger GPS model.",
    offers: [
      {
        store: "Amazon", price: 349, ref: 449, basis: "street", term: "cash",
        source: "macrumorsWatch",
        storeUrl: "https://www.amazon.com/dp/B0HJBCGY95",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0hbzpbvqj",
    name: "Beats 360",
    variant: "Amazon listing · over-ear",
    maker: "Beats",
    category: "Headphones",
    shot: "overear",
    spec: "US cash price",
    why: "MacRumors reports earlier discounts of about $20, compared with $100 here.",
    offers: [
      {
        store: "Amazon", price: 249, ref: 349, basis: "street", term: "cash",
        source: "macrumorsRoundup",
        storeUrl: "https://www.amazon.com/dp/B0HBZPBVQJ",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0gr1bj72l",
    name: "MacBook Air M5",
    variant: "15-inch · 16 GB / 1 TB",
    maker: "Apple",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "MacRumors calls this a new low for this configuration.",
    offers: [
      {
        store: "Amazon", price: 1399.99, ref: 1799, basis: "street", term: "cash",
        source: "macrumorsRoundup",
        storeUrl: "https://www.amazon.com/dp/B0GR1BJ72L",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0gr6bvys5",
    name: "MacBook Neo",
    variant: "256 GB SSD",
    maker: "Apple",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "MacRumors says this matches its best tracked price since the summer price change.",
    offers: [
      {
        store: "Amazon", price: 599.99, ref: 699, basis: "street", term: "cash",
        source: "macrumorsRoundup",
        storeUrl: "https://www.amazon.com/dp/B0GR6BVYS5",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0hpgstxxx",
    name: "MacBook Pro M6",
    variant: "14-inch · 16 GB / 1 TB",
    maker: "Apple",
    category: "Laptops",
    shot: "laptop",
    spec: "US cash price",
    why: "The publisher lists $250 off this exact memory and storage tier.",
    offers: [
      {
        store: "Amazon", price: 1749, ref: 1999, basis: "street", term: "cash",
        source: "macrumorsRoundup",
        storeUrl: "https://www.amazon.com/dp/B0HPGSTXXX",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0gqvpx1pj",
    name: "iPad Air M4",
    variant: "11-inch · 128 GB · Wi-Fi",
    maker: "Apple",
    category: "Tablets",
    shot: "tablet",
    spec: "US cash price",
    why: "MacRumors reports $100 off and calls it one of the best prices since the summer price change.",
    offers: [
      {
        store: "Amazon", price: 649, ref: 749, basis: "street", term: "cash",
        source: "macrumorsRoundup",
        storeUrl: "https://www.amazon.com/dp/B0GQVPX1PJ",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
  {
    id: "amazon-b0gr1pjyt8",
    name: "Apple Studio Display",
    variant: "Standard glass · tilt-only stand",
    maker: "Apple",
    category: "Monitors",
    shot: "monitor",
    spec: "US cash price",
    why: "MacRumors reports a $200 markdown on this glass and stand combination.",
    offers: [
      {
        store: "Amazon", price: 1399, ref: 1599, basis: "street", term: "cash",
        source: "macrumorsRoundup",
        storeUrl: "https://www.amazon.com/dp/B0GR1PJYT8",
        note: "Reference follows the publisher’s stated comparison price or its quoted dollar saving."
      }
    ],
  },
];

window.CTData = { sources, items };
