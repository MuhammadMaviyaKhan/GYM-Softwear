import React from "react";
import type { PageContext, Row } from "../app";
import { Table, Avatar } from "../app";
export default function PaymentsPage({
  page,
  history,
  match,
  member,
  finder,
  dues,
  filter,
  bills,
  invoices,
  payments,
  receipts,
}: PageContext) {
  return (
    <>
      <section>
        <div className="bar">
          <h3>Invoices</h3>
          {finder}
        </div>
        {invoices(bills.filter((b: Row) => match(member(b.memberId))))}
      </section>
      <section>
        <h3>Payment history</h3>
        {receipts(payments.filter((r) => match(member(r.memberId))))}
      </section>
    </>
  );
}
