# Countertag final-round build record

This is a build record of the Codex work on November 28, 2026, with selected commands and observed results. The make.fun transcript gate requires a parseable AI session. This Markdown record is documentation for repository readers.

- Baseline: `6715163de1dd508949ce52ece153fae67c3f9fa5`.
- Final-round code: `903682ede1ba3b020ff38e52795a7fa618532f62` on `Liuxinguyu/countertag-black-friday`, branch `main`.
- The original repository was read-only for the connected account. Its `main` was verified at the baseline after publication.

## Checkout and price verification

```sh
gh auth status
gh api repos/Liuxingyu320/countertag-black-friday --jq .permissions
gh api repos/Liuxinguyu/countertag-black-friday --jq '{fork,parent:.parent.full_name,permissions}'
git clone -b main https://github.com/Liuxinguyu/countertag-black-friday work/fork/countertag
```

The connected account was `Liuxinguyu`. The source repository returned `push: false`. The fork returned `fork: true`, parent `Liuxingyu320/countertag-black-friday`, and `push: true`. The clone started at the baseline.

```sh
curl -fLsS https://www.macrumors.com/2026/11/27/best-black-friday-apple-watch-deals-2026/ -o work/evidence/watch.html && date -u +%FT%TZ
curl -fLsS https://www.macrumors.com/2026/11/26/50-best-apple-black-friday-deals/ -o work/evidence/roundup.html && date -u +%FT%TZ
curl -fLsS https://www.dell.com/en-us/shop/deals/top-pc-deals -o work/evidence/dell.html && date -u +%FT%TZ
python work/add-deals.py
```

Both MacRumors reads returned `2026-11-28T12:50:42Z`. The Dell read returned `2026-11-28T12:51:10Z`. The build added 12 Dell offers with Dell's estimated value and 10 Amazon offers cited to MacRumors. The final catalogue had 44 products and plans and 50 checked cash quotes.

## Browser and build checks

The following commands ran from the fork checkout.

```sh
node /workspace/work/test-countertag.cjs
file screenshots/*
wc -c screenshots/*
git diff --check
cmp vendor/makefun-frontend.ts ../../kit/*-kit/starter/vendor/makefun-frontend.ts
npm_config_cache=/workspace/work/npm-cache MAKEFUN_OUTPUT_DIR=/workspace/work/countertag-final npx --yes --package=node@22 -c 'node --version && node main.ts'
```

Chrome reported `158.0.8127.88`. The browser test opened `app/index.html` from disk with the browser context offline. It verified search, combined category/store/discount filters, sorting, links, the comparison panel, focus restoration, and layout at desktop and two phone widths. The test reported no overflow, page errors, or external requests.

| Screenshot | Dimensions | Bytes |
| --- | --- | ---: |
| `screenshots/1-board.jpg` | 1280 × 980 | 215633 |
| `screenshots/2-phone-board.jpg` | 390 × 844 | 70871 |
| `screenshots/3-filtered.jpg` | 1280 × 980 | 188527 |
| `screenshots/4-phone.jpg` | 390 × 844 | 79773 |

The vendor comparison and whitespace check passed. Node reported `v22.23.5` and wrote `app/`, `screenshots/` and an 853619-byte `dossier.json`.

## Publication and official preflight

The local code commit was `06c3ffd89219aef2b85f6e984e6b00d813969194`. HTTPS Git authentication failed. The GitHub Git API published commit `903682ede1ba3b020ff38e52795a7fa618532f62` with the same verified file tree, `9d700344f723bfbfc1719a6f493c6459c21e98d0`. The local checkout was aligned with the verified remote commit.

From the official kit directory, the CLI ran these checks.

```sh
node cli/makefun.mjs bundle --repo /workspace/work/fork/countertag --out /workspace/work/countertag-transcripts.tar.gz --dry-run
node cli/makefun.mjs bundle --repo /workspace/work/fork/countertag --out /workspace/work/countertag-transcripts.tar.gz --dry-run --no-discover --codex-cloud
node cli/makefun.mjs check --kit . --repo /workspace/work/fork/countertag --json
```

Neither bundle discovery run found a session for the checkout. The preflight on the published code commit passed `competition_open`, `snapshot`, `license_osi` and `entrypoint`. It failed `transcripts_present` and deferred the checks that require a submission. There was no make.fun submission.

## Files in the code update

- `app/data.js` added the checked quotes and cited sources.
- `app/logic.js`, `app/main.js`, `app/index.html`, `app/render.js` and `app/style.css` updated search, quote-level filters, sorting, links, and responsive behaviour.
- `app/art.js` added the monitor and keyboard illustrations.
- `README.md` and `shots.json` recorded the revised catalogue and screenshot states.
- `screenshots/1-board.jpg`, `screenshots/3-filtered.jpg` and `screenshots/4-phone.jpg` were refreshed. `screenshots/2-phone-board.jpg` replaced `screenshots/2-compare.jpg`.
