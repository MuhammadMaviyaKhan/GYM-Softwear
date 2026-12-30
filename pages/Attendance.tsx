import React from "react";
import type { PageContext, Row } from "../app";
import { Table } from "../app";
import { LogIn, LogOut } from "lucide-react";
export default function AttendancePage({
  members,
  visits,
  history,
  match,
  member,
  finder,
  status,
  filter,
  memberButton,
  rd,
  exit,
  mode,
  feedback,
  scanner,
  act,
  scan,
  dates,
  range,
}: PageContext) {
  const inside = visits.filter((v: Row) => !v.left);
  return (
    <>
      <section>
        <div className="bar">
          <h3>Front desk scanner</h3>
          <label className="flex items-center gap-2">
            Scanner / Enter
            <select
              aria-label="Scanner action"
              value={exit ? "out" : "in"}
              onChange={(e) => {
                mode(e.target.value === "out");
                feedback({});
                scanner.current?.focus();
              }}
            >
              <option value="in">Check in</option>
              <option value="out">Check out</option>
            </select>
          </label>
        </div>
        <form
          className="scan"
          onSubmit={(e) => {
            e.preventDefault();
            act("scan", { code: scanner.current?.value, exit });
          }}
        >
          <input
            ref={scanner}
            autoFocus
            required
            placeholder="Scan QR or type member ID (RD-1)"
            list="ids"
          />
          <datalist id="ids">
            {members.map((m: Row) => (
              <option key={m.id} value={rd(m.id)}>
                {m.name}
              </option>
            ))}
          </datalist>
          <button type="submit" hidden style={{ display: "none" }}>
            Scan
          </button>
          {[false, true].map((out) => (
            <button
              key={String(out)}
              type="button"
              className={out ? "depart" : ""}
              onClick={() => {
                const input = scanner.current;
                if (input?.reportValidity())
                  act("scan", { code: input.value, exit: out });
              }}
            >
              {out ? <LogOut size={17} /> : <LogIn size={17} />}
              {out ? "Check out" : "Check in"}
            </button>
          ))}
        </form>
        {(scan.memberId || scan.reason) && (
          <div className={"result " + (scan.reason ? "bad" : "")}>
            {scan.memberId && (
              <>
                {memberButton(member(scan.memberId))} · {scan.status}
              </>
            )}{" "}
            {scan.reason || (scan.exit ? "Checked out" : "Checked in")}
          </div>
        )}
      </section>
      <section className="inside-list">
        <h3>Currently inside · {inside.length}</h3>
        {inside.length ? (
          <Table
            head="Member|Member ID|Checked in|Action"
            rows={inside.map((v: Row) => [
              memberButton(member(v.memberId)),
              rd(v.memberId),
              v.entered.replace("T", " "),
              <button
                className="depart"
                onClick={() =>
                  act("scan", { code: rd(v.memberId), exit: true })
                }
              >
                <LogOut size={16} />
                Check out
              </button>,
            ])}
          />
        ) : (
          <p>No members inside</p>
        )}
      </section>
      <section>
        <div className="bar">
          <h3>Attendance history</h3>
          {dates}
          {finder}
        </div>
        {history(
          visits.filter(
            (v: Row) => range(v.entered) && match(member(v.memberId)),
          ),
        )}
      </section>
    </>
  );
}
