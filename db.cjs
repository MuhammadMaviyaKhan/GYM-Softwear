const fs = require("fs"),
  path = require("path"),
  crypto = require("crypto");
const { DatabaseSync } = require("node:sqlite");
const { PrismaClient } = require(
  process.resourcesPath && require("electron").app?.isPackaged
    ? path.join(process.resourcesPath, "client")
    : "./client",
);
function check(cond, message = "Invalid input") {
  if (!cond) throw Error(message);
}
function stamp(d = new Date()) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}
function end(start, plan) {
  let d = new Date(start + "T12:00:00Z"),
    day = d.getUTCDate();
  if (plan.months) {
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + plan.months);
    let last = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
    ).getUTCDate();
    d.setUTCDate(Math.min(day - 1, last));
  } else d.setUTCDate(day + plan.days - 1);
  return d.toISOString().slice(0, 10);
}
function hash(pass, salt = crypto.randomBytes(16).toString("hex")) {
  return (
    salt +
    ":" +
    crypto
      .scryptSync(pass, salt, 64, { N: 32768, maxmem: 67108864 })
      .toString("hex")
  );
}
function due(b) {
  return b.total - b.receipts.reduce((s, r) => s + r.amount, 0);
}
async function open(folder) {
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, "desk.db");
  const sql = new DatabaseSync(file);
  if (!sql.prepare("pragma user_version").get().user_version) {
    sql.exec(
      "BEGIN;" +
        fs.readFileSync(path.join(__dirname, "prisma/migration.sql"), "utf8") +
        ";CREATE UNIQUE INDEX one_visit ON attendance(memberId) WHERE left IS NULL; PRAGMA user_version=1;COMMIT;",
    );
  }
  if (sql.prepare("pragma user_version").get().user_version < 2)
    sql.exec(
      "BEGIN;" +
        fs.readFileSync(
          path.join(__dirname, "prisma/002_indexes.sql"),
          "utf8",
        ) +
        ";PRAGMA user_version=2;COMMIT;",
    );
  sql.close();
  const db = new PrismaClient({
    datasourceUrl:
      "file:" +
      file.replaceAll("\\", "/") +
      "?connection_limit=3&socket_timeout=10",
  });
  let user = null,
    undo = null;
  const backup = (dest) => {
    const s = new DatabaseSync(file);
    try {
      s.prepare("VACUUM INTO ?").run(dest);
    } finally {
      s.close();
    }
  };
  function daily() {
    let dest = path.join(folder, "daily-" + stamp().slice(0, 10) + ".db");
    if (!fs.existsSync(dest)) backup(dest);
  }
  if (await db.users.count()) daily();
  async function run(a, p = {}) {
    const date = stamp(),
      today = date.slice(0, 10);
    function str(k, optional = false, max = 180) {
      let v = p[k] ?? "";
      check(
        typeof v === "string" && v.length <= max && (optional || v.trim()),
        "Check " + k,
      );
      return v.trim();
    }
    function num(k, min = 0) {
      let v = String(p[k] || 0);
      check(/^\d{1,9}$/.test(v) && +v >= min && +v <= 210000000, "Check " + k);
      return +v;
    }
    function money(k) {
      let v = String(p[k] || 0);
      check(
        /^\d{1,8}(\.\d{1,2})?$/.test(v) && +v <= 20000000,
        "Invalid PKR amount",
      );
      return Math.round(+v * 100);
    }
    function day(k) {
      let v = str(k);
      check(
        /^\d{4}-\d\d-\d\d$/.test(v) && new Date(v).toISOString().startsWith(v),
        "Invalid date",
      );
      return v;
    }
    const admin = user?.role === "Administrator";
    if (a === "logout") {
      user = null;
      undo = null;
    }
    if (a === "state" || a === "logout") {
      if (!user) return { setup: !(await db.users.count()) };
      const desc = { id: "desc" };
      return {
        user,
        undo: undo?.label,
        today,
        members: await db.members.findMany({
          include: { terms: { orderBy: desc } },
          orderBy: desc,
        }),
        plans: await db.membership_plans.findMany(),
        visits: await db.attendance.findMany({ orderBy: desc }),
        bills: await db.invoices.findMany({
          include: { receipts: { orderBy: desc } },
          orderBy: desc,
        }),
        expenses: admin ? await db.expenses.findMany({ orderBy: desc }) : [],
        logs: await db.audit_logs.findMany({
          take: admin ? 500 : 10,
          orderBy: desc,
          include: { user: { select: { name: true } } },
        }),
      };
    }
    if (a === "login") {
      let row = await db.users.findUnique({ where: { name: str("name") } });
      let h = hash(str("password"), row?.hash.split(":")[0]);
      check(
        row && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(row.hash)),
        "Incorrect login",
      );
      user = { id: row.id, name: row.name, role: row.role };
    }
    if (a !== "setup") check(user, "Please sign in");
    if (["plan", "expense", "staff", "backup", "restore"].includes(a))
      check(admin, "Administrator required");
    if (a === "health") {
      const integrity = await db.$queryRawUnsafe("PRAGMA quick_check");
      const foreign = await db.$queryRawUnsafe("PRAGMA foreign_key_check");
      const dailyFile = path.join(folder, "daily-" + today + ".db");
      return {
        integrity: integrity[0].quick_check === "ok" && !foreign.length,
        backup: fs.existsSync(dailyFile) && fs.statSync(dailyFile).size > 0,
      };
    }
    let inverse;
    let result = await db.$transaction(async (t) => {
      let target = "",
        out;
      if (a === "undo") {
        check(undo && undo.userId === user.id, "Nothing to undo");
        target = undo.label;
        await undo.apply(t);
      } else if (["setup", "staff"].includes(a)) {
        const first = a === "setup";
        if (first) check(!(await t.users.count()));
        const pass = str("password");
        check(pass.length >= 10, "Use at least 10 characters");
        const row = await t.users.create({
          data: {
            name: str("name"),
            hash: hash(pass),
            role: first ? "Administrator" : "Receptionist",
          },
        });
        target = row.name;
        if (first) {
          for (let [name, days, months] of [
            ["Daily", 1, 0],
            ["Weekly", 7, 0],
            ["Monthly", 0, 1],
            ["Quarterly", 0, 3],
            ["Six months", 0, 6],
            ["Yearly", 0, 12],
          ])
            await t.membership_plans.create({
              data: { name, days, months, price: 0 },
            });
          await t.settings.create({ data: { key: "currency", value: "PKR" } });
          out = { name: row.name, id: row.id, role: row.role };
        }
      } else if (a === "plan") {
        const data = {
          name: str("name"),
          price: money("price"),
          days: num("days"),
          months: num("months"),
        };
        check(
          data.price &&
            !!data.days !== !!data.months &&
            data.days <= 3650 &&
            data.months <= 120,
          "Enter price and either days or months",
        );
        target = data.name;
        const prior = await t.membership_plans.findUnique({
          where: { id: num("id") },
        });
        const saved = await t.membership_plans.upsert({
          where: { id: num("id") },
          create: data,
          update: data,
        });
        inverse = (q) =>
          prior
            ? q.membership_plans.update({
                where: { id: saved.id },
                data: prior,
              })
            : q.membership_plans.delete({ where: { id: saved.id } });
      } else if (a === "expense") {
        const data = {
          category: str("category"),
          amount: money("amount"),
          date: day("date"),
          detail: str("detail", true),
        };
        check(data.amount > 0);
        target = data.category;
        const saved = await t.expenses.create({ data });
        inverse = (q) => q.expenses.delete({ where: { id: saved.id } });
      } else if (["register", "edit", "renew", "charge"].includes(a)) {
        let memberId = num("memberId");
        if (a === "register" || a === "edit") {
          const photo = str("photo", true, 600000);
          check(
            !photo ||
              /^data:image\/(jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(photo),
            "Invalid photo",
          );
          const data = {
            name: str("name"),
            phone: str("phone"),
            emergency: str("emergency", true),
            gender: str("gender"),
            address: str("address", true),
            joined: day("joined"),
            photo,
          };
          check(/^[+()\d -]{6,24}$/.test(data.phone), "Check phone number");
          if (a === "edit") {
            const old = await t.members.findUniqueOrThrow({
              where: { id: memberId },
            });
            inverse = async (q) => {
              await q.members.update({ where: { id: memberId }, data: old });
            };
          }
          const row =
            a === "register"
              ? await t.members.create({ data })
              : await t.members.update({ where: { id: memberId }, data });
          memberId = row.id;
        }
        target = "RD-" + memberId;
        if (a !== "edit") {
          let fee = money("fee"),
            description = "Additional fees",
            termId;
          if (a !== "charge") {
            const plan = await t.membership_plans.findUniqueOrThrow({
              where: { id: num("planId", 1) },
            });
            fee = plan.price;
            check(fee, "Set plan pricing first");
            description = plan.name;
            let old = await t.memberships.findFirst({
              where: { memberId },
              orderBy: { id: "desc" },
            });
            let start = a === "register" ? day("joined") : today;
            if (old && old.expiry >= today)
              start = new Date(Date.parse(old.expiry) + 86400000)
                .toISOString()
                .slice(0, 10);
            const expiry = p.expiry ? day("expiry") : end(start, plan);
            check(expiry >= start, "Expiry precedes new term " + start);
            termId = (
              await t.memberships.create({
                data: {
                  memberId,
                  planId: plan.id,
                  start,
                  expiry,
                  status: old?.status || "Active",
                },
              })
            ).id;
          }
          const admission = money("admission"),
            trainer = money("trainer"),
            discount = money("discount"),
            total = fee + admission + trainer - discount;
          check(total >= 0 && total <= 2147483647, "Check invoice total");
          out = await t.invoices.create({
            data: {
              memberId,
              termId,
              date,
              description,
              fee,
              admission,
              trainer,
              discount,
              total,
            },
          });
          inverse = async (q) => {
            await q.invoices.delete({ where: { id: out.id } });
            if (termId) await q.memberships.delete({ where: { id: termId } });
            if (a === "register") {
              await q.members.delete({ where: { id: memberId } });
            }
          };
        }
      } else if (a === "pay") {
        const invoiceId = num("invoiceId", 1),
          amount = money("amount"),
          method = str("method"),
          reference = str("reference", true);
        check(
          ["Cash", "JazzCash", "Easypaisa", "Bank transfer"].includes(method),
        );
        let b = await t.invoices.findUniqueOrThrow({
          where: { id: invoiceId },
          include: { receipts: true },
        });
        check(
          amount > 0 && amount <= due(b),
          "Payment exceeds balance or is zero",
        );
        out = await t.payments.create({
          data: { invoiceId, amount, date, method, reference },
        });
        target = "Receipt " + out.id;
        inverse = (q) => q.payments.delete({ where: { id: out.id } });
      } else if (a === "status") {
        let status = str("status"),
          memberId = num("memberId", 1);
        check(["Active", "Suspended", "Frozen"].includes(status));
        const old = await t.memberships.findMany({ where: { memberId } });
        inverse = async (q) => {
          for (const o of old)
            await q.memberships.update({
              where: { id: o.id },
              data: { status: o.status },
            });
        };
        await t.memberships.updateMany({
          where: { memberId },
          data: { status },
        });
        target = "RD-" + memberId + " " + status;
      } else if (a === "scan") {
        const code = str("code");
        check(/^RD-[1-9]\d{0,9}$/i.test(code) && Number(code.slice(3)) <= 2147483647, "Enter a valid member ID");
        const m = await t.members.findUnique({
          where: { id: Number(code.slice(3)) },
          include: { terms: { orderBy: { id: "desc" } } },
        });
        check(m, "Unknown member");
        const memberId = m.id,
          visit = await t.attendance.findFirst({
            where: { memberId, left: null },
          });
        const term = m.terms.find((x) => x.start <= today && x.expiry >= today);
        const status =
          term?.status || (m.terms[0]?.start > today ? "Upcoming" : "Expired");
        const reason = p.exit
          ? !visit
            ? "Already outside"
            : ""
          : status !== "Active"
            ? status
            : visit
              ? "Already inside"
              : "";
        if (!reason) {
          if (p.exit) {
            inverse = (q) =>
              q.attendance.update({
                where: { id: visit.id },
                data: { left: null },
              });
            await t.attendance.update({
              where: { id: visit.id },
              data: { left: date },
            });
          } else {
            const saved = await t.attendance.create({
              data: { memberId, entered: date },
            });
            inverse = (q) => q.attendance.delete({ where: { id: saved.id } });
          }
        }
        out = { memberId, status, reason };
        target =
          "RD-" +
          memberId +
          " " +
          (reason || (p.exit ? "Checked out" : "Checked in"));
      } else
        check(["login", "backup", "restore"].includes(a), "Unknown action");
      await t.audit_logs.create({
        data: { userId: user?.id || out.id, date, action: a, target },
      });
      return { out, target };
    });
    if (inverse)
      undo = {
        userId: user.id,
        label: a + " " + result.target,
        apply: inverse,
      };
    else if (!["backup", "restore", "scan"].includes(a)) undo = null;
    result = result.out;
    if (a === "setup") {
      user = result;
      daily();
    }
    return result;
  }
  async function restore(src) {
    const candidate = new DatabaseSync(src, { readOnly: true });
    try {
      check(
        candidate.prepare("pragma integrity_check").get().integrity_check ===
          "ok" && !candidate.prepare("pragma foreign_key_check").get(),
        "Invalid database",
      );
      const schema = (s) =>
        s
          .prepare(
            "select sql from sqlite_master where sql is not null and not (tbl_name='rfid_cards' and type in ('table','index')) order by name",
          )
          .all();
      const local = new DatabaseSync(file);
      try {
        check(
          JSON.stringify(schema(candidate)) === JSON.stringify(schema(local)) &&
            candidate
              .prepare("select id from users where role='Administrator'")
              .get(),
          "Incompatible backup",
        );
      } finally {
        local.close();
      }
    } finally {
      candidate.close();
    }
    backup(file + ".before-" + Date.now());
    await db.$disconnect();
    fs.copyFileSync(src, file + ".incoming");
    fs.renameSync(file + ".incoming", file);
    user = null;
    undo = null;
  }
  return { run, backup, daily, restore, close: () => db.$disconnect() };
}
module.exports = { open, end, stamp };
