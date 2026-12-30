import DuesPage from "./pages/Dues";
import OverviewPage from "./pages/Overview";
import MembersPage from "./pages/Members";
import AttendancePage from "./pages/Attendance";
import PaymentsPage from "./pages/Payments";
import PlansPage from "./pages/Plans";
import ReportsPage from "./pages/Reports";
import ExpensesPage from "./pages/Expenses";
import SettingsPage from "./pages/Settings";
import React, { useState as state, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Moon,
  Sun,
  Settings,
  LogOut,
  ChevronDown,
  Plus,
  X,
  Search,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import QRCode from "qrcode";
import "@fontsource-variable/inter";
import "./style.css";
export type Row = Record<string, any>;
const pages = [
  "Overview",
  "Members",
  "Attendance",
  "Payments",
  "Plans",
  "Dues",
  "Reports",
  "Expenses",
  "Settings",
];
const cash = (n: number) =>
  "PKR " + (n / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
const sum = (r: Row[]) => r.reduce((s, x) => s + x.amount, 0);
const balance = (b: Row) => b.total - sum(b.receipts);
const rd = (id: number) => "RD-" + id;
const time = (s: string) =>
  s
    ? new Date(s).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";
const api = async (a: string, p: Row = {}) => {
  let v = await (window as any).desk(a, p);
  if (v?.error) throw Error(v.error);
  return v;
};
export function Avatar({ m }: { m: Row }) {
  return m.photo ? (
    <img className="avatar" src={m.photo} />
  ) : (
    <span className="avatar">
      {m.name
        .split(/\s+/)
        .slice(0, 2)
        .map((x: string) => x[0])
        .join("")
        .toUpperCase()}
    </span>
  );
}
export function Table({ head, rows }: { head: string; rows: any[][] }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.split("|").map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((x, j) => (
                <td key={j}>{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty">No records found</div>}
    </div>
  );
}
function useDesk() {
  const [data, set] = state<Row>({}),
    [page, go] = state(0),
    [modal, show] = state(""),
    [item, pick] = state<Row>({}),
    [query, search] = state(""),
    [filter, select] = state("All"),
    [msg, toast] = state(""),
    [dark, theme] = state(localStorage.dark === "true"),
    [small, collapse] = state(false),
    [busy, wait] = state(false),
    [photo, image] = state(""),
    [qr, code] = state(""),
    [exit, mode] = state(false),
    [scan, feedback] = state<Row>({}),
    [report, choose] = state("Attendance"),
    [from, since] = state(""),
    [to, until] = state("");
  const scanner = useRef<HTMLInputElement>(null),
    lock = useRef(false);
  const refresh = async () => set(await api("state"));
  function nav(i: number) {
    go(i);
    show("");
    search("");
    select("All");
    feedback({});
    mode(false);
  }
  function open(title: string, x: Row = {}) {
    pick(x);
    image(x.photo || "");
    show(title);
    if (title === "Member")
      QRCode.toDataURL(rd(x.id), { width: 640, margin: 4 }).then(code);
  }
  useEffect(() => {
    refresh().catch((e) => toast(e.message));
    const t = setInterval(
      () => refresh().catch((e) => toast(e.message)),
      60000,
    );
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    localStorage.dark = String(dark);
    document.body.classList.toggle("dark", dark);
  }, [dark]);
  useEffect(() => {
    if (msg) {
      const t = setTimeout(() => toast(""), 4000);
      return () => clearTimeout(t);
    }
  }, [msg]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") show("");
      if (data.user && e.ctrlKey && e.key === "k") {
        e.preventDefault();
        nav(2);
        scanner.current?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [data]);
  async function act(a: string, p: Row = {}) {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    try {
      const r = await api(a, p);
      if (a === "saveQR" || a === "dragQR") {
        if (a === "saveQR" && r) toast("QR saved. Attach the PNG in WhatsApp.");
        return;
      }
      if (a === "reminder") {
        toast("Review the WhatsApp message and press Send.");
        return;
      }
      if (a === "whatsapp") {
        toast("Drag the QR into the WhatsApp chat, then press Send.");
        return;
      }
      if (r === false) return;
      if (a === "health") {
        toast(
          "Database " +
            (r.integrity ? "OK" : "failed") +
            " · Daily backup " +
            (r.backup ? "present" : "missing"),
        );
        return;
      }
      if (["pdf", "print", "xlsx"].includes(a)) {
        toast("Document sent");
        return;
      }
      await refresh();
      show("");
      if (["logout", "restore", "login", "setup"].includes(a)) {
        nav(a === "setup" ? 4 : 0);
        pick({});
        image("");
        code("");
      }
      if (a === "scan") feedback({ ...r, exit: p.exit });
      else if (a === "pay") open("Receipt", r);
      else if (["register", "renew", "charge"].includes(a)) open("Invoice", r);
      else if (!["login", "logout"].includes(a))
        toast(a === "setup" ? "Set your plan prices to start" : "Saved");
    } catch (e: any) {
      if (a === "scan") feedback({ reason: e.message });
      else toast(e.message);
    } finally {
      lock.current = false;
      wait(false);
      if (a === "scan") {
        if (scanner.current) scanner.current.value = "";
        scanner.current?.focus();
      }
    }
  }
  const {
    user,
    setup,
    today = "",
    members = [],
    plans = [],
    visits = [],
    expenses = [],
    bills = [],
    logs = [],
  } = data;

  const admin = user?.role === "Administrator",
    month = today.slice(0, 7);
  const field = (
    key: string,
    label: string,
    value: any = "",
    type: any = "text",
    optional = false,
  ) => (
    <label>
      {label}
      {Array.isArray(type) ? (
        <select name={key} defaultValue={value} required={!optional}>
          {type.map((o) => (
            <option key={o.id ?? o} value={o.id ?? o}>
              {o.name ?? o}
            </option>
          ))}
        </select>
      ) : (
        <input
          name={key}
          defaultValue={value}
          type={type}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? ".01" : undefined}
          maxLength={180}
          required={!optional}
        />
      )}
    </label>
  );
  function form(a: string, children: any, label = "Save", extra: Row = {}) {
    return (
      <form
        key={a}
        onSubmit={(e) => {
          e.preventDefault();
          act(a, {
            ...Object.fromEntries(new FormData(e.currentTarget)),
            ...extra,
          });
        }}
      >
        {children}
        <footer>
          <button disabled={busy}>{busy ? "Working…" : label}</button>
        </footer>
      </form>
    );
  }
  const note = msg && <div role="alert">{msg}</div>;
  const login = !user ? (
    <main className="login">
      <section>
        <h1>// REP DESK</h1>
        <p>
          {setup
            ? "Create administrator · Set your first password"
            : setup === false
              ? "Sign in to your front desk"
              : "Loading…"}
        </p>
        {setup !== undefined &&
          form(
            setup ? "setup" : "login",
            <>
              {field("name", "Username")}
              {field(
                "password",
                setup ? "Password · 10+ characters" : "Password",
                "",
                "password",
              )}
            </>,
            setup ? "Create account" : "Sign in",
          )}
      </section>
      {note}
    </main>
  ) : null;
  if (!user) return { login };
  const byId = new Map<number, Row>(members.map((m: Row) => [m.id, m])),
    member = (id: number) => byId.get(id)!;
  const term = (m: Row) =>
    m.terms.find((t: Row) => t.start <= today && t.expiry >= today) ||
    m.terms[0];
  const status = (m: Row) =>
    term(m).expiry < today
      ? "Expired"
      : term(m).start > today
        ? "Upcoming"
        : term(m).status;
  const memberButton = (m: Row) => (
    <button className="link" onClick={() => open("Member", m)}>
      <Avatar m={m} />
      {m.name}
    </button>
  );
  const match = (m: Row) =>
    [m.name, m.phone, rd(m.id)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const payments: Row[] = bills
    .flatMap((b: Row) =>
      b.receipts.map((r: Row) => ({ ...r, memberId: b.memberId })),
    )
    .sort((a: Row, b: Row) => b.id - a.id);
  const dues = bills.filter((b: Row) => balance(b) > 0);
  const expired = members.filter((m: Row) => status(m) === "Expired");
  const soon = members.filter((m: Row) => {
    let days = (Date.parse(m.terms[0].expiry) - Date.parse(today)) / 86400000;
    return days >= 0 && days < 7;
  });
  const revenue = (prefix: string) =>
    sum(payments.filter((r) => r.date.startsWith(prefix)));
  const spent = sum(expenses.filter((e: Row) => e.date.startsWith(month)));
  const stats = (pairs: any[][]) => (
    <div className="stats">
      {pairs.map(([label, n]) => (
        <section key={label}>
          <strong>{label}</strong>
          <h2>{n}</h2>
        </section>
      ))}
    </div>
  );
  const finder = (
    <input
      type="search"
      placeholder="Search name or ID"
      value={query}
      onChange={(e) => search(e.target.value)}
    />
  );
  const badge = (s: string) => <span className={"badge " + s}>{s}</span>;
  const history = (list: Row[], overview = false) => (
    <Table
      head={
        "Member|Member ID|" +
        (overview ? "" : "Date|") +
        "Check-in|Check-out|Status"
      }
      rows={list.map((v) => [
        memberButton(member(v.memberId)),
        rd(v.memberId),
        ...(overview ? [] : [v.entered.slice(0, 10)]),
        time(v.entered),
        time(v.left),
        badge(v.left ? "Left" : "Inside"),
      ])}
    />
  );
  const actions = [
    "Check in",
    "Add member",
    "",
    "New invoice",
    admin ? "New plan" : "",
    "",
    "",
    "Add expense",
    "",
  ];
  const trigger = () => (page === 0 ? nav(2) : open(actions[page]));
  const chart = Array.from({ length: 7 }, (_, i) => {
    let date = new Date(Date.parse(today) - (6 - i) * 86400000)
      .toISOString()
      .slice(0, 10);
    return { date: date.slice(5), PKR: revenue(date) / 100 };
  });
  const first = from || month + "-01",
    last = to || today;
  const range = (s: string) =>
    s.slice(0, 10) >= first && s.slice(0, 10) <= last;
  const dates = (
    <div className="flex gap-2 items-center">
      <input
        aria-label="From"
        type="date"
        value={first}
        max={last}
        onChange={(e) => since(e.target.value)}
      />
      to
      <input
        aria-label="To"
        type="date"
        min={first}
        value={last}
        onChange={(e) => until(e.target.value)}
      />
    </div>
  );
  const reports: Record<string, [string, any[][]]> = {
    Attendance: [
      "Member|ID|In|Out",
      visits
        .filter((v: Row) => range(v.entered))
        .map((v: Row) => [
          member(v.memberId).name,
          rd(v.memberId),
          v.entered,
          v.left || "Inside",
        ]),
    ],
    Payments: [
      "Receipt|Member|Date|Method|Reference|PKR",
      payments
        .filter((p) => range(p.date))
        .map((p) => [
          p.id,
          member(p.memberId).name,
          p.date,
          p.method,
          p.reference,
          p.amount / 100,
        ]),
    ],
    "Outstanding dues": [
      "Invoice|Member|Date|Phone|Due PKR",
      dues
        .filter((b: Row) => range(b.date))
        .map((b: Row) => [
          b.id,
          member(b.memberId).name,
          b.date,
          member(b.memberId).phone,
          balance(b) / 100,
        ]),
    ],
    "Expired memberships": [
      "ID|Member|Phone|Expired",
      expired
        .filter((m: Row) => range(term(m).expiry))
        .map((m: Row) => [rd(m.id), m.name, m.phone, term(m).expiry]),
    ],
    ...(admin
      ? {
          "Income and expenses": [
            "Date|Description|Income PKR|Expense PKR",
            [
              ...payments
                .filter((p) => range(p.date))
                .map((p) => [p.date, "Receipt " + p.id, p.amount / 100, 0]),
              ...expenses
                .filter((e: Row) => range(e.date))
                .map((e: Row) => [e.date, e.category, 0, e.amount / 100]),
            ],
          ] as [string, any[][]],
        }
      : {}),
  };
  const [head, rows] = reports[report] || reports.Attendance;
  const print = (
    <>
      <button onClick={() => act("print")}>Print</button>
      <button onClick={() => act("pdf")}>Save PDF</button>
    </>
  );
  const bill =
    modal === "Receipt"
      ? bills.find((b: Row) => b.id === item.invoiceId)
      : modal === "Invoice"
        ? bills.find((b: Row) => b.id === item.id)
        : null;
  const m = modal === "Member" ? member(item.id) : null;
  const fees = (
    <>
      {field("admission", "Admission PKR", 0, "number")}
      {field("trainer", "Trainer PKR", 0, "number")}
      {field("discount", "Discount PKR", 0, "number")}
    </>
  );
  const priced = plans
    .filter((p: Row) => p.price)
    .map((p: Row) => ({ ...p, name: p.name + " · " + cash(p.price) }));
  const invoices = (list: Row[]) => (
    <Table
      head="Invoice|Member|Date|Total|Balance|Action"
      rows={list.map((b) => [
        <button className="soft" onClick={() => open("Invoice", b)}>
          #{b.id}
        </button>,
        memberButton(member(b.memberId)),
        b.date.slice(0, 10),
        cash(b.total),
        cash(balance(b)),
        balance(b) ? (
          <button onClick={() => open("Collect payment", b)}>Collect</button>
        ) : (
          badge("Paid")
        ),
      ])}
    />
  );
  const receipts = (list: Row[]) => (
    <Table
      head="Receipt|Date|Method|Reference|Paid"
      rows={list.map((r) => [
        <button className="soft" onClick={() => open("Receipt", r)}>
          #{r.id}
        </button>,
        r.date,
        r.method,
        r.reference,
        cash(r.amount),
      ])}
    />
  );
  const ctx = {
    reminders: data.reminders,
    stats,
    members,
    visits,
    today,
    soon,
    cash,
    revenue,
    history,
    match,
    member,
    finder,
    status,
    expired,
    dues,
    balance,
    chart,
    filter,
    memberButton,
    head,
    rows,
    month,
    select,
    rd,
    plans,
    term,
    badge,
    exit,
    mode,
    feedback,
    scanner,
    act,
    scan,
    dates,
    range,
    page,
    bills,
    invoices,
    payments,
    receipts,
    admin,
    open,
    report,
    choose,
    reports,
    print,
    first,
    last,
    expenses,
    spent,
    user,
    theme,
    dark,
  };
  return {
    ctx,
    view: (
      <div className={"shell " + (small ? "small" : "")}>
        <aside>
          <button
            title="Collapse sidebar"
            className="brand"
            onClick={() => collapse(!small)}
          >
            {small ? "//" : "// REP DESK"}
          </button>
          {!small && <small>KARACHI　/　MAIN</small>}
          <nav>
            {pages.slice(0, 8).map((x, i) =>
              i === 7 && !admin ? null : (
                <button
                  key={x}
                  title={x}
                  className={page === i ? "active" : ""}
                  onClick={() => nav(i)}
                >
                  0{i + 1}
                  <span>{x}</span>
                </button>
              ),
            )}
          </nav>
          <div className="bottom">
            <button title="Settings" onClick={() => nav(8)}>
              {small ? (
                <Settings />
              ) : (
                <>
                  <span>Front desk</span>
                  <ChevronDown size={16} />
                </>
              )}
            </button>
            <b>
              ●　<span>Local mode</span>
            </b>
          </div>
        </aside>
        <main>
          <header>
            <div>
              <h1>{pages[page]}</h1>
              <p>
                {new Date(today + "T12:00").toLocaleDateString("en-GB", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
            <div className="flex gap-3 items-center">
              {data.undo && (
                <button className="soft" onClick={() => open("Undo change")}>
                  Undo
                </button>
              )}
              {actions[page] && (
                <button className="primary" onClick={trigger}>
                  <Plus size={16} />
                  {actions[page]}
                </button>
              )}
            </div>
          </header>
          {page === 0 && <OverviewPage {...ctx} />}
          {page === 1 && <MembersPage {...ctx} />}
          {page === 2 && <AttendancePage {...ctx} />}
          {page === 3 && <PaymentsPage {...ctx} />}
          {page === 5 && <DuesPage {...ctx} />}
          {page === 4 && <PlansPage {...ctx} />}
          {page === 6 && <ReportsPage {...ctx} />}
          {page === 7 && admin && <ExpensesPage {...ctx} />}
          {page === 8 && <SettingsPage {...ctx} />}
          {(page === 8 || page === 0) && (
            <section>
              <h3>{page === 8 && admin ? "Audit log" : "Recent activity"}</h3>
              <Table
                head="Time|Staff|Action|Details"
                rows={logs
                  .slice(0, page === 8 ? 500 : 8)
                  .map((l: Row) => [
                    l.date.replace("T", " "),
                    l.user.name,
                    l.action,
                    l.target,
                  ])}
              />
            </section>
          )}
        </main>
        {modal && (
          <div className="overlay">
            <section role="dialog" className={"sheet " + (bill ? "slip" : "")}>
              <div className="bar controls">
                <h3>{modal}</h3>
                <button className="soft" onClick={() => show("")}>
                  <X size={18} />
                </button>
              </div>
              {["New plan", "Edit plan"].includes(modal) &&
                form(
                  "plan",
                  <>
                    {field("name", "Package name", item.name)}
                    {field(
                      "price",
                      "Price PKR",
                      (item.price || 0) / 100,
                      "number",
                    )}
                    {field(
                      "days",
                      "Days (0 for calendar plans)",
                      item.days || 0,
                      "number",
                    )}
                    {field(
                      "months",
                      "Months (0 for day plans)",
                      item.months || 0,
                      "number",
                    )}
                  </>,
                  "Save plan",
                  { id: item.id },
                )}
              {modal === "New receptionist" &&
                form(
                  "staff",
                  <>
                    {field("name", "Username")}
                    {field(
                      "password",
                      "Password · 10+ characters",
                      "",
                      "password",
                    )}
                  </>,
                )}
              {modal === "Undo change" && (
                <>
                  <p>
                    Undo {data.undo}? This reverses only the local record. No
                    funds will be transferred.
                  </p>
                  <button
                    onClick={() => {
                      feedback({});
                      act("undo");
                    }}
                  >
                    Confirm undo
                  </button>
                </>
              )}
              {modal === "Restore backup" && (
                <>
                  <p>
                    Replace current records and sign out? A safety copy will be
                    saved first.
                  </p>
                  <button onClick={() => act("restore")}>
                    Choose backup and restore
                  </button>
                </>
              )}
              {modal === "Add expense" &&
                form(
                  "expense",
                  <>
                    {field("date", "Date", today, "date")}
                    {field("category", "Category", "Rent", [
                      "Rent",
                      "Electricity",
                      "Staff salaries",
                      "Equipment maintenance",
                      "Other",
                    ])}
                    {field("detail", "Details", "", "text", true)}
                    {field("amount", "Amount PKR", "", "number")}
                  </>,
                )}
              {["Add member", "Edit member", "Renew", "New invoice"].includes(
                modal,
              ) &&
                (!priced.length &&
                !["Edit member", "New invoice"].includes(modal) ? (
                  <p>Ask an administrator to set package prices in Plans.</p>
                ) : (
                  form(
                    (
                      {
                        "Edit member": "edit",
                        "Add member": "register",
                        Renew: "renew",
                        "New invoice": "charge",
                      } as Row
                    )[modal],
                    <>
                      {modal.endsWith("member") && (
                        <>
                          {field("name", "Full name", item.name)}
                          {field("phone", "Phone", item.phone)}
                          {field(
                            "emergency",
                            "Emergency contact",
                            item.emergency,
                            "text",
                            true,
                          )}
                          {field(
                            "address",
                            "Address",
                            item.address,
                            "text",
                            true,
                          )}
                          {field("gender", "Gender", item.gender, [
                            "Male",
                            "Female",
                            "Other",
                            "Unspecified",
                          ])}
                          {field(
                            "joined",
                            "Joining date",
                            item.joined || today,
                            "date",
                          )}
                          <label>
                            Photo
                            <input
                              type="file"
                              accept="image/jpeg,image/png"
                              onChange={async (e) => {
                                const f = e.target.files?.[0];
                                if (!f) return;
                                try {
                                  const bitmap = await createImageBitmap(f);
                                  const c = document.createElement("canvas");
                                  c.width = c.height = 320;
                                  const side = Math.min(
                                    bitmap.width,
                                    bitmap.height,
                                  );
                                  c.getContext("2d")!.drawImage(
                                    bitmap,
                                    (bitmap.width - side) / 2,
                                    (bitmap.height - side) / 2,
                                    side,
                                    side,
                                    0,
                                    0,
                                    320,
                                    320,
                                  );
                                  image(c.toDataURL("image/jpeg", 0.82));
                                } catch {
                                  toast("Invalid image");
                                }
                              }}
                            />
                          </label>
                          {photo && <img className="avatar" src={photo} />}
                        </>
                      )}
                      {modal === "New invoice" ? (
                        <>
                          {field(
                            "memberId",
                            "Member",
                            "",
                            members.map((m: Row) => ({
                              id: m.id,
                              name: m.name + " · " + rd(m.id),
                            })),
                          )}
                          {field("fee", "Membership fee PKR", 0, "number")}
                          {fees}
                        </>
                      ) : (
                        modal !== "Edit member" && (
                          <>
                            {field("planId", "Plan", "", priced)}
                            {field(
                              "expiry",
                              "Override automatic expiry",
                              "",
                              "date",
                              true,
                            )}
                            {fees}
                          </>
                        )
                      )}
                    </>,
                    "Save",
                    modal === "New invoice" ? {} : { memberId: item.id, photo },
                  )
                ))}

              {m && (
                <>
                  <div className="card">
                    <div>
                      <b>// REP DESK</b>
                      <h2>{m.name}</h2>
                      {rd(m.id)} · {status(m)}
                      <p>Valid through {m.terms[0].expiry}</p>
                    </div>
                    <Avatar m={m} />
                    <img width="110" src={qr} />
                  </div>
                  <div className="controls">
                    <div className="share-qr">
                      <button
                        disabled={busy}
                        onClick={() => act("whatsapp", { memberId: m.id })}
                      >
                        Open WhatsApp
                      </button>
                      <button
                        className="dragqr"
                        draggable
                        onDragStart={(e) => {
                          e.preventDefault();
                          act("dragQR", { memberId: m.id, png: qr });
                        }}
                        onClick={() =>
                          toast(
                            "Hold the mouse button and drag this QR into WhatsApp.",
                          )
                        }
                      >
                        {" "}
                        <img draggable={false} width="40" src={qr} /> Drag QR
                      </button>
                      <button
                        onClick={() =>
                          act("saveQR", { memberId: m.id, png: qr })
                        }
                      >
                        Save QR PNG
                      </button>
                    </div>
                    <p>
                      Open the chat, drag the QR into WhatsApp and press Send.
                      Or attach the saved PNG.
                    </p>
                    <p>
                      {m.phone} · {m.gender} · Joined {m.joined}
                    </p>
                    <p>
                      {m.address}　Emergency {m.emergency}
                    </p>
                    <div className="bar">
                      {print}
                      {["Edit member", "Renew", "Change status"].map((x) => (
                        <button key={x} onClick={() => open(x, m)}>
                          {x}
                        </button>
                      ))}
                    </div>
                    <h3>Attendance</h3>
                    {history(visits.filter((v: Row) => v.memberId === m.id))}
                    <h3>Payments</h3>
                    {receipts(payments.filter((r) => r.memberId === m.id))}
                    {invoices(bills.filter((b: Row) => b.memberId === m.id))}
                  </div>
                </>
              )}
              {modal === "Change status" &&
                form(
                  "status",
                  <>
                    {field(
                      "status",
                      "Access · " + item.name,
                      item.terms[0].status,
                      ["Active", "Frozen", "Suspended"],
                    )}
                    <p>Freezing pauses access. Expiry stays unchanged.</p>
                  </>,
                  "Confirm change",
                  { memberId: item.id },
                )}
              {modal === "Collect payment" &&
                form(
                  "pay",
                  <>
                    {field(
                      "amount",
                      "Amount PKR · due " + cash(balance(item)),
                      balance(item) / 100,
                      "number",
                    )}
                    {field("method", "Record payment as", "Cash", [
                      "Cash",
                      "JazzCash",
                      "Easypaisa",
                      "Bank transfer",
                    ])}
                    {field(
                      "reference",
                      "Transaction reference",
                      "",
                      "text",
                      true,
                    )}
                    <p>Record only after confirming payment independently.</p>
                  </>,
                  "Confirm payment",
                  { invoiceId: item.id },
                )}
              {bill && (
                <>
                  <article>
                    <h2>// REP DESK</h2>
                    <h3>
                      {modal} #{item.id}
                    </h3>
                    <p>{item.date.replace("T", " ")}</p>
                    <p>
                      {member(bill.memberId).name} · {rd(bill.memberId)}
                    </p>
                    <p>
                      Invoice #{bill.id} · {bill.description}
                    </p>
                    {modal === "Receipt" ? (
                      <>
                        <p>
                          {item.method} {item.reference}
                        </p>
                        <h3>Paid {cash(item.amount)}</h3>
                      </>
                    ) : (
                      <>
                        {[
                          "fee",
                          "admission",
                          "trainer",
                          "discount",
                          "total",
                        ].map((k) => (
                          <p key={k}>
                            {k}　{cash(bill[k])}
                          </p>
                        ))}
                        <p>Paid　{cash(sum(bill.receipts))}</p>
                      </>
                    )}
                    <b>
                      Balance{" "}
                      {cash(
                        modal === "Receipt"
                          ? bill.total -
                              sum(
                                bill.receipts.filter(
                                  (r: Row) => r.id <= item.id,
                                ),
                              )
                          : balance(bill),
                      )}
                    </b>
                  </article>
                  <div className="controls bar">
                    {print}
                    {!!balance(bill) && (
                      <button onClick={() => open("Collect payment", bill)}>
                        Collect
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
        {note}
      </div>
    ),
  };
}
export type PageContext = NonNullable<ReturnType<typeof useDesk>["ctx"]>;
function App() {
  const result = useDesk();
  return result.login || result.view;
}
createRoot(document.getElementById("root")!).render(<App />);
