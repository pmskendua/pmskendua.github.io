# PMS Portal — Project Specification

## Stack & Hosting
- **Frontend:** Single-file HTML / CSS / JS (`index.html`, latest `v17`) hosted on GitHub Pages (`pmskendua.github.io`, `main` branch), using Tailwind CSS, Lucide Icons, SheetJS, and `html2pdf.js`.
- **Branding & PWA Assets:** `manifest.json`, `logo-192.png`, and `logo-512.png` at the repository root (cache-busted with `?v=16`), integrated into the header, favicon, Apple touch icon, PWA manifest, and role login modal.
- **Sync / Backend:** Firebase Firestore compat SDKs via `pms-sync.js` (`v14` / `?v=14`) with anonymous authentication and session versioning:
  - `schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}` (`boarders`, `dailyAttendance`, `pastDayApprovals`, `monthLocked`).
  - `schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}/extra/fullState` (`school`, `rates`, `foodExtras`, `groceryVoucher`, `nonFoodVouchers`, `budgetArticles`, `fixedItems`, `stock`, `menu`).
  - `schools/KENDUA/meta/auth` (role passwords and `matronSessionVersion` for remote force-logout).
- **Offline behavior:** Dedicated **Offline Mode (`offline`)** role uses local-storage-only state without Firestore listeners; Firebase persistence (`synchronizeTabs: true`) is enabled for online sessions, with manual **Check Sync**, **Push All to Cloud**, **Pull Cloud Data**, and JSON/Excel backup/restore.

## UI & UX Rules
- **Mobile-first data entry:** Avoid horizontal overflow (`overflow-x: hidden` on `#app-shell`) or cramped inputs on phones; keep sticky total bars visible while scrolling **Vouchers** and **Budget**.
- **Column-wise keyboard progression & edit locks:**
  - Pressing `Tab` (`→|` on mobile numeric keypads), `Enter`, `ArrowDown`, or `ArrowUp` steps strictly vertically down the same column with auto-select and smooth scrolling.
  - **Budget Tab:** `Times`, `Days`, `Market Price`, and `Act. Qty/Time` stay read-only by default behind `Edit Rate/Qty/Days: Off/On`; `Actual Expend. / Time (N std)` (quantity units) is directly editable and reverse-calculates `Act. Qty/Time`.
  - **Stock Register:** Compact 3-row header (`Date` + Special Dish + mode toggle; Step selector + actions; editable `No. of Boarders` + Search + `54 items` badge) with strict single-column editing per active step (`1 • Opening`, `2 • Received`, `3 • Consumption`).
- **Clear visual hierarchy and status indicators:**
  - Role-gated views for **Assistant Superintendent (`asst_supdt`)**, **Matron (`matron`)** (Daily Roll Call + Weekly Odia Menu only), and **Offline Mode**.
  - **PMS Tab:** 5 KPI cards (Asst. Supdt only), Girls' (`₹1,700` ceiling, `₹100` toiletries) vs. Boys' (`₹1,600` ceiling, `₹0` toiletries) hostel rules, and `Auto-Calculate Days` toggle.
  - **Vouchers Tab:** Voucher-1 Total row and `Matched` / `Diff` badge immediately below the 56-item Odia grocery table, plus `All Vouchers Total` vs. PMS disbursed in the sticky bottom bar.
  - **Weekly Odia Menu:** All 7 days shown together in alternating bands (`slate-teal` / `warm-amber`) with a bold `TODAY` highlight, 4 distinct meal colors/timings (`6:45–7:30 AM` Amber, `8:15–9:15 AM` Emerald, `4:15–5:00 PM` Sky Blue, `8:30–9:00 PM` Indigo), and inline non-veg badges (`🥚`, `🐟`, `🍗`).

## Export & Print Rules
- **Printable layouts formatted for A4:** Dual output supporting native browser print (`@page` A4 Landscape `297mm 210mm` default or A4 Portrait `210mm 297mm`) and isolated per-page `window.html2canvas` (`1122px` A4 L / `794px` A4 P) → `jsPDF` download/share.
- **Clean page breaks, legible contrast, and accurate totals:**
  - Fixed table geometry (`table-layout: fixed`, explicit `100%` `<colgroup>` widths) and tuned row heights (`24px` PMS, `40px` Abstract, `15.8px` Budget, `20.5px` Grocery Voucher-1, `21.5px` Stock, `18px` Attendance).
  - **PMS PDF Heading Color Pattern (`v17`):** Title bar uses `#d9ead3` with `1.5px solid #000` border (`border-bottom: none`); center address cell stays white (`#ffffff`); left month and right days boxes use `#d9ead3`.
  - **Rotated Headers (`svgVHeader`):** Pre-rendered via offscreen `3×` HiDPI `<canvas>` PNG `<img>` elements to avoid `html2canvas` inline-SVG clipping.
  - **Odia Text Shaping (`rasterizeOdiaForHtml2Canvas`):** Pre-renders `.odia` Unicode (`U+0B00–U+0B7F`) cells onto `3×` HiDPI `<canvas>` PNG `<img>` elements using `Noto Sans Oriya` before capture so conjuncts and matras remain intact.
  - **Voucher & Stock Accuracy:** Voucher rows/totals standardized on `Math.round(qty * rate)` with `±₹1` whole-rupee spread auto-adjust (`0 < |diff| < 20`). Stock PDF `Day` column prints the day's `No. of Boarders` count alongside weekday and non-veg icon.

## Edge Cases & Guardrails
- **Missing/null fields & empty sync protection:** Use `safeRun` guards around section renderers and verify initialization order (`state` loaded before derived variables). Never assume an incoming Firestore snapshot is complete—if **Check Sync** shows unexpected `0 / 0` boarders or a blank school profile, restore from a verified JSON backup before pushing to cloud.
- **Zero-stock, zero-attendance & date rules:** Handle zero-activity items cleanly in Stock print (`Hide Zero-Activity Items`), keep `Available = Opening + Received` and `Closing = Available - Consumption` chaining day-to-day, lock future dates for Matron, and gate past-date Matron edits behind `pastDayApprovals`.
- **Boarder scaling rules:** In Stock, only Rice (`1`) and piece items (`41`, `53`–`57`) scale directly from Stock's `No. of Boarders` input; other ingredients follow Budget's `Actual Expend. / Time` without automatic daily roll-call scaling.
- **Duplicate submissions & listeners:** Avoid duplicate `keydown` listeners, debounce cloud writes, and preserve in-place DOM updates during typing so mobile numeric keypads stay open.
- **Preserve existing working features:** Maintain existing Firestore paths, role rules, rate ceilings, Odia item mappings (`BUDGET_TO_GROCERY_ID`), PDF column widths, and heading color patterns when adding new views or fields. Keep `budget.html` untouched as a legacy standalone file until explicitly archived or linked.