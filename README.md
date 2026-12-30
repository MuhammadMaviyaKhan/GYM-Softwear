# REP DESK for Windows x64

## Installation

Double-click **release-1.0.4 / REP DESK Setup 1.0.4.exe**. This is an unsigned per-user NSIS installer. Windows may display a publisher warning. Verify the source and checksum before running. Open REP DESK from its desktop shortcut. No separate database or Node installation is needed. Remove through Windows Installed Apps. Back up first, including before updates.

## Start a gym

1. Create the first administrator using a unique password of at least ten characters. Keep it safe. There is no online recovery.
2. In Plans, edit the six supplied durations and set PKR prices. A zero price disables enrollment for that plan. Set either calendar months or fixed days on a custom package.
3. Add a member, then collect all or part of the resulting invoice. Use Payments for additional charges or Dues to settle balances. Click a receipt number to print again. JazzCash, Easypaisa and bank payments are manual ledger entries. Check payment externally. There is no webhook listener or payment gateway.
4. Use Ctrl+K for attendance. Focus the scan box and enter RD-1 or the actual member ID, or use a keyboard-emulating reader with an Enter suffix. Only QR codes containing the member ID and typed member IDs are accepted. Use Check in or Check out after entering an ID. Scanner / Enter sets the action for automatic scans. Currently inside lists open visits with direct check-out buttons. Click a member's name for the QR card, renewals, status, attendance and receipt history.
5. Use Front desk at the bottom of the sidebar to add receptionists, change theme, check health, sign out and manage backups. Click the brand to collapse the sidebar. Esc closes a dialog.

Dates use the PC's local time. Expiry is inclusive. Early renewal appends a term. Freezing pauses access without extending expiry. Payment status does not determine access. Monthly profit is receipts less expenses by date. Reports default to month to date. For thermal printing select the receipt printer and its paper size in Windows. PDF uses Chromium print layout.

Undo reverses one most recent supported edit, plan, member, charge, payment, expense or attendance change in the same signed-in session. A new successful change replaces that history. Staff creation, setup and restore cannot be undone this way. The audit records the reversal. No external payment is reversed.

## Data and operations

The installed app stores desk.db in the Electron user data directory, normally %APPDATA%\\REP DESK. Keep the same Windows account and product name across upgrades. Daily files are created on setup or startup and checked hourly while running. They are snapshots, not continuous replication. Copy backups to protected storage off the PC and manage retention. Database and photos are not encrypted by this app. Restrict local account access.

Administrators can save a backup to a new .db filename. Restore only trusted same-schema backups. Restore signs out and replaces current data, saving a desk.db.before-* safety copy. Sign in with credentials from the restored file. Health check tests SQLite quick_check, foreign keys and presence of a nonempty daily file. Regularly test restoring on a separate profile.

Admin-only operations include staff creation, plan editing, expenses and backup management. Receptionists can manage members, access, attendance and payments. A single main process serializes UI requests and shares a Prisma pool limited to three connections. The UI loads records into memory. Test with the expected member and photo volumes before deployment.

## Developer build

Use Windows x64 with Node 26 and npm 11, as used for this build. Run these commands in PowerShell from the source directory. Initial dependency and build-tool downloads require internet access.

```powershell
npm.cmd ci
node -p "require('electron')"
npm.cmd run build
npm.cmd run check
npm.cmd test
npm.cmd run smoke
npm.cmd run release
```

Use npm start after building. The schema is in prisma/schema.prisma. The startup migrations in db.cjs apply prisma/migration.sql and prisma/002_indexes.sql with SQLite user_version. The partial unique open-visit index is created at startup in migration 1. Do not use db push against a live database. Generated client and Electron binaries are regenerated during the build.

The React pages are in pages/. Shared forms and state are in app.tsx. The isolated bridge in preload.cjs calls main.cjs. The local data service is db.cjs. xlsx.cjs emits numeric and text cells for the built-in reports. smoke.js drives Electron with Playwright and uses a temporary profile. Run it with the unpacked executable path as its first argument for packaged testing.

The lockfile pins resolved versions. Run npm outdated and npm audit regularly. The included Dependabot configuration requests weekly reviews when hosted on GitHub with Dependabot enabled. Apply major upgrades only after retesting the native runtime, migration and installer.


Open a member and choose Share QR on WhatsApp. The image replaces clipboard contents. Verify the chat number, paste with Ctrl+V and send. WhatsApp requires internet and sign-in. Use 03XXXXXXXXX for Pakistan or an international number with +country code.

Dues shows a WhatsApp reminder per member with an outstanding balance or active membership expiring today through the next six days. A balance takes priority. Review the preview and number, click WhatsApp reminder, then press Send in WhatsApp. No automated delivery.
