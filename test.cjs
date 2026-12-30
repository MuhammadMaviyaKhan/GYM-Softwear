const assert = require("node:assert/strict"),
  fs = require("fs"),
  path = require("path"),
  { open, end, stamp } = require("./db.cjs");
(async () => {
  const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "desk-"));
  let s = await open(dir),
    run = (...args) => s.run(...args),
    auth = { name: "owner", password: "temporary test pass" },
    staff = { ...auth, name: "staff" };
  const joined = stamp().slice(0, 10);
  assert.equal(end("2024-01-31", { months: 1 }), "2024-02-29");
  await run("setup", auth);
  await run("staff", staff);
  await run("plan", { id: 3, name: "Monthly", price: "100.25", months: 1 });
  const data = {
    name: "Test",
    phone: "1234567",
    gender: "Other",
    planId: 3,
    joined,
    admission: 20,
    trainer: 5,
    discount: 10,
  };
  const bill = await run("register", data);
  assert.equal(bill.total, 11525);
  await assert.rejects(run("register", {...data,discount:1000}));
  await assert.rejects(run("scan",{code:"001"}),/valid member ID/);
  assert.equal((await run("state")).members.length, 1);
  assert.equal((await run("scan", { code: "RD-1" })).reason, "");
  assert.equal((await run("scan", { code: "RD-1" })).reason, "Already inside");
  await run("scan", { code: "RD-1", exit: true });
  for (let status of ["Frozen", "Suspended", "Active"]) {
    await run("status", { memberId: 1, status });
    if (status !== "Active")
      assert.equal((await run("scan", { code: "RD-1" })).reason, status);
  }
  await run("register", { ...data, joined: "2020-01-01" });
  assert.equal((await run("scan", { code: "RD-2" })).reason, "Expired");
  await run("renew", { memberId: 2, planId: 3 });
  assert.equal((await run("scan", { code: "RD-2" })).reason, "");
  let pay = { invoiceId: bill.id, amount: "50.25", method: "Cash" };
  assert.equal((await run("pay", pay)).id, 1);
  await assert.rejects(run("pay", { ...pay, amount: "65.01" }));
  assert.equal((await run("health")).integrity, true);
  await run("expense", { amount: "500", category: "Rent", date: joined });
  await run("undo");
  assert.equal((await run("state")).expenses.length, 0);
  await assert.rejects(run("undo"));
  for (const [action, p] of [
    ["register", { ...data }],
    ["edit", { ...data, memberId: 1, name: "Changed" }],
    ["plan", { name: "Extra", days: 2, price: 10 }],
    ["plan", { id: 3, name: "Updated price", months: 1, price: 15 }],
    ["renew", { memberId: 1, planId: 3 }],
    ["charge", { memberId: 1, fee: 2 }],
    ["status", { memberId: 1, status: "Frozen" }],
    ["scan", { code: "RD-1" }],
    ["scan", { code: "RD-2", exit: true }],
    ["pay", { ...pay, amount: 50 }],
  ]) {
    const before = await run("state");
    await run(action, p);
    await run("undo");
    const after = await run("state");
    for (const k of ["members", "plans", "bills", "visits"])
      assert.deepEqual(after[k], before[k], action + " " + k);
  }
  let file = path.join(dir, "copy.db");
  s.backup(file);
  await run("pay", { ...pay, amount: 65 });
  await s.close();
  s = await open(dir);
  await assert.rejects(run("login", { ...auth, password: "bad" }));
  await run("login", staff);
  await assert.rejects(run("expense", {}), /Administrator/);
  await assert.rejects(run("backup"), /Administrator/);
  assert.equal((await run("state")).bills.at(-1).receipts.length, 2);
  await run("logout");
  await run("login", auth);
  await s.restore(file);
  await run("login", auth);
  assert.equal((await run("state")).bills.at(-1).receipts.length, 1);
  await s.close();
  console.log(
    "PASS registration rollback, dates, scan, status, renewal, billing, permissions, restart and restore",
  );
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
