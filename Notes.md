# PMS Portal — Working Notes & Log

> Use this file for active work, decisions, bugs, and handoff notes between sessions.
> Keep permanent architecture and UI rules in `SPEC.md`.

## Current Status
- Last updated: 2026-12-18
- Live URL: `https://pmskendua.github.io/?v=16`
- Active focus: Stable `v17` release live on `main`; branding assets (`logo-192.png`, `logo-512.png`, `manifest.json`), PMS PDF heading color match, and documentation alignment (`SPEC.md`, `NOTES.md`, `HANDOVER.md`).

## Recent Changes & Decisions
- 2026-12-18: **PMS PDF Heading Color Match (`v17`)** — Updated `buildPmsPagesHtml` so the top title bar uses `#d9ead3` with `1.5px solid #000` border (`border-bottom: none`), the center address cell stays white (`#ffffff`), and the left month / right days boxes use `#d9ead3` to match the Android app PDF without altering layout or page settings.
- 2026-12-18: **Branding & PWA Assets (`v16`)** — Added `logo-192.png`, `logo-512.png`, and `manifest.json` at the repo root; integrated the logo into the header, favicon, Apple touch icon, PWA manifest, and role login modal (`pms-sync.js` `v14`).
- 2026-12-18: **Sync Overwrite Check** — Traced a temporary `0 / 0` boarders / `High school` display to an empty/partial Firestore state overwriting defaults on load; confirmed live data is now working normally and noted to verify via **Check Sync** and keep a JSON backup before pushing.
- 2026-12-17: **PDF Engine (`v15`) & Startup Fix (`v9`)** — Isolated per-page `html2canvas` + `jsPDF` rendering with `3×` HiDPI `<canvas>` PNGs for rotated headers (`svgVHeader`) and HarfBuzz Odia rasterization (`rasterizeOdiaForHtml2Canvas`); fixed `state` initialization `ReferenceError`, removed duplicate `keydown` listener, and wrapped renderers in `safeRun`.
- 2026-12-17: **Feature Parity (`v7`–`v8`)** — Finalized Menu color banding and 4-meal timings, Budget read-only lock toggle with reverse quantity entry, Stock 3-row header with boarder scaling for Rice (`1`) and piece items (`41`, `53`–`57`), and vertical keypad stepping (`Tab` / `→|`, `Enter`, `ArrowDown`, `ArrowUp`).

## Open Issues / Bugs
- [ ] Double-check Budget PDF page breaks on months with extra custom articles to avoid trailing orphan/blank pages.
- [ ] Spot-check Abstract PDF right-edge margins across mobile and desktop browsers.
- [ ] Verify native `window.print()` fallback output alongside `html2pdf.js` downloads for all 6 reports.
- [ ] Decide whether to keep `budget.html` as a standalone legacy file or archive/link it, and optionally add a short `README.md`.

## Next Tasks
- [ ] Commit updated `SPEC.md`, `NOTES.md`, and `HANDOVER.md` to `main` so repository docs match the live `v17` build.
- [ ] Confirm GitHub Pages builds green after the latest commits and test `https://pmskendua.github.io/?v=16` on mobile.
- [ ] Log any monthly rate/menu changes or sync anomalies after the next monthly close.

## Quick Test Checklist
- [x] Mobile layout (no overflow, single-column editing works)
- [x] Vertical/column-wise keyboard navigation
- [x] Firebase sync (`pms-sync.js`) + offline fallback
- [x] A4 print / PDF export formatting and totals