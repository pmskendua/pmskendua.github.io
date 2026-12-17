# Kendua Ashram School — P.M.S. Hostel Portal (`pmskendua.github.io`)

Technical and functional specification for the **Govt. of Odisha P.M.S. (Pre-Matric Scholarship) Hostel Portal** web app (`index.html` + `pms-sync.js`).

---

## 1. Architecture & Role Access

- **Files:**
  - `index.html` — Single-file frontend (Tailwind CSS, Lucide Icons, SheetJS, `html2pdf.js`, Firebase compat SDKs).
  - `pms-sync.js` — Firebase Firestore bridge, anonymous authentication, role access control, offline fallback, and session versioning.

- **Hostel Types:**
  - **Girls' Hostel:** `₹1,700` monthly ceiling (`₹100` toiletries).
  - **Boys' Hostel:** `₹1,600` monthly ceiling (`₹0` toiletries).

- **Roles:**
  - **Assistant Superintendent (`asst_supdt`):** Full access to all tabs, settings, cloud push/pull, month locking, password updates, past-day attendance approvals, and PDF/Excel/JSON exports.
  - **Matron (`matron`):** Restricted to Daily Roll Call (with past-day lock and unlock request flow) and Weekly Odia Menu.
  - **Offline Mode (`offline`):** Local-storage-only fallback without Firestore listeners.

- **Firestore Sync Paths:**
  - `schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}` — `boarders`, `dailyAttendance`, `pastDayApprovals`, `monthLocked`.
  - `schools/KENDUA/hostels/{girls|boys}/months/{YYYY-MM}/extra/fullState` — `school`, `rates`, `foodExtras`, `groceryVoucher`, `nonFoodVouchers`, `budgetArticles`, `fixedItems`, `stock`, `menu`.
  - `schools/KENDUA/meta/auth` — Role passwords and `matronSessionVersion` (supports remote force-logout).

---

## 2. PMS & Attendance Tab

- **KPI Summary Cards (Asst. Supdt only):** Active / Total Boarders, Meals / Days, Meal / Tiffin Rate, Total Expenditure, and Unspent Balance.

- **PMS Calculation Sheet:**
  - Computes `meals = days * 2`, `ratePerMeal = mealBudget / (daysInMonth * 2)`, and `ratePerTiffin = tiffin / daysInMonth`.
  - Tracks `Meal`, `Tiffin`, `DTH/Misc`, `Sanit.`, `Kitchen`, `Toil.`, `Total Exp.`, and `Unspent` per boarder, with bulk day application, add/manage boarders, and grand total in words.

- **Daily Roll Call:**
  - Date stepper, live Present / Total counter, `Mark All Present`, `Clear Day`, `Copy Day (N-1)`, `Save & Sync`, search, and class filter.
  - Matron cannot edit future dates; past dates require Asst. Supdt approval (`pastDayApprovals`).

- **Monthly Register (`1–31`):** Interactive daily `P` / `·` toggle grid with per-boarder monthly totals.

- **Auto-Calculate Toggle:** Optionally syncs PMS `Days Present` directly from Daily Roll Call records.

---

## 3. Vouchers & Abstract Tab

- **Category Abstract:** `ST`, `SC`, and `GRAND TOTAL` summary matching the PMS Calculation Sheet.

- **Expenditure Reconciliation:**
  - Breaks down Total PMS Expenditure into Misc., DTH, Toiletries, Sanitation, Kitchen Mng. & Transport, Balance for Meal & Tiffin, Rice deduction (`days * 0.5 kg * riceRate`), Chicken/Fish, Firewood/Katha, custom deductions, and Net Balance for Grocery Voucher-1.

- **Grocery & Vegetable Voucher-1 (56 Odia Items):**
  - Row and grand totals standardized on `Math.round(qty * rate)`.
  - **`Auto-Fill from Budget`:** Maps Budget items to Grocery Voucher-1 IDs (`BUDGET_TO_GROCERY_ID`), supporting pro-rated (PMS days present) or full-month scaling.
  - **`Re-Sync to PMS`:** Syncs non-food per-boarder quantities and rice transport kg, and applies whole-rupee `±₹1` spread auto-adjust when `0 < |diff| < 20`.
  - Displays a **Voucher-1 Total** row and **Reconciliation Status (`Matched` / `Diff`)** immediately below the table.

- **4 Non-Food Voucher Cards:** `DTH & Misc.`, `Toiletries`, `Sanitation`, and `Kitchen Mng. & Transport` with bolder target/actual readouts and live diff badges.

- **Sticky Bottom Bar:** Stays visible while scrolling Vouchers, displaying Grocery-1 actual vs. target and `All Vouchers Total: ₹X / PMS ₹Y` with a clear `Matched` / difference badge.

- **Vertical Mobile Numeric Keypad Navigation:** Pressing `Tab` (`→|` on mobile numeric keypads), `Enter`, `ArrowDown`, or `ArrowUp` steps strictly vertically down the same column with auto-select and smooth scrolling.

---

## 4. Budget Tab (61 Food + 12 Fixed/Misc)

- **Month-Day Sync:** Changing the selected month recalculates weekday/month `Days` counts for Budget items from calendar dates.

- **Editable Controls:**
  - `Times`, `Days`, `Market Price`, and `Act. Qty/Time` are read-only by default and unlock together via the **`Edit Rate/Qty/Days: Off/On`** toggle.
  - **`Actual Expend. / Time (N std)`** (in **quantity** units, not rupees) is directly editable and reverse-calculates `Act. Qty/Time = enteredQty / (times * boarders)`.

- **Live Totals & Boarder Strength:**
  - Editable **`Boarders`** strength input dynamically updates per-time quantities, fixed totals, **Monthly Expenditure per Student**, **Monthly Expenditure for All (`N` Students)**, the base summary block, and the sticky bottom bar.

---

## 5. Weekly Odia Menu Tab

- Displays all 7 days together in alternating color bands (`slate-teal` for odd days, `warm-amber` for even days) with a bold dark-teal **`TODAY`** highlight.

- Distinct color accents and left borders for each of the 4 meal times:
  - **Breakfast:** `6:45 – 7:30 AM` (Amber)
  - **Lunch:** `8:15 – 9:15 AM` (Emerald)
  - **Evening Tiffin:** `4:15 – 5:00 PM` (Sky Blue)
  - **Dinner:** `8:30 – 9:00 PM` (Indigo)

- Inline non-veg badges (`🥚`, `🐟`, `🍗`) calculated per month (1st/3rd Wednesday Fish, 2nd/4th Thursday Boiled Egg, Tue/Sat Egg, Sun Chicken).

---

## 6. Stock Register Tab

- **Compact 3-Row Header:**
  1. Date stepper + Special Dish badge + `Data Entry` / `Month-to-Date` toggle.
  2. Step selector (`1 • Opening`, `2 • Received`, `3 • Consumption`) + `Manage Stock`, `Clear Data`, `Print 4-Row PDF`.
  3. Editable **`No. of Boarders`** input + Search + compact item count badge (`54 items`, 7 double food pairs merged).

- **Strict Single-Column Editing:** Only the active step column (`Opening`, `Received`, or `Consumption`) accepts input; `Available = Opening + Received` and `Closing = Available - Consumption` chain day-to-day.

- **Consumption Scaling Rules:**
  - **Boarder-Driven Items:** Rice (`1`), Egg (`41`), Biscuit (`53`), Banana (`54`), Badam Laddu (`55`), Rashi Laddu (`56`), and Mandia Laddu (`57`) scale directly from Stock's **`No. of Boarders`** input.
  - **Other Ingredients:** Driven by Budget's `Actual Expend. / Time` without automatic daily roll-call scaling.

- **PDF `Day` Column:** Prints the day's `No. of Boarders` count alongside the weekday and non-veg icon.

---

## 7. PDF & Print Engine

- **Dual Output:** Native browser print (`@page` A4 Landscape/Portrait) and isolated per-page `window.html2canvas` (`1122px` A4 L / `794px` A4 P) → `jsPDF` download/share.

- **Table & Row Precision:** `table-layout: fixed` with 100% `<colgroup>` widths and tuned row heights (`24px` PMS, `40px` Abstract, `15.8px` Budget, `20.5px` Grocery Voucher-1, `21.5px` Stock, `18px` Attendance).

- **Rotated Headers (`svgVHeader`):** Pre-rendered via offscreen `3×` HiDPI `<canvas>` and embedded as PNG `<img>` data URLs to prevent `html2canvas` inline-SVG clipping.

- **Odia Text Shaping (`rasterizeOdiaForHtml2Canvas`):** Pre-renders `.odia` cells containing Odia Unicode (`U+0B00–U+0B7F`) onto `3×` HiDPI `<canvas>` PNG `<img>` elements using browser native shaping (`Noto Sans Oriya`) before `html2canvas` capture so conjuncts and matras remain intact.

---

## 8. Deployment Workflow

1. Keep `index.html` and `pms-sync.js` (plus this `SPEC.md`) in the root of `pmskendua.github.io` on the `main` branch.
2. Bump the `?v=` query string on `pms-sync.js` whenever updating sync logic.
3. Verify live updates after GitHub Pages builds (~1–2 minutes) using a cache-busted URL if needed.