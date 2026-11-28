# Countertag

A US Black Friday price desk that compares **the same model or plan across shops** and marks the lowest cash price
and the gap, rather than listing a pile of links.

[![make.fun Black Friday deal finder](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![Countertag rank](https://make.fun/badge/black-friday-deal-finder-01/Liuxingyu320/countertag-black-friday/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard)
[![Countertag rewards](https://make.fun/badge/black-friday-deal-finder-01/Liuxingyu320/countertag-black-friday/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

Entry for make.fun's `black-friday-deal-finder-01`, in the repository `Liuxingyu320/countertag-black-friday`.
It is a static site: no build step, no package install, and no network request at run time. Open `app/index.html`
straight from disk and it works, because every script is a classic script and every asset is a local file.

## What it does

- **22 SKUs, plans and licences**, **28 verified cash quotes**, **17 shops**, cited to **20 pages** read during this
  build. Every quote carries the real UTC instant its page was read.
- **All 19 supplied leads** are shipped, each with a cash price and a **direct HTTPS merchant or listing URL for that
  exact item**. There is no offer on the board without one.
- **3 of the 22** are quoted by more than one shop, which is what makes them true comparisons. The others say
  "one shop" in the row rather than implying a comparison they do not have.
- Of the 28 prices: **16 read on the merchant's own page**, **2 in the seller's own press release**, **10 from a
  publisher that names the shop**.
- A catalogue row shows the sale price, the reference price it is off from, the discount and that page's read time.
- Selecting a row opens the comparison: the lowest cash price, the gap to the dearest shop, and a bar per offer.
- **Filters**: labelled search, category and shop selects, a minimum-discount slider with quick chips, and a
  "two shops or more" switch. Results are announced politely and the empty state says how to get out of it.
- **Desktop** shows the catalogue beside the live comparison, with merchant links reachable without scrolling.
  **Phone** opens the comparison full screen with one sticky back control.

## The rules the numbers follow

1. **Cash only.** A monthly payment a store advertises is never treated as a price, and a gift card or bundle extra
   is never subtracted from what the shopper pays.
2. **A discount needs a reference.** Each offer records how its reference was earned — maker list price, the
   seller's own "was", a "suggested price", Dell's "estimated value" — and the interface names it in words. Where a
   page published no reference, the row says **price only** and shows no percentage.
3. **Never across SKUs.** Sony's WH-1000XM6 and the older XM5 are
   two: the XM6 row is the **Sand Pink** colourway and the XM5 row is the **black** one. The Switch 2 row is the
   bundle **with a 3-Month Switch Online Individual Membership**, as Nintendo's own contents list gives it, not the
   console-and-game-only SKU. Adobe's two billing terms are two rows per tier. The MacBook row is the configuration
   the lead names, **Midnight, 16 GB / 512 GB, ASIN B0GR1JTFP8** — named by ASIN because that is what the listing
   proves; no Apple part number is asserted.
4. **Subscriptions say when they renew.** First-year and first-six-months prices show the renewal underneath.
5. **Cents where they exist.** Publisher headlines are not used where a page gives an exact figure with cents, and
   small differences are stated exactly: $149.00 against $149.99 is 99 cents, $169.99 against $170.00 is one cent.
6. **Monthly is never dressed up as annual.** PureVoltage's BOLT comparison is its usual $56/month × 12 and is
   labelled that way, not presented as a billed annual list price. The Ryzen 9 9950X offer is monthly on both sides.

## Sources

Every figure was read on 2026-11-28 UTC. `app/data.js` records, per page, the exact instant its response completed,
and each offer cites the page it came from; the header, the board caption and the opening line all derive their date
from those same stamps rather than a hand-written one.

| Source | Kind | What was read |
| --- | --- | --- |
| RackNerd Black Friday page | merchant | 1 GB and 2.5 GB KVM VPS, price-only |
| CometVPS Black Friday page | merchant | Standard 1 GB, price-only |
| Dell XPS 13 configuration page | merchant | Core 5 320 / 8 GB / 256 GB at $549.99 from $749.99 |
| Apple online store | merchant | AirPods Pro 3 at $249.00 |
| Nintendo Switch 2 bundle showroom | merchant | $499.99 MSRP and the three bundle contents |
| PureVoltage press release (GlobeNewswire) | seller | 16 GB BOLT $75/year; Ryzen 9 9950X $200/month |
| ServerNewsHub | publisher | PureVoltage regular prices: BOLT $56/month, Ryzen $379/month |
| Adobe Firefly offer terms (US) | merchant | Pro and Pro Plus, both billing terms |
| TypingMind, PDF Pals, Carry, MindPal, ElevenLabs, TechSpot Store | merchant | Licence and subscription prices |
| MacRumors live AirPods price tracker | publisher | AirPods Pro 3 at $149.00 on Amazon and $149.99 at Best Buy, each linked to that retailer |
| MacRumors roundup | publisher | MacBook Air 16 GB / 512 GB at $999.99 |
| The Gadgeteer, BigBangPrice | publisher | Sony XM6 Sand Pink $348.00 against $459.99 |
| The Verge (Sony, Switch 2) | publisher | Sony XM5 by store; the Switch 2 Walmart and Best Buy bundle links |
| NBC Select | publisher | Target's AirPods Pro 3 price at $149.99/$249.99, with Target's own SKU link |
| DealNews | publisher | Best Buy doorbusters with exact cents, incl. AirPods at $149.99 |

Amazon, Best Buy, Target, Walmart and B&H refuse automated reads of their product pages. Where a price comes from a
publisher that names the shop, the offer is badged **publisher report**, and its row links only to a merchant URL
that page actually named. **All 28 offers carry a direct merchant URL** for the exact item — a product, pricing or
first-party campaign page, never a search or aisle page. Where a retailer blocks automated visits (Amazon, Best Buy,
Target, Walmart), the price comes from a publisher while the link is the retailer's own SKU permalink, so a shopper
still lands on the right item. Nothing was read from behind an access control, and no blocked request was repeated.

PureVoltage blocks its own domain (HTTP 403 to both a plain fetch and a browser), so its two plans are cited to the
seller's own press release, badged **seller's press release**, with the regular prices taken from an independent
publication that names the seller.

## Repository layout

```
app/                 the site, opened at app/index.html
  index.html         page shell: header, filters, catalogue, comparison panel, footer
  data.js            the price book: sources with read times, items, offers, reference bases
  logic.js           the arithmetic: discount, gaps, filtering, facets, summary (no DOM)
  render.js          HTML for a row, a comparison and the figure strip
  art.js             original SVG product drawings, generated, no image files
  main.js            state, hash routing, filter wiring, phone open/close
  style.css          the whole look, including the phone layout
screenshots/         four real captures of the running site
shots.json           how each screenshot was taken
main.ts              copies app/ and screenshots/ out and writes dossier.json
serve.ts             a tiny static server for local viewing
vendor/              make.fun's dossier library, exactly as supplied
LICENSE              MIT
```

The scripts are classic `<script defer>` files rather than ES modules on purpose: a browser gives a `file://` page
an opaque origin, so `import` of a sibling file fails CORS and the site would need a web server. Classic scripts load
from the filesystem, which is what "opens offline" has to mean here.

## Running it

Open `app/index.html`. That is the whole installation.

```sh
node serve.ts        # view on http://localhost:8080
node main.ts         # writes ./out: app/, screenshots/, dossier.json
```

`main.ts` writes to `./out` in the repository, to `/output` in the grader's container, and honours
`MAKEFUN_OUTPUT_DIR` either way. `out/` is ignored by git. It uses only the Node standard library plus the vendored
library, and the dossier it writes is byte for byte what the scorer's own copy writes from the same two directories.

## Licence

MIT. See `LICENSE`. The product drawings are original geometry written for this project; no retailer's photographs,
copy or logos are used, and the site carries no third-party code.
