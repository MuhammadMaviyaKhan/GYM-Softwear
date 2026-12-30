import React from "react";
import type { PageContext, Row } from "../app";
export default function DuesPage({
  reminders,
  act,
  memberButton,
  finder,
  invoices,
  dues,
  match,
  member,
}: PageContext) {
  return (
    <>
      <section>
        <div className="bar">
          <h3>Outstanding balances</h3>
          {finder}
        </div>
        {invoices(dues.filter((b: Row) => match(member(b.memberId))))}
      </section>
      <section>
        <h3>WhatsApp reminders</h3>
        <p>
          Outstanding fees and renewals in the next 7 days. Review each message
          before sending.
        </p>
        {!reminders.some((r: Row) => match(member(r.memberId))) && (
          <p>No reminders for this selection.</p>
        )}
        {reminders
          .filter((r: Row) => match(member(r.memberId)))
          .map((r: Row) => {
            const m = member(r.memberId);
            return (
              <div key={m.id} className="reminder">
                <div className="bar">
                  {memberButton(m)}
                  <b>{r.reason}</b>
                  <span>{m.phone}</span>
                  <button
                    onClick={() => act("reminder", { ...r, phone: m.phone })}
                  >
                    WhatsApp reminder
                  </button>
                </div>
                <p>{r.message}</p>
              </div>
            );
          })}
      </section>
    </>
  );
}
