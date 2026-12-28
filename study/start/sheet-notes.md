# Cold start · prepared spreadsheet

From `second/study/start`, use Node.js 22+ (tested with 24.19.0), a modern browser and the existing dependencies in `second/study/node_modules` (`xlsx` 0.18.5 and `xlsx-calc` 0.9.2). The sibling `release/Prepared.xlsx` must be present. No Excel installation is required.

```sh
node sheet.cjs
```

An optional positional port replaces 8791, e.g. `node sheet.cjs 8792`. Open the printed address at http://127.0.0.1:8791/ for desk A. Use the numeric host exactly as printed. Start each trial in a fresh process. Stop with Ctrl+C and close old tabs between trials.

1. Paste the complete contents of `second/examples/Register.csv` or the assigned compatible register, including the header. Review happens automatically. **Check register** also triggers review.
2. Check the original rows and calculated summary. Select **Confirm opening**, then **Open desk B**. Wait for revision 0 in both tabs before reserving.
3. Enter the assigned number of sets and select **Reserve**. Both tabs keep their last displayed revision until refresh or submission. To try the stale case, submit from B after A succeeds without refreshing B. B should reject the old request and display the current rows. Review the free count before making a new submission.
4. Save cumulative packed totals at the relevant desk. The two missing columns report remaining pieces to pack. **Issue** releases the complete reservation to the customer only when both totals match. After issue the columns track outstanding returns, so they show the issued quantities. Issued stock remains unavailable.

Run the separate HTTP smoke test with `node sheet.cjs --test`. It uses a temporary loopback port and the example CSV, checks page script syntax, exercises validation and varying input, sends concurrent reservations and checks replay, stale, capacity, packing and issue decisions. It exits automatically. This does not measure browser usability or human completion times.

## Scope of the comparison

The Node wrapper adds paste import, confirmation, two desk views and a single synchronous writer around one live workbook per process. It follows `release/sheet.cjs` for decision and commit cells and adds the `relief/extra.cjs` formulas in I10:J11. The worksheet determines capacity, allowed operations, next rows and revision. The wrapper validates inputs, tracks request IDs, copies successful results and recalculates. No workbook file is modified.

Use the example's seven columns in order, comma, tab or semicolon separated, one row per line. Use Ready with equal plate and tumbler counts and the initial request in Sets, then one Pickup1 with equal positive counts. Counts are integers 0–9999, requests 1–9999. Use C1–C7 with four 60-plate crates at opening and three 60-tumbler crates at a common arrival, zero held and the same 1–90 minutes per crate. Use same-day 24-hour times at or after opening. Keep unused cells empty. Incompatible layouts are rejected. Zero free capacity can include an already infeasible pickup.

Only reserve, pack, issue and refresh are exposed. No delay changes, returns, cancellation or release of holds. Each desk supports one reservation. This is a local simulation with no login, persistence, independent spreadsheet clients or multi-process locking. Anyone locally able to access the port can operate either desk. Use synthetic data. The server binds to IPv4 loopback only and needs no external network.
