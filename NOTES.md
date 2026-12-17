## 2026-12-17 — v15 Finalization, PDF Engine Fix & SPEC Documentation

### 1. What Changed & Why
- **Fixed `state` Initialization Crash (`v9`):** Moved `v7` enhancement variables (`lastBudgetMonth`, `customStockBoarders`, `allowBudgetRateQtyEdit`) below `let state = loadState(currentHostel);` and removed a duplicate `keydown` listener so the PMS sheet renders and all buttons/tabs respond properly.
- **Fault-Isolated Rendering (`safeRun`):** Wrapped section renderers in `safeRun()` so an issue in one tab cannot block rendering or event binding across the rest of the portal.
- **Rotated PDF Headers (`svgVHeader` → Canvas PNG):** Replaced inline `<svg>` rotated headers with offscreen `3×` HiDPI `<canvas>` PNG `<img>` data URLs to stop `html2canvas` clipping on PMS and Abstract PDFs.
- **Odia PDF Shaping (`rasterizeOdiaForHtml2Canvas`):** Pre-rendered `.odia` cells (`U+0B00–U+0B7F`) to `3×` HiDPI PNGs via native browser shaping (`Noto Sans Oriya`) before `html2canvas` capture so Odia conjuncts and matras stay intact.
- **Permanent Documentation (`SPEC.md`):** Created and polished `SPEC.md` with proper Markdown headings and full technical/functional specs for the `pmskendua.github.io` repo.

### 2. New Decisions & Edge Cases
- **Boarder-Driven Stock Scaling:** Only Rice (`1`) and piece items (`ଅଣ୍ଡା`, `ରାଶି ଲଡ଼ୁ`, `ବାଦାମ ଲଡ଼ୁ`, `ମାଣ୍ଡିଆ ଲଡ଼ୁ`, `ବିସ୍କୁଟ`, `କଦଳି`) scale from Stock's `No. of Boarders` input; small spices/vegetables follow Budget's `Actual Expend. / Time` without daily roll-call scaling.
- **Budget Totals & Controls:** `Times`, `Days`, `Market Price`, and `Act. Qty/Time` stay locked behind `Edit Rate/Qty/Days`; typing in `Actual Expend. / Time (N std)` reverse-calculates `Act. Qty/Time` and live-updates footers, base summary, and the sticky bar.
- **Rounding & Auto-Adjust:** All voucher row/grand totals use `Math.round(qty * rate)`, with whole-rupee `±₹1` spread auto-adjust when `0 < |diff| < 20`.
- **Cache Busting:** Keep bumping `?v=` on `pms-sync.js` (currently `v=13`) and hard-refresh/test on GitHub Pages when deploying updates.

### 3. Open Bugs & Follow-Ups
- [ ] Double-check Budget PDF page breaks on months with extra custom articles to ensure no trailing orphan/blank page appears.
- [ ] Spot-check Abstract PDF right-edge margins across mobile and desktop browsers.
- [ ] Verify native `window.print()` fallback output alongside `html2pdf.js` downloads for all 6 reports.

### 4. Next Tasks
- [ ] Rename and commit `index-v15.html` as `index.html`, verify `pms-sync.js` (`v13`), and commit the polished `SPEC.md` + `NOTES.md` to `main`.
- [ ] Confirm GitHub Pages deployment (`https://pmskendua.github.io/?v=13`) and run one quick end-to-end test across PMS, Vouchers, Budget, Menu, and Stock.
- [ ] Keep `NOTES.md` updated after the next monthly close or any rate/menu changes.