# REP DESK verification

Tested on Windows x64 with Node 26.13.0 and Electron 42.11.18.

| Check | Result |
| --- | --- |
| TypeScript no-emit check and Vite build | Passed |
| Prisma client generation, new SQLite database and index migrations | Passed |
| Registration, invalid invoice rollback and raw card rejection, inclusive calendar expiry and renewal | Passed |
| Check-in, check-out, duplicate, expired, frozen and suspended access | Passed |
| Admission, trainer, discount, partial payment, overpayment rejection and receipt ID | Passed |
| Login rejection, receptionist restrictions on backup and expenses | Passed |
| Database reopen, snapshot, restore and database health | Passed |
| Undo for member create/edit, plan create/edit, renewal, invoice, access status, entry/exit, payment, expense and repeated undo rejection | Passed |
| Playwright Electron source and packaged Windows executable | Passed |
| PDF header and XLSX worksheet output with save paths supplied by the test | Passed |
| XML parsing of all five generated workbook parts including escaped user text | Passed |
| npm audit --omit=dev | Zero reported vulnerabilities at time of test |

Run npm test for database coverage. Run npm run smoke after building for the Electron flow. The UI test sets up an isolated account, prices a plan, registers a member, collects a partial payment, exports a PDF, checks keyboard scanner input and duplicate rejection, opens the QR card, navigates pages, undoes an expense, checks database health, exports Excel and verifies login and attendance after restart.

The UI test supplies save paths in place of operating the native dialog. It checks output structure, not Excel desktop interoperability or PDF print quality. The reference Overview was inspected through Figma and compared visually with a rendered screenshot. Other screens use the same palette and components. Pixel parity across every resolution has not been certified.

Not exercised with live gym data, a physical scanner, thermal printer, actual gateway, overnight rollover, long-running workloads, clean-machine install, upgrade, shortcut creation or uninstall. No independent security audit or production load certification. The tests use disposable data only.
Version 1.0.2 also exercises separate check-in and check-out buttons, direct checkout from Currently inside, duplicate checkout rejection and scanner checkout using Enter.
Version 1.0.4 tests WhatsApp QR and fee reminder actions using mocked clipboard and link handlers. No message delivered. Run node whatsapp.test.js for number validation, renewal dates, summed balances and full settlement.
Version 1.0.5 replaces clipboard sharing with Drag QR and Save QR PNG. Playwright intercepts the native drag call and compares its file with the exported 640 px PNG. Actual dropping into WhatsApp and delivery are not tested.
